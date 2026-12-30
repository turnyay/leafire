import { M, add, box, tube, cyl, alongX, alongY, union, graphite, black, steel } from './solid.js'
import { Y, Z, railZ, millX, barrel, riserX, bendR, inletX } from './layout.js'

export function mill() {
  // The shield, shaft, clamp and flail are purchased/fabricated metal reference
  // geometry, deliberately excluded from the print set.
  const at = (id, name, color, solid, opts={}) =>
    add(id,name,'mill',color,solid.translate([millX,Y,railZ]),opts)
  const holes = (a,b) => union(...[-1,1].flatMap(s => [-1,1].map(t =>
    alongY(cyl(a,b,2.3)).translate([s*32,0,t*54]))))
  const outer = union(alongY(cyl(-61,66,97)),alongX(cyl(-116,116,barrel+4)),cyl(-178,0,33))
  const inner = union(alongY(cyl(-62,61,90)),alongX(cyl(-117,117,barrel)),cyl(-179,0,28))
  const fasteners = [-1,1].flatMap(x => [-1,1].map(z=>[x*65, z*67]))
  const rimHoles = union(...fasteners.map(([x,z]) => alongY(cyl(-67,-48,2.3)).translate([x,0,z])))
  at('shield','Mulcher · metal chamber & rock sump',steel,outer.subtract(inner).subtract(rimHoles),{section:Y, translucent:true})
  at('cover','Shaft cover · 6 mm bore',steel,alongY(cyl(-66,-61,97))
    .subtract(holes(-67,-60)).subtract(rimHoles).subtract(alongY(cyl(-67,-60,3))),{translucent:true})
  for (const [x,z] of fasteners) {
    at(`cover-${x}-${z}`,'M4 × 16 · cover screw',graphite,
      alongY(union(cyl(-69,-66,3.8,3.8,6),cyl(-66,-50,2))).translate([x,0,z]))
  }
  at('mill-support','Metal shield saddle',graphite,
    box(0,0,-80,180,108,40).subtract(outer).subtract(box(0,0,-80,110,140,50)))
  at('sump-cap','Removable stone cup',graphite,union(cyl(-185,-178,38),tube(-178,-158,33,38)),{section:Y})
  at('motor775','775 motor · Ø42 × 66',steel,alongY(cyl(-132,-66,21)))
  at('brushes','Motor end bell',black,alongY(tube(-132,-123,21,22)))
  at('shaft','5 mm drive shaft',steel,alongY(cyl(-66,-36,2.5)))
  at('clamp','Four-bolt motor clamp',graphite,
    union(box(0,-69,0,80,6,128),alongY(cyl(-102,-72,26)))
      .subtract(holes(-74,-65)).subtract(alongY(cyl(-103,-65,21))))
  for (const x of [-32,32]) for (const z of [-54,54]) {
    const fastener = union(cyl(-75,-72,4,4,6),cyl(-72,-52,2),cyl(-61,-57,4,4,6))
    at(`m4-${x}-${z}`,'M4 × 20 · clamp bolt & nut',steel,alongY(fastener).translate([x,0,z]))
  }
  const rotor = union(box(0,-46,0,64,12,14),alongY(cyl(-58,-36,12)))
    .subtract(alongY(cyl(-59,-35,2.5))).subtract(box(0,-46,0,66,3,3))
  at('rotor','Machined rotor · line slots',graphite,rotor,{spin:true})
  at('line','2.4 mm nylon line · 10 mm clearance','#ff9c32',union(alongX(cyl(-80,-5,1.2)),
    alongX(cyl(5,80,1.2))).translate([0,-46,0]),{spin:true})
  // Full-bore transfer: there is no reducer, internal socket or exposed lip.
  const bend = (angle,x,z) => {
    const circle = r => Array.from({length:80},(_,i) => {
      const a = i*Math.PI/40
      return [bendR + r*Math.cos(a),r*Math.sin(a)]
    })
    return M.revolve([circle(barrel+4),circle(barrel).reverse()],80,90)
      .rotate([0,0,angle]).rotate([90,0,0]).translate([x,Y,z])
  }
  const low=riserX-bendR, high=riserX+bendR, odR=barrel+4
  const pipe = union(alongX(tube(millX+116,low,barrel,odR)).translate([0,Y,railZ]),
    bend(-90,low,railZ+bendR),tube(railZ+bendR,Z-bendR,barrel,odR).translate([riserX,Y,0]),
    bend(90,high,Z-bendR),alongX(tube(high,inletX,barrel,odR)).translate([0,Y,Z]))
  add('riser','4 in transfer · R120 sweeps','riser','#a2b2b9',pipe,{section:Y})
  for (const [id,x,z] of [['discharge',millX+116,railZ],['disconnect',inletX,Z]]) {
    const sleeve=(half,ri,ro)=>alongX(tube(x-half,x+half,ri,ro)).translate([0,Y,z])
    add(id,'4 in split sleeve · elastomer','riser',black,sleeve(16,odR,odR+3),{section:Y})
    add(`${id}-band`,'Removable band clamp','riser',steel,sleeve(12,odR+3,odR+5),{section:Y})
  }
}
