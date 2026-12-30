import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { unzipSync } from 'fflate'
import parts from '../cad/assembly.js'
import { cycloneX as X, deck, Y, Z, drumH, railZ, jets, jetAngle, jetPoint, injection,
  arcCenter, arcPoint, turnR, turnStart, mountShift, barrelStations, panelClear } from '../cad/layout.js'
import { courses, seamCenters } from '../cad/courses.js'
import { M, Mesh, cyl, box, alongX, tube, union } from '../cad/solid.js'
import { leafPath, airPath } from '../src/flow.js'

const get = id => parts.find(p => p.id === id).solid
const hits = (id, a, b) => get(id).rayCast(a, b)
const model = path => readFileSync(`public/model/${path}`)
const manifest = JSON.parse(model('parts.json'))
const jobs = JSON.parse(model('schedule.json'))
const job = key => jobs.find(r=>r.key===key)

test('each BOM ID has primary work or procurement, valid backlinks and packed files', () => {
  const bundle=unzipSync(model('leafire-cart.zip'))
  const routes=jobs.map(r=>`/?shop=${r.page}&item=${r.key}`)
  assert.equal(new Set(routes).size,jobs.length)
  assert.deepEqual(manifest.map(p=>p.id),[...parts.map(p=>p.id),'test-collar'])
  for (const [i,p] of manifest.entries()) {
    assert.equal(+p.number,i+1)
    assert.deepEqual(p.jobs,routes.filter((_,k)=>jobs[k].ids.includes(i+1)))
    assert.ok(jobs.some(r=>!r.relatedOnly && r.ids.includes(i+1)),p.id)
    assert.ok(model(p.file).length>84)
  }
  const files=[]
  for (const r of jobs) {
    assert.ok(r.ids.length && r.ids.every(n=>manifest[n-1]),r.key)
    assert.ok(r.qty>0 && r.spec && r.detail && r.source && r.unit && r.scope,r.key)
    assert.match(r.key,/^[a-z0-9-]+$/)
    if(!r.file) continue
    files.push(r.file)
    const path=r.page==='print'?'stl':r.group==='Sheet seals'?'gaskets':'drawings'
    assert.deepEqual(model(r.file),Buffer.from(bundle[`${path}/${r.file}`]))
  }
  assert.deepEqual(files.sort(),readdirSync('public/model').filter(f=>/\.(stl|svg)$/.test(f)).sort())
  for(const file of ['bom.csv','to-print.csv','to-make.csv','to-buy.csv','parts.json','schedule.json']) {
    assert.deepEqual(model(file),Buffer.from(bundle[file]))
    if(file.endsWith('.csv')) {
      const count=file==='bom.csv'?manifest.length:jobs.filter(r=>file===`to-${r.page}.csv`).length
      assert.equal(model(file).toString().split('\r\n').length,count+1)
    }
  }
})

test('physical takeoff counts expand kits, seals and hardware without duplicating bought assemblies',()=>{
  const prints=jobs.filter(r=>r.page==='print')
  assert.equal(prints.length,26)
  assert.equal(prints[0].scope,'Gauge')
  const slices=JSON.parse(readFileSync('validation.json')).parts
  for(const row of prints) {
    const p=manifest[row.ids[0]-1]
    assert.equal(row.qty,1)
    assert.ok(p.fabricate && row.file===p.file && slices[row.file].sha256===p.sha256 && row.filamentM>0)
  }
  const seals=jobs.filter(r=>r.group==='Sheet seals')
  assert.equal(seals.length,11)
  assert.equal(seals.reduce((n,r)=>n+r.qty,0),21)
  for (const seal of seals) assert.equal(seal.qty,get(seal.key).decompose().length)
  const quantity=key=>job(key).qty
  const axial=parts.filter(p=>p.id.startsWith('fasteners-')&&p.id!=='fasteners-1295')
  const seamCount=courses.length*4
  const m5=axial.reduce((n,p)=>n+p.solid.decompose().length,0)+seamCount*3
  assert.equal(m5,68)
  for(const key of ['course-bolts','course-nuts']) assert.equal(quantity(key),m5)
  assert.equal(quantity('pins'),2*seamCount)
  for(const key of ['roof-bolts','roof-inserts']) assert.equal(quantity(key),get('inserts').decompose().length)
  for(const key of ['base-bolts','base-nuts','base-washers']) assert.equal(quantity(key),get('plate-bolts').decompose().length)
  for(const key of ['cover-screws','clamp-bolts','clamp-nuts']) assert.equal(quantity(key),4)
  assert.equal(quantity('blowers'),jets.length)
  assert.equal(quantity('packs'),jets.length)
  assert.equal(quantity('wagon'),1)
  assert.equal(job('wagon').ids.length,18)
  assert.equal(job('panel').ids.length,2)
  assert.equal(quantity('feet'),get('mill-support').decompose().length)
  assert.equal(job('mill-anchors').scope,'Mill option')
  assert.equal(quantity('angle-screws'),4*2+4*4)
  assert.equal(quantity('shelf-screws'),2*4+2*2)
  assert.equal(quantity('support-screws'),2*(quantity('saddle-clips')+quantity('cradle-clips'))+4)
  assert.equal(quantity('wall-screws'),4*3)
  assert.equal(quantity('floor-screws'),4*4)
})

