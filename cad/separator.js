import { M, add, union, cyl, tube, box, profile, alongX, radial, graphite, steel, plywood, black } from './solid.js'
import { Y, Z, hose, cycloneX, drumH, drumR, printColor } from './layout.js'

export function separator() {
  const at = (id, name, group, color, solid, options = {}) =>
    add(id, name, group, options.fabricate ? printColor : color,
      solid.translate([cycloneX, 0, 0]), { section: 0, ...options })
  const bin = (id, name, color, solid) => at(id, name, 'collection', color, solid)
  const cycle = (id, name, color, solid) => at(id, name, 'cyclone', color, solid, { fabricate: true })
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
  const holes = radial(8, cyl(drumH - 1, drumH + 43, 4.3).translate([151, 0, 0]))
  bin('lid', 'Brute lid · through bore', '#f2f2ef', union(tube(drumH, drumH + 12, 55, 285),
    tube(680, drumH, drumR, 285)).subtract(holes))
  bin('disk', 'Plywood load spreader · 18 mm', plywood, tube(drumH + 12, drumH + 30, 55, 254).subtract(holes))
  cycle('plate', 'Cyclone base plate', steel, tube(drumH + 30, drumH + 42, 55, 174).subtract(holes))
  bin('plate-bolts', '8 × M8 × 60 · plate fasteners', steel, radial(8, union(
    cyl(drumH-18,drumH+42,4),cyl(drumH+42,drumH+48,7,7,6),
    cyl(drumH-2,drumH,12),cyl(drumH-10,drumH-2,7,7,6)).translate([151,0,0])))
  cycle('spout', 'Solids spout · through lid', '#89a4ae', union(tube(397, 780, 50, 55),
    tube(drumH + 42, drumH + 52, 55, 95)))
  cycle('cone', 'Cyclone · tapered dust cone', '#97b1bb',
    profile([[50, 780], [55, 780], [160, 1100], [155, 1100]]))

  // Trim the branch against the inside cylinder, then bore the whole union.
  // The cutter stops at X = 0, leaving the opposite wall intact.
  const inlet = (a, r) => alongX(cyl(a - cycloneX, 0, r)).translate([0, Y, Z])
  cycle('scroll', 'Tangential inlet & separator body', '#92acb7',
    union(cyl(1100, 1370, 160), inlet(247, hose + 4))
      .subtract(union(cyl(1099, 1371, 155), inlet(246, hose))))
  cycle('roof', 'Sealed cyclone roof', graphite, tube(1370, 1382, 65, 166))
  cycle('finder', 'Vortex finder · 120 mm bore', '#4cb6c5', tube(1140, 1410, 60, 65))

  // A continuous square gasket and frame seat on the four plenum walls.
  filter('seal', 'Finder compression seal', black, tube(1382, 1394, 65, 92))
  filter('filter-base', 'Plywood filter box · finder seat', plywood,
    box(0, 0, 1402, 320, 320, 16).subtract(cyl(1393, 1411, 65)))
  const ring = (a, b, outer) => box(0, 0, (a+b)/2, outer, outer, b-a)
    .subtract(box(0, 0, (a+b)/2, 280, 280, b-a+2))
  filter('plenum', 'Sealed plywood plenum', plywood, ring(1410, 1520, 320))
  filter('gasket', 'Continuous perimeter gasket', black, ring(1520, 1524, 304.8))
  filter('frame', '12 × 12 × 1 in filter frame', '#eeeae0', ring(1524, 1549.4, 304.8))
  const folds = dz => Array.from({ length: 41 }, (_, i) => [-140 + 7*i, 1526 + (i % 2)*21 + dz])
  filter('media', 'MERV 8 · pleated panel', '#fcf5df',
    M.extrude([...folds(0), ...folds(1.5).reverse()], 280).rotate([90, 0, 0]).translate([0, 140, 0]))
  filter('outlet', 'Open clean-air outlet', '#45a69e', ring(1549.4, 1562, 320))
}
