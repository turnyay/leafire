"""Dry slice each custom part independently. No machine G-code is distributed."""
import hashlib
import json
import re
import subprocess
import tempfile
from pathlib import Path

model = Path("public/model")
report = Path("validation.json")
version = subprocess.check_output(["prusa-slicer", "--help"], text=True).splitlines()[0]
profile = [
    "--bed-shape", "0x0,220x0,220x220,0x220", "--max-print-height", "220",
    "--center", "110,110", "--nozzle-diameter", "0.6", "--layer-height", "0.28",
    "--first-layer-height", "0.28", "--perimeters", "4", "--fill-density", "30%",
    "--fill-pattern", "gyroid", "--support-material", "--skirts", "0", "--threads", "3",
]
old = json.loads(report.read_text()) if report.exists() else {}
cache = old.get("parts", {}) if old.get("profile") == profile and old.get("version") == version else {}
results = {}
with tempfile.TemporaryDirectory() as tmp:
    for part in json.loads((model / "parts.json").read_text()):
        if not part.get("fabricate"):
            continue
        file = model / part["file"]
        digest = hashlib.sha256(file.read_bytes()).hexdigest()
        assert digest == part["sha256"] and max(part["size"]) <= 212.01
        if cache.get(file.name, {}).get("sha256") == digest:
            results[file.name] = cache[file.name]
            continue
        print(f"Slicing {file.name}", flush=True)
        output = Path(tmp) / f"{file.stem}.gcode"
        run = subprocess.run(["prusa-slicer", *profile, "--export-gcode", "--output",
                              output, file], capture_output=True, text=True)
        if run.returncode:
            raise RuntimeError(run.stdout + run.stderr)
        text = output.read_text()
        heights = re.findall(r"^;Z:([\d.]+)", text, re.M)
        extrusion = re.search(r"; filament used \[mm\] = ([\d.]+)", text)
        assert heights and float(heights[-1]) <= 220 and extrusion and float(extrusion[1]) > 0
        results[file.name] = dict(sha256=digest, size_mm=part["size"], layers=len(heights),
                                  filament_mm=float(extrusion[1]), warnings=run.stderr.strip())
        output.unlink()
        report.write_text(json.dumps(dict(version=version, profile=profile,
                                          parts=cache | results), indent=2) + "\n")
report.write_text(json.dumps(dict(version=version, profile=profile, parts=results), indent=2) + "\n")
print(f"Dry sliced {len(results)} STLs")