test('wood cut list matches cart solids and shelf access',()=>{
  const wood=jobs.filter(r=>r.group==='Woodwork')
  assert.equal(wood.reduce((s,r)=>s+r.qty,0),18)
  for(const item of wood) {
    assert.match(model(item.file).toString(),/DO NOT SCALE/)
    if(!item.key.startsWith('plenum')) assert.equal(item.qty,item.ids.length)
  }
  assert.equal(get('plenum').volume(),(530+480)*2*135*25)
  assert.ok(Math.abs(get('shelf').volume()-(790*490-108*130)*26)<1e-5)
  assert.equal(hits('shelf',[-175,-118,260],[-175,-118,300]).length,0)
  assert.deepEqual(get('brace155').boundingBox(),{min:[-729,122.5,20],max:[-468,187.5,264]})
  assert.ok(Math.abs(get('brace155').volume()-(38*38+38*(223+206))*65)<1e-5)
})

function reimport(file) {
  const data = model(file)
  const vertices = new Map(), triangles = [], positions = []
  for (let j=96;j<data.length;j+=50) for (const i of [0,12,24]) {
    const xyz = [0,4,8].map(k => data.readFloatLE(j+i+k))
    const key = String(xyz)
    if (!vertices.has(key)) {
      vertices.set(key,vertices.size)
      positions.push(...xyz)
    }
    triangles.push(vertices.get(key))
  }
  const solid = new M(new Mesh({numProp:3,vertProperties:new Float32Array(positions),triVerts:new Uint32Array(triangles)}))
  assert.equal(solid.status(),'NoError',file)
  assert.equal(solid.decompose().length,1,file)
  return solid
}

test('print archive matches viewer, with paired oriented edges and positive volume', () => {
  const bundle = unzipSync(model('leafire-cart.zip'))
  for (const p of manifest.filter(p => p.fabricate)) {
    const bytes = model(p.file)
    reimport(p.file)
    assert.deepEqual(bytes, Buffer.from(bundle[`stl/${p.file}`]))
    assert.ok(p.size.every(n => n <= 212.01 && n > 0), p.file)
    const edges = new Map()
    let volume = 0
    for (let j = 96; j < bytes.length; j += 50) {
      const [a,b,c] = [0,12,24].map(i => [0,4,8].map(k => bytes.readFloatLE(j+i+k)))
      volume += (a[0]*(b[1]*c[2]-c[1]*b[2]) + a[1]*(b[2]*c[0]-c[2]*b[0]) +
        a[2]*(b[0]*c[1]-c[0]*b[1])) / 6
      for (const [u,v] of [[a,b], [b,c], [c,a]]) {
        assert.notEqual(String(u), String(v), p.file)
        const key = `${u}|${v}`
        assert.ok(!edges.has(key), `${p.file} duplicate directed edge ${key}`)
        edges.set(key, `${v}|${u}`)
      }
    }
    for (const reverse of edges.values()) assert.ok(edges.has(reverse), `${p.file} open edge`)
    assert.ok(volume > 0 && Math.abs(volume/1000 - p.volumeCm3) < 0.1, p.file)
  }
})

