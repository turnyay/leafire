import { add, alongX, alongY, box, cyl, radial, tube, union, steel } from './solid.js'
import { barrel, cycloneX, inletX, printColor, shellR, Y, Z } from './layout.js'

// The x/y split planes pass through the middle of the compressed gasket,
// not through the printed parts. All dimensions below are assembly mm.
export const courses = [
  { id:'cone-low', label:'Lower cone', bottom:780, top:938, small:50, large:113 },
  { id:'cone-high', label:'Upper cone', bottom:940, top:1099, small:113, large:shellR },
  { id:'scroll', label:'Tangential inlet', bottom:1101, top:1295, small:shellR, large:shellR },
]
const teal='#297c77'
const station = (r,shape) => radial(8,shape.translate([r+16,0,0])).rotate([0,0,22.5])
const drills = (r,z) => station(r,cyl(z-10,z+11,2.8,2.8,20))

// Eight mm flange on each side. A 4 mm high annular key crosses the
// 2 mm gasket and seats 2 mm into a 2.4 mm deep relieved pocket.
export function male(r,z) {
  return union(tube(z-8,z,r,r+24),tube(z,z+4,r+2,r+6)).subtract(drills(r,z))
}
export function female(r,z) {
  return tube(z,z+8,r,r+24).subtract(pocket(r,z)).subtract(drills(r,z))
}
export const pocket = (r,z) => tube(z-0.1,z+2.4,r+1.6,r+6.4)
const place = (id,name,color,s,attrs={})=>add(id,name,'cyclone',color,
  s.translate([cycloneX,0,0]),{section:0,...attrs})

export function axialJoint(r,z,level,roof=false) {
  const attrs={level}
  place(`seal-${z}`,'Continuous 2 mm flange gasket',teal,
    tube(z,z+2,r+6.5,r+24).subtract(drills(r,z)),attrs)
  const screw=union(cyl(z-12,z-8,4.6,4.6,6),cyl(z-8,z+(roof?12:17),2.5,2.5,20))
  const kit=roof ? screw : union(screw,cyl(z+10,z+15,4.6,4.6,6))
  place(`fasteners-${z}`,roof?'8 × M5 × 20 · blind inserts':'8 × M5 × 25 · bolts & nuts',
    steel,station(r,kit),attrs)
}

// Straight lands at both ends provide room for a socket and flat nut seats.
function loft({bottom,top,small,large},extra) {
  return union(cyl(bottom, bottom+22,small+extra),
    cyl(bottom+22,top-22,small+extra,large+extra),cyl(top-22,top,large+extra))
}
export function seamCenters({bottom,top,small,large}) {
  return [0.16,0.33,0.5,0.67,0.84].map((f,i)=>{
    const z=bottom+(top-bottom)*f
    const r=small+(large-small)*(z-bottom-22)/(top-bottom-44)
    return {x:r+15,z,pin:i%2===1}
  })
}
function sidePattern(course,kind) {
  const shape=seamCenters(course).map(({x,z,pin})=>{
    const hardware=pin ? cyl(-7,7,2.5,2.5,20) :
      union(cyl(-12,-8,4.6,4.6,6),cyl(-8,17,2.5,2.5,20),cyl(8,13,4.6,4.6,6))
    return alongY(kind==='drill' ? cyl(-24,24,pin?2.7:2.8,pin?2.7:2.8,20) : hardware)
      .translate([x,0,z])
  })
  return radial(4,union(...shape))
}

export function buildCourses() {
  for(const [index,course] of courses.entries()) {
    const {id,label,bottom,top,small,large}=course
    const level=index+2
    const cross = width => union(box(0,0,(bottom+top)/2,width,440,top-bottom+20),
      box(0,0,(bottom+top)/2,440,width,top-bottom+20))
    // Each seam has two removable locating pins and three transverse bolts.
    const flanges=loft(course,24).intersect(cross(16))
    const outer=union(loft(course,6),flanges)
    let body=outer.subtract(loft(course,0))
    if(id==='scroll') {
      const inlet=(start,r)=>alongX(cyl(start-cycloneX,0,r)).translate([0,Y,Z])
      body=union(outer,inlet(inletX,barrel+4))
        .subtract(union(loft(course,0),inlet(inletX-1,barrel)))
    }
    body=union(body,female(small,bottom),male(large,top))
      .subtract(pocket(small,bottom)).subtract(drills(small,bottom)).subtract(drills(large,top))
      .subtract(sidePattern(course,'drill'))
    const seal=body.intersect(cross(2))
    place(`${id}-seals`,`${label} · 4 profiled seam seals`,teal,seal,{level})
    place(`${id}-locks`,`${label} · 12 M5 × 25 + 8 Ø5 × 14 pins`,
      steel,sidePattern(course,'hardware'),{level})
    for (const [q,[sx,sy]] of [[1,1],[-1,1],[-1,-1],[1,-1]].entries()) {
      const quadrant=box(sx*111,sy*111,(bottom+top)/2,220,220,top-bottom+20)
      place(`${id}-${q+1}`,`${label} · quadrant ${q+1}`,printColor,body.intersect(quadrant),
        {fabricate:true,level,quadrant:[sx,sy],course:id})
    }
    axialJoint(large,top,level,id==='scroll')
  }
}
