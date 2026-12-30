import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { zipSync, strToU8 } from 'fflate'
import { BufferGeometry, BufferAttribute, Mesh } from 'three'
import { STLExporter } from 'three/addons/exporters/STLExporter.js'
import parts from './assembly.js'
import { tube } from './solid.js'
import { socketR, fit } from './layout.js'

// The viewer and the archive consume the very same binary STLs (mm, Z up).
const output = 'public/model'
mkdirSync(output, { recursive: true })
const exporter = new STLExporter()
const archive = {}
const manifest = []
const gauge = { id: 'test-collar', name: '2724 fit gauge · print first',
  solid: tube(0, 12, socketR + fit, socketR + fit + 5), fabricate: true, group: 'gauge' }

// Divide large shells into flat bond faces for a 220 mm build volume.
// Preserve world coordinates so reassembly never depends on a second layout.
function tiles({ solid, ...part }) {
  if (!part.fabricate) return [{ solid, ...part }]
  let sections = [solid]
  for (let i = 0; i < 3; i++) {
    const normal = [0, 0, 0]
    normal[i] = 1
    sections = sections.flatMap(s => {
      const { min, max } = s.boundingBox()
      const length = max[i] - min[i]
      const count = Math.ceil(length / 212)
      const pieces = []
      for (let k = 1; k < count; k++) {
        const [above, below] = s.splitByPlane(normal, min[i] + length * k / count)
        pieces.push(below)
        s = above
      }
      return [...pieces, s]
    })
  }
  sections = sections.flatMap(s => s.decompose())
  const total = sections.reduce((sum, s) => sum + s.volume(), 0)
  if (Math.abs(total - solid.volume()) > 0.1) throw Error(`Bad split: ${part.id}`)
  return sections.map((s, i) => ({ solid: s, ...part, parent: part.id,
    id: sections.length === 1 ? part.id : `${part.id}-${i+1}` }))
}

for (const { solid, ...part } of [...parts, gauge].flatMap(tiles)) {
  if (solid.status() !== 'NoError' || solid.volume() <= 0) throw Error(`Invalid solid: ${part.id}`)
  const { min, max } = solid.boundingBox()
  const size = min.map((v, i) => +(max[i] - v).toFixed(2))
  const { vertProperties, triVerts } = solid.getMesh()
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(vertProperties, 3))
  geometry.setIndex(new BufferAttribute(triVerts, 1))
  const bytes = new Uint8Array(exporter.parse(new Mesh(geometry), { binary: true }).buffer)
  const file = `${part.id}.${part.fabricate ? 'stl' : 'bin'}`
  writeFileSync(`${output}/${file}`, bytes)
  if (part.fabricate) archive[`stl/${file}`] = bytes
  manifest.push({ ...part, number: String(manifest.length+1).padStart(3,'0'), size, file, triangles: triVerts.length / 3,
    sha256: createHash('sha256').update(bytes).digest('hex'),
    volumeCm3: +(solid.volume() / 1000).toFixed(2) })
}
const json = JSON.stringify(manifest, null, 2)
writeFileSync(`${output}/parts.json`, json)
archive['parts.json'] = strToU8(json)
const bom = ['ID,part,name,group,source,x_mm,y_mm,z_mm,filename', ...manifest.map(p =>
  [p.number,p.id,`"${p.name}"`,p.group,p.fabricate ? 'print' : 'reference',...p.size,p.fabricate ? p.file : ''].join(','))].join('\n')
archive['bom.csv'] = strToU8(bom)
writeFileSync(`${output}/bom.csv`,bom)
if (existsSync('validation.json')) archive['validation.json'] = readFileSync('validation.json')
for (const file of ['README.md', 'package.json', 'package-lock.json', ...readdirSync('cad').map(f => `cad/${f}`)]) {
  archive[file] = readFileSync(file)
}
writeFileSync(`${output}/leafire-cart.zip`, zipSync(archive))
console.log(`${parts.length} assembly parts; ${manifest.filter(p => p.fabricate).length} custom STLs including test collar.`)
