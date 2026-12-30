import { CatmullRomCurve3, Vector3 } from 'three'
import { M, Mesh, add, tube, profile, alongX, graphite, black, steel } from './solid.js'
import { Y, railZ, hosePoints, hose, printColor } from './layout.js'

// A continuous hollow sweep; the leaf path uses these same centerline points.
function corrugated() {
  const curve = new CatmullRomCurve3(hosePoints.map(p => new Vector3(...p)))
  const steps = 300, n = 40
  const { normals, binormals } = curve.computeFrenetFrames(steps,false)
  const positions = [], indices = []
  const connect = (a,b) => {
    for (let i=0;i<n;i++) {
      const j=(i+1)%n
      indices.push(a+i,a+j,b+i,b+i,a+j,b+j)
    }
  }
  for (let k=0;k<=steps;k++) {
    const center = curve.getPointAt(k/steps)
    for (const r of [k%3 ? hose+3 : hose+6,hose]) {
      for (let j=0;j<n;j++) {
        const a=2*Math.PI*j/n
        positions.push(...center.clone().addScaledVector(normals[k],r*Math.cos(a))
          .addScaledVector(binormals[k],r*Math.sin(a)).toArray())
      }
    }
    const a = 2*k*n
    if (k) { connect(a-2*n,a); connect(a+n,a-n) }
  }
  connect(n,0)
  connect(steps*2*n,steps*2*n+n)
  return new M(new Mesh({numProp:3,vertProperties:new Float32Array(positions),triVerts:new Uint32Array(indices)}))
}

export function intake() {
  const wand = (id,name,color,s,opts) => add(id,name,'intake',color,s.translate([...hosePoints[0].slice(0,2),0]),opts)
  const foot = 850-4*304.8
  wand('wand','4 ft · 2½ in conduit', '#95a2aa',tube(foot,850,hose,36.51))
  wand('mouth','Flared pickup shoe',printColor,profile([
    [65,-432],[70,-432],[41,foot],[41,foot+29],[36.51,foot+29],[36.51,foot],[hose,foot],
  ]),{fabricate:true,section:-510})
  wand('cuff','Wand hose cuff',graphite,tube(808,850,36.51,42).add(tube(850,890,38,42)))
  wand('grip','Wand grip',black,tube(468,680,36.51,41))
  add('flex','2½ in ribbed suction hose','intake','#46535e',corrugated())
  const end=hosePoints.at(-1)[0]
  add('socket','Barb hose cuff','intake',graphite,alongX(profile([
    [38,end-39],[43,end-39],[43,end+40],[hose+3,end+40],[hose+3,end],[38,end],
  ])).translate([0,Y,railZ]))
  add('hose-band','Hose clamp','intake',steel,alongX(tube(end+10,end+29,43,46)).translate([0,Y,railZ]))
}
