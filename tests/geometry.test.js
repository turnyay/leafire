import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { unzipSync } from 'fflate'
import parts from '../cad/assembly.js'
import { cycloneX as X, deck, Y, Z, drumH } from '../cad/layout.js'

const get = id => parts.find(p => p.id === id).solid
const hits = (id, a, b) => get(id).rayCast(a, b)
const model = path => readFileSync(`public/model/${path}`)
const manifest = JSON.parse(model('parts.json'))

test('print archive matches viewer, with paired oriented edges and positive volume', () => {
  const bundle = unzipSync(model('leafire-cart.zip'))
  for (const p of manifest.filter(p => p.fabricate)) {
    const bytes = model(p.file)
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

test('open tangential inlet, closed far wall and continuous dust chute', () => {
  for (const offset of [-31, 0, 31]) {
    assert.equal(hits('scroll', [240, Y+offset, Z], [X, Y+offset, Z]).length, 0)
    assert.equal(hits('scroll', [X, Y+offset, Z], [650, Y+offset, Z]).length, 2)
  }
  for (const id of ['cone','plate','spout','disk','lid','finder','roof','filter-base']) {
    assert.equal(hits(id, [X+49,0,200], [X+49,0,1490]).length, 0, id)
  }
  assert.ok(get('spout').boundingBox().min[2] < get('inner-can').boundingBox().max[2])
  assert.equal(get('inner-can').boundingBox().min[2], 6)
  assert.equal(get('lid').boundingBox().max[2], drumH+12)
  assert.equal(get('disk').boundingBox().max[2], get('plate').boundingBox().min[2])
  assert.ok(get('brute').boundingBox().max[0] < 744)
  assert.ok(get('brute').boundingBox().max[1] < deck[1]/2)
})

test('no direct bypass around media, finder or plenum; top open', () => {
  for (let x = -158.7; x < 160; x += 2.3) {
    const blocked = ['media','frame','plenum'].some(id => hits(id,[X+x,0,1411],[X+x,0,1565]).length)
    assert.ok(blocked, `bypass at x=${x}`)
    assert.equal(hits('filter-base',[X+x,0,1390],[X+x,0,1411]).length > 0, Math.abs(x) > 65)
  }
  assert.equal(hits('outlet',[X,0,1540],[X,0,1700]).length, 0)
  assert.equal(get('finder').boundingBox().max[2], get('filter-base').boundingBox().max[2])
})
