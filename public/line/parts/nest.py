"""Parametric cold carton locators and a full-size drilling template. Millimetres."""
import argparse
from pathlib import Path

import manifold3d as m
import trimesh
from reportlab.lib.units import mm
from reportlab.pdfgen.canvas import Canvas


def locator(clear):
    # The tray supports the carton, not the printed rails. Open ends face inward.
    def block(x, y, length, width, height):
        return m.Manifold.cube((length, width, height)).translate((x, y, 0))

    rail = block(0, -clear / 2, 6, clear, 16.8)
    for sign in [-1, 1]:
        rail += block(0, sign * (clear / 2 + 3) - 3, 140, 6, 16.8)
        cy = sign * (clear / 2 + 14)
        ear = block(50, cy - 8, 60, 16, 5.6)
        ends = [m.Manifold.cylinder(8, 2.3, quality=48).translate((x, cy, -1))
                for x in [65, 95]]
        rail += ear - m.Manifold.batch_hull(ends)
    mesh = rail.to_mesh()
    return trimesh.Trimesh(mesh.vert_properties[:, :3], mesh.tri_verts)


def template(clear, output):
    # Centre portion of the 380 x 220 board, on US Letter landscape.
    c = Canvas(str(output), pagesize=(792, 612), invariant=True)
    c.setTitle("Leafire  /  N-01  /  Cold locator pilot centres")
    c.setFont("Helvetica-Bold", 16)
    c.drawString(38, 570, "LEAFIRE    /    N-01    /    COLD LOCATOR    /    1:1 mm")
    c.setFont("Helvetica", 11)
    c.drawString(38, 550, "Print Letter landscape, actual size. Verify 100 mm bar. Match centre lines to 380 x 220 x 15 board.")
    c.translate(396, 300)
    c.scale(mm, mm)
    c.setLineWidth(.2)
    c.setDash(2, 2)
    c.line(-128, 0, 128, 0)
    c.line(0, -90, 0, 82)
    c.setDash()
    c.setFont("Helvetica", 3.6)
    for x in [-78, 78]:
        for y in [-(clear / 2 + 14), clear / 2 + 14]:
            c.circle(x, y, 2.3)
            c.line(x - 4, y, x + 4, y)
            c.line(x, y - 4, x, y + 4)
            c.drawString(x + 5, y - 1, f"({x:+}, {y:+g})")
    c.drawCentredString(0, 15, f"4 pilot centres, pitch 156 x {clear + 28:g} mm. Opening 304 x {clear:g} at mid-travel.")
    c.drawCentredString(0, -15, "Circle = slot width, NOT drill size. Pilot to screw spec. Do not penetrate underside.")
    c.rect(-50, -93, 100, 1, stroke=0, fill=1)
    c.drawCentredString(0, -98, "100 mm")
    c.save()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--width", type=float, default=112, help="Carton width at rail height, 96–122 mm")
    parser.add_argument("--out", type=Path, default=Path(__file__).resolve().parent)
    args = parser.parse_args()
    if not 96 <= args.width <= 122:
        parser.error("Redesign board and verify fit outside 96–122 mm")
    args.out.mkdir(exist_ok=True, parents=True)
    opening = args.width + 4
    part = locator(opening)
    part.export(args.out / "nest-a.stl")
    part.apply_transform(trimesh.transformations.rotation_matrix(3.141592653589793, [0, 0, 1]))
    part.apply_translation([140, 0, 0])
    part.export(args.out / "nest-b.stl")
    template(opening, args.out / "drill-template.pdf")