test('70 mm swept probes pass through both exported sockets and curved ports; main bore clear', () => {
  for (const [stage,x] of jets.entries()) {
    const barrel = reimport(`barrel-${stage ? 'downstream' : 'upstream'}.stl`)
    const collar = reimport(`collar-${stage+1}.stl`)
    const circle = Array.from({length:64},(_,i) => [turnR+35*Math.cos(i*Math.PI/32),35*Math.sin(i*Math.PI/32)])
    const probes = [
      alongX(cyl(-200,turnStart,35)).rotate([0,0,jetAngle]).translate([x,Y,railZ]),
      M.revolve(circle,80,injection-jetAngle).rotate([0,0,jetAngle-90]).translate(arcCenter(x)),
      alongX(cyl(0,120,35)).rotate([0,0,injection]).translate(arcPoint(x,injection)),
      alongX(cyl(barrelStations[0],barrelStations[2],50.5)).translate([0,Y,railZ]),
    ]
    for (const s of [barrel,collar]) for (const probe of probes) {
      assert.ok(s.intersect(probe).volume() < 0.001, `stage ${stage+1}`)
    }
    const origin = jetPoint(x,turnStart-4)
    assert.equal(barrel.rayCast(origin,jetPoint(x,turnStart-4,0,41)).length,2)
    assert.equal(injection,-24)
    assert.ok(Math.abs(arcPoint(x,injection)[1]-Y-50.8)<1)
  }
})

test('battery removal, latch access and intake cylinders clear stationary parts', () => {
  for (const [i,x] of jets.entries()) {
    const place = s => s.rotate([0,0,jetAngle]).translate([x,Y,railZ])
    const slide = place(box(mountShift-542,0,120.894,318.684,92.18,81.788))
    const reach = place(box(mountShift-423,0,115,48,136,32))
    const air = place(alongX(cyl(mountShift-673,mountShift-522.83,70)))
    for (const p of parts.filter(p => p.id !== `battery-${i+1}` && p.id !== `release-${i+1}`)) {
      for (const probe of [slide,reach,air]) assert.ok(probe.intersect(p.solid).volume() < 0.01,p.id)
    }
  }
})

test('clamp bores, shaft, rotor clearance and steering arc', () => {
  for (const id of ['cover','clamp']) {
    for (const x of [-32,32]) for (const z of [-54,54]) {
      assert.equal(hits(id,[-175+x,-195,railZ+z],[-175+x,-175,railZ+z]).length,0)
    }
  }
  for (const r of [2.6,2.9,3.1]) {
    assert.equal(hits('cover',[-175+r,-190,railZ],[-175+r,-179,railZ]).length, r<3 ? 0 : 2)
  }
  for(let a=-35;a<=35;a+=5) {
    const tow = get('drawbar').translate([-562,0,0]).rotate([0,0,a]).translate([562,0,0])
    for (const id of ['deck','bed','brute','lid','disk']) assert.ok(tow.intersect(get(id)).volume()<0.01,id)
  }
})

test('no nominal solid interference', () => {
  const collisions = []
  for (const [i, a] of parts.entries()) {
    const A = a.solid.boundingBox()
    for (const b of parts.slice(i+1)) {
      const B = b.solid.boundingBox()
      if (A.min.some((m,k) => m >= B.max[k] || B.min[k] >= A.max[k])) continue
      const v = a.solid.intersect(b.solid).volume()
      if (v > 0.01) collisions.push([a.id,b.id,v])
    }
  }
  assert.deepEqual(collisions, [])
})

test('motion centerlines clear the entire assembly; only air crosses media', () => {
  for (const path of [leafPath, airPath]) {
    const samples = path.getSpacedPoints(480).map(p => p.toArray())
    const crossed = new Set()
    for (const { solid, id } of parts) {
      const { min, max } = solid.boundingBox()
      for (let i=1;i<samples.length;i++) {
        const [a,b] = [samples[i-1], samples[i]]
        if (a.some((n,k)=>Math.min(n,b[k])>max[k]||Math.max(n,b[k])<min[k])) continue
        if (solid.rayCast(a,b).length) crossed.add(id)
      }
    }
    assert.deepEqual([...crossed],path===leafPath ? [] : ['media'])
  }
})

