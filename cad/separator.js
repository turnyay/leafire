import { M, add, union, cyl, tube, box, profile, radial, steel, plywood, black } from './solid.js'
import { cycloneX, drumH, drumR, lidBore, printColor, panelClear, shellR } from './layout.js'
import { male, female, axialJoint, pocket, buildCourses } from './courses.js'

export function separator() {
  const at = (id, name, group, color, solid, options = {}) =>
    add(id, name, group, options.fabricate ? printColor : color,
      solid.translate([cycloneX, 0, 0]), { section: 0, ...options })
  const bin = (id, name, color, solid) => at(id, name, 'collection', color, solid)
  const cycle = (id, name, solid, level) => at(id, name, 'cyclone', printColor, solid, { fabricate: true, level })
  const filter = (id, name, color, solid) => at(id, name, 'filter', color, solid)

  // Both closed bottoms are modeled: the inner can rests on the outer floor.
  bin('brute', '32 gal Brute · outer drum', '#ee6723', union(
    profile([[0, 0], [220, 0], [227, 12], [269, 630], [272, 680], [272, drumH],
      [266, drumH], [263, 630], [221, 12], [215, 6], [0, 6]]),
    tube(677, drumH, 272, drumR), tube(591, 612, 262, 274),
    ...[-1, 1].map(s => box(s * 286, 0, 643, 48, 158, 26)
      .subtract(box(s * 290, 0, 643, 20, 124, 32)))))
  bin('inner-can', '10 gal Brute · RCP2610WHI', '#f2f2ef', union(
    profile([[0, 6], [151, 6], [187, 447], [182, 447], [146, 11], [0, 11]]),
    tube(426, 447, 185, 199),
    ...[-1, 1].map(s => box(s * 209, 0, 435, 39, 94, 14)
      .subtract(box(s * 210, 0, 435, 17, 66, 16)))))
  const holes = radial(8, cyl(drumH - 1, drumH + 43, 4.3).translate([89, 0, 0]))
  bin('lid', 'Brute lid · through bore', '#f2f2ef', union(tube(drumH, drumH + 12, lidBore/2, 285),
    tube(680, drumH, drumR, 285)).subtract(holes))
  // Two identical compressed face gaskets. Recess the lower one into
  // the disk to preserve the full outer bearing face and bolt grip.
  bin('disk', 'Plywood load spreader · 18 mm', plywood, tube(drumH + 12, drumH + 30, lidBore/2, 254)
    .subtract(cyl(drumH+11,drumH+14,102)).subtract(holes))
  const faceSeal=tube(drumH+12,drumH+14,lidBore/2,102).subtract(holes)
  bin('plate-seal','Spout foot · paired face seals','#297c77',union(faceSeal,faceSeal.translate([0,0,18])))
  bin('plate-bolts', '8 × M8 × 60 · plate fasteners', steel, radial(8, union(
    cyl(drumH-18,drumH+42,4),cyl(drumH+42,drumH+48,7,7,6),
    cyl(drumH-2,drumH,12),cyl(drumH-10,drumH-2,7,7,6)).translate([89,0,0])))
  // Upper spout installs from above; bolt on the lower extension below the lid.
  cycle('spout-low','Keyed drop tube',union(tube(397,579,50,56),male(50,587)),0)
  cycle('spout-high','Upper spout & mounting foot',union(female(50,589),tube(597,770,50,56),
    tube(drumH+32,drumH+42,56,102).subtract(holes),male(50,778)),1)
  axialJoint(50,587,0)
  axialJoint(50,778,1)
  buildCourses()
  cycle('finder','Vortex finder · 120 mm bore',union(tube(1115,1315,60,65),tube(1315,1320,60,80)),5)
  // Single plywood roof doubles as the plenum floor. Blind inserts avoid
  // opening eight unfiltered penetrations into the clean-side enclosure.
  const inserts=radial(8,cyl(1296,1309,3.5).translate([shellR+16,0,0])).rotate([0,0,22.5])
  filter('seal','Finder compression seal',black,tube(1313,1315,65,78))
  filter('filter-base','Sealed roof · blind M5 seats',plywood,
    box(0,0,1306,530,530,18).subtract(union(cyl(1296,1316,65),cyl(1313,1316,78),
      pocket(shellR,1297),inserts)))
  filter('inserts','8 × M5 threaded inserts',steel,radial(8,tube(1297,1309,2.5,3.5)
    .translate([shellR+16,0,0])).rotate([0,0,22.5]))
  const ring = (a, b, outer) => box(0, 0, (a+b)/2, outer, outer, b-a)
    .subtract(box(0, 0, (a+b)/2, panelClear, panelClear, b-a+2))
  filter('plenum', 'Sealed plywood plenum', plywood, ring(1315,1450,530))
  filter('gasket', 'Continuous perimeter gasket', black, ring(1450,1454,508))
  filter('frame', '20 × 20 × 2 in filter frame', '#eeeae0', ring(1454,1504.8,508))
  const folds = dz => Array.from({ length: 61 }, (_, i) => [-240 + 8*i, 1457 + (i % 2)*44 + dz])
  filter('media', 'MERV 8 · pleated panel', '#fcf5df',
    M.extrude([...folds(0), ...folds(1.5).reverse()], panelClear).rotate([90, 0, 0]).translate([0, 240, 0]))
  filter('outlet', 'Open clean-air outlet', '#45a69e', ring(1504.8,1520,530))
}
