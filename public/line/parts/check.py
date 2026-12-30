"""Check all local STLs and, optionally, compare the user's Tinderworks ZIP."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import tempfile
import zipfile

import manifold3d as m
import numpy as np
import trimesh


OPTIONS = [
    "--bed-shape", "0x0,220x0,220x220,0x220", "--center", "110,110",
    "--nozzle-diameter", "0.6", "--filament-diameter", "1.75",
    "--first-layer-height", "0.28", "--layer-height", "0.28",
    "--perimeters", "4", "--top-solid-layers", "4", "--bottom-solid-layers", "4",
    "--skirts", "0", "--brim-width", "0", "--no-support-material", "--threads", "2",
]


def check(path, temp, solid=False):
    raw = trimesh.load_mesh(path, process=False)
    raw.merge_vertices()  # STL duplicates triangle endpoints. No hole fill or face removal.
    manifold = m.Manifold(m.Mesh(np.array(raw.vertices, dtype=np.float32),
                                np.array(raw.faces, dtype=np.uint32)))
    stats = {
        "file": path.name, "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
        "mm": raw.extents.round(3).tolist(), "triangles": len(raw.faces),
        "components": int(raw.body_count), "watertight": bool(raw.is_watertight),
        "winding": bool(raw.is_winding_consistent), "degenerates": int((~raw.nondegenerate_faces()).sum()),
        "duplicate_faces": int((~raw.unique_faces()).sum()),
        "volume_cm3": round(float(raw.volume / 1000), 3), "manifold": manifold.status().name,
    }
    stats["mesh_pass"] = bool(
        raw.is_volume and stats["components"] == 1 and not stats["degenerates"]
        and not stats["duplicate_faces"] and manifold.status() == m.Error.NoError
        and (raw.extents <= [220, 220, 220]).all()
    )
    gcode = temp / (path.stem + ".gcode")
    fill = ["--fill-density", "100%", "--fill-pattern", "rectilinear"] if solid else [
        "--fill-density", "30%", "--fill-pattern", "gyroid"]
    run = subprocess.run(["prusa-slicer", *OPTIONS, *fill, "--export-gcode", "--output",
                          str(gcode), str(path)], capture_output=True, text=True)
    if run.returncode:
        print(run.stderr, run.stdout)
        return dict(stats, slice_pass=False, slicer_exit=run.returncode)
    text = gcode.read_text()
    layers = text.split(";LAYER_CHANGE")[1:]
    # Check extruding XY moves on each layer and bed limits. No machine code distributed.
    moves = [re.findall(r"^G1 X([\d.-]+) Y([\d.-]+) E([\d.]+)", layer, re.M) for layer in layers]
    points = np.array([p[:2] for group in moves for p in group], dtype=float)
    return dict(stats, slice_pass=bool(moves and all(moves) and points.min() >= 0 and points.max() <= 220),
                layers=len(layers), extrusion_moves=len(points), filament_mm=float(
                    re.search(r"filament used \[mm\] = ([\d.]+)", text)[1]),
                warnings=[s.replace(str(path), path.name) for s in (run.stdout + run.stderr).splitlines()
                          if "warn" in s.lower() or "error" in s.lower()])


def assembly(folder):
    a, b = [trimesh.load_mesh(folder / f"nest-{side}.stl") for side in "ab"]
    clear = a.extents[1] - 44
    tests = []
    # Nominal shank and washer volumes: deliberately no subtraction from the ears.
    bolts = trimesh.util.concatenate([
        trimesh.creation.cylinder(r, h, sections=48).apply_translation([x, y, z])
        for x in [-78, 78] for y in [-(clear / 2 + 14), clear / 2 + 14]
        for r, h, z in [(2, 8, 2), (5, 1, 6.1)]
    ])
    for length in [274, 304, 334]:
        end = length / 2 + 6
        left = a.copy().apply_translation([-end, 0, 0])
        right = b.copy().apply_translation([end - 140, 0, 0])
        carton = trimesh.creation.box([length - 4, clear - 4, 48]).apply_translation([0, 0, 24])
        rails = trimesh.util.concatenate([left, right])
        gap = right.bounds[0, 0] - left.bounds[1, 0]
        overlaps = [left.intersection(right).volume, rails.intersection(carton).volume,
                    rails.intersection(bolts).volume]
        assert np.allclose(overlaps, 0, atol=1e-5) and gap >= 6
        assert (np.abs(rails.bounds[:, :2]) <= [190, 110]).all()
        tests.append({"opening_mm": [length, clear], "rail_gap_mm": gap,
                      "rail_rail_carton_fastener_intersections_mm3": overlaps})
    return tests


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--compare", type=Path, help="Tinderworks ZIP; Line and Depositor only")
    parser.add_argument("--parts", type=Path, default=Path(__file__).resolve().parent)
    args = parser.parse_args()
    version = subprocess.check_output(["prusa-slicer", "--help"], text=True).splitlines()[0]
    report = {"slicer": version, "options": OPTIONS, "fill": "30% gyroid except 100% rectilinear piston"}
    with tempfile.TemporaryDirectory() as folder:
        tmp = Path(folder)
        report["bench"] = [check(file, tmp) for file in sorted(args.parts.glob("*.stl"))]
        report["assembly"] = assembly(args.parts)
        if args.compare:
            report["archive_sha256"] = hashlib.sha256(args.compare.read_bytes()).hexdigest()
            report["comparison_only"] = []
            with zipfile.ZipFile(args.compare) as source:
                for row in json.loads(source.read("manifest.json"))["parts"]:
                    if row["group"] in ("Line", "Depositor"):
                        path = tmp / Path(row["file"]).name
                        path.write_bytes(source.read(row["file"]))
                        report["comparison_only"].append(check(path, tmp, row["id"] == "piston_cup"))
            assert len(report["comparison_only"]) == 10
            a, b = [trimesh.load_mesh(tmp / f"carton_nest_{side}.stl") for side in "ab"]
            report["retired_overlap_mm3"] = round(float(a.intersection(b).volume), 3)
    (args.parts / "results.json").write_text(json.dumps(report, indent=2) + "\n")
    assert len(report["bench"]) >= 2
    for row in report["bench"]:
        assert row["mesh_pass"] and row["slice_pass"] and not row["warnings"], row
        assert np.allclose(np.array(row["mm"])[[0, 2]], [140, 16.8]) and row["layers"] == 60