test('101 mm swept probe clears exported 4 in discharge, both bends and tangential entry', () => {
  const circle = Array.from({length:80},(_,i)=>[120+50.5*Math.cos(i*Math.PI/40),50.5*Math.sin(i*Math.PI/40)])
  const bend = (a,x,z)=>M.revolve(circle,80,90).rotate([0,0,a]).rotate([90,0,0]).translate([x,Y,z])
  const probes = [
    alongX(cyl(-100,-40,50.5)).translate([0,Y,390]),bend(-90,-40,510),
    cyl(510,1080,50.5).translate([80,Y,0]),bend(90,200,1080),
    alongX(cyl(200,X,50.5)).translate([0,Y,1200]),
  ]
  for(const file of ['riser.bin','shield.bin','disconnect.bin','discharge.bin','scroll-3.stl','finder.stl']) {
    const s=reimport(file)
    for(const probe of probes) assert.ok(s.intersect(probe).volume()<0.01,file)
  }
  for(const x of [210,245]) {
    const id=x===210?'riser':'scroll-3'
    assert.equal(hits(id,[x,Y,Z],[x,Y,Z+50.6]).length,0)
    assert.equal(hits(id,[x,Y,Z],[x,Y,Z+55]).length,2)
  }
  for (const offset of [-50, 0, 50]) {
    assert.equal(hits('scroll-3', [210, Y+offset, Z], [X, Y+offset, Z]).length, 0)
    assert.equal(hits('scroll-4', [X, Y+offset, Z], [650, Y+offset, Z]).length, 2)
  }
})

test('registered quarters: mating pilot, seam dowels, fastener clearance and seal templates', () => {
  const prints=manifest.filter(p=>p.fabricate && p.group==='cyclone')
  assert.equal(prints.length,15)
  const bundle=unzipSync(model('leafire-cart.zip'))
  for(const {pattern} of manifest.filter(p=>p.pattern)) {
    const svg=model(pattern)
    assert.deepEqual(Buffer.from(bundle[`gaskets/${pattern}`]),svg)
    assert.match(svg.toString(),/mm" height="[\d.]+mm"/)
    const loops=svg.toString().match(/M/g).length
    if(pattern.endsWith('-seals.svg')) assert.equal(loops,6,pattern)
    if(/^seal-\d/.test(pattern)) assert.equal(loops,10,pattern)
  }
  for(const c of courses) {
    const {id,bottom,top,large,small}=c
    const pieces=[1,2,3,4].map(q=>reimport(`${id}-${q}.stl`))
    assert.equal(get(`${id}-locks`).decompose().length,20)
    assert.equal(get(`${id}-seals`).decompose().length,4)
    for(const [i,p] of pieces.entries()) {
      const angle=i*Math.PI/2
      const point=(r,t,z,a=angle)=>[X+r*Math.cos(a)-t*Math.sin(a),r*Math.sin(a)+t*Math.cos(a),z]
      for(const {x,z} of seamCenters(c)) {
        const a=point(x,-10,z),b=point(x,10,z)
        assert.equal(p.rayCast(a,b).length,0)
        assert.equal(pieces[(i+3)%4].rayCast(a,b).length,0)
        assert.equal(get(`${id}-locks`).rayCast(point(x,-15,z),point(x,20,z)).length,2)
        assert.equal(get(`${id}-seals`).rayCast(point(x-5,-2,z),point(x-5,2,z)).length,2)
      }
      for(const a of [angle+Math.PI/8,angle+3*Math.PI/8]){
        for(const [r,z] of [[small,bottom],[large,top]]) {
          assert.equal(p.rayCast(point(r+16,0,z-9,a),point(r+16,0,z+9,a)).length,0)
        }
      }
      const axial=(r,z0,z1)=>p.rayCast(point(r,0,z0,angle+0.4),point(r,0,z1,angle+0.4))
      assert.equal(axial(large+4,top+1,top+5).length,1)
      assert.equal(axial(small+4,bottom-1,bottom+2.1).length,0)
      assert.equal(axial(small+4,bottom-1,bottom+3).length,1)
    }
  }
})

test('dust chute clears lid stack and ends 50 mm inside the removable bin', () => {
  for (const {id,solid} of parts.filter(p=>p.group==='cyclone'||['disk','lid','filter-base'].includes(p.id))) {
    assert.ok(solid.intersect(cyl(200,1340,49.5).translate([X,0,0])).volume()<0.01,id)
  }
  assert.equal(get('inner-can').boundingBox().max[2]-get('spout-low').boundingBox().min[2],50)
  assert.equal(get('inner-can').boundingBox().min[2], 6)
  assert.equal(get('lid').boundingBox().max[2], drumH+12)
  assert.equal(get('disk').boundingBox().max[2], get('plate-seal').boundingBox().max[2]-2)
  assert.ok(get('brute').boundingBox().max[0] < 744)
  assert.ok(get('brute').boundingBox().max[1] < deck[1]/2)
})

test('V3 spout can be inserted; both gasket faces, bolt penetrations and bearing lands close nominally',()=>{
  const stack=union(get('lid'),get('disk'),get('plate-seal'))
  const spout=reimport('spout-high.stl')
  // Continuous travel: the full portion below the foot fits in the swept
  // cylinder. Check the mesh envelope and stack separately, not just final fit.
  const lower=spout.intersect(box(X,0,650,220,220,174))
  const extent=lower.boundingBox()
  assert.ok(Math.abs(extent.max[0]-extent.min[0]-148)<0.001)
  assert.ok(lower.subtract(cyl(580,740,74.1).translate([X,0,0])).volume()<0.001)
  assert.ok(stack.intersect(cyl(580,760,74.9).translate([X,0,0])).volume()<0.001)
  assert.equal(job('plate-seal').file,'plate-seal-v3.svg')
  assert.equal(job('plate-seal').qty,2)
  assert.ok(!readdirSync('public/model').includes('plate-seal.svg'))
  const loops=model(job('plate-seal').file).toString().match(/M[^Z]+/g)
  const widths=loops.map(path=>{
    const x=path.slice(1).split('L').map(pt=>Number(pt.split(',')[0]))
    return Math.max(...x)-Math.min(...x)
  }).sort((a,b)=>b-a)
  assert.deepEqual(widths.slice(0,2),[204,150])
  assert.ok(widths.length===10 && widths.slice(2).every(w=>Math.abs(w-8.6)<0.01))
  // With the lower gasket let into the underside of the disk, both faces
  // must have backing everywhere, including the eight bolt lands.
  for(const gasket of get('plate-seal').decompose()) {
    assert.ok(Math.abs(gasket.volume()/2-14549)<16) // faceted cylinders
    const {min,max}=gasket.boundingBox()
    const below=min[2]<drumH+20 ? get('lid'):get('disk')
    const above=max[2]<drumH+20 ? get('disk'):get('spout-high')
    for(const [offset,support] of [[-2,below],[2,above]]) {
      assert.ok(gasket.translate([0,0,offset]).subtract(support).volume()<0.001)
    }
  }
  // Two circumferential barriers inside and outside the pitch circle,
  // and the foot spans the clearance annulus from the spout wall outward.
  const closed=union(stack,get('plate-bolts'),get('spout-high'))
  for(const [z,h,ri,ro] of [[0,42,75,84.65],[0,42,93.45,102],[32,10,50,84.65]]) {
    assert.ok(tube(drumH+z,drumH+z+h,ri,ro).translate([X,0,0]).subtract(closed).volume()<0.001)
  }
  for(let i=0;i<8;i++) {
    const at=[X+89*Math.cos(i*Math.PI/4),89*Math.sin(i*Math.PI/4),drumH]
    assert.ok(cyl(-2,0,11.99).translate(at).subtract(get('plate-bolts')).volume()<0.001)
    assert.ok(tube(0,1,4.31,12).translate(at).subtract(get('lid')).volume()<0.001)
    assert.ok(cyl(42,45,5.9).translate(at).subtract(get('plate-bolts')).volume()<0.001)
  }
})

test('no direct bypass around media, finder or plenum; top open', () => {
  for (let x = -263.7; x < 264; x += 2.3) {
    const blocked = ['media','frame','plenum'].some(id => hits(id,[X+x,0,1411],[X+x,0,1565]).length)
    assert.ok(blocked, `bypass at x=${x}`)
    assert.equal(hits('filter-base',[X+x,0,1296],[X+x,0,1316]).length > 0, Math.abs(x) > 65)
  }
  assert.equal(panelClear,480)
  assert.equal(hits('outlet',[X+239,0,1500],[X+239,0,1700]).length, 0)
  assert.equal(hits('outlet',[X+241,0,1500],[X+241,0,1700]).length, 2)
  assert.equal(get('seal').boundingBox().max[2], get('filter-base').boundingBox().max[2])
})
