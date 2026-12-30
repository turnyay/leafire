import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { zipSync, strToU8 } from 'fflate'
import { BufferGeometry, BufferAttribute, Mesh } from 'three'
import { STLExporter } from 'three/addons/exporters/STLExporter.js'
import parts from './assembly.js'
import { tube } from './solid.js'
import { socketR, fit, cycloneX } from './layout.js'
import { schedule } from './schedule.js'
import { wood } from './wood.js'

// The viewer and the archive consume the very same binary STLs (mm, Z up).
const output = 'public/model'
mkdirSync(output, { recursive: true })
const exporter = new STLExporter()
const archive = {}
const manifest = []
const gauge = { id: 'test-collar', name: '2724 fit gauge · print first',
  solid: tube(0, 12, socketR + fit, socketR + fit + 5), fabricate: true, group: 'gauge' }

// Sheet patterns are derived from the modeled compressed seals, including
// the bolt and pin holes. A course uses four copies of its side profile.
function pattern(solid,side) {
  if(side) solid=solid.decompose().find(s=>s.boundingBox().min[0]>cycloneX).rotate([-90,0,0])
  const {min,max}=solid.boundingBox()
  const paths=solid.slice((min[2]+max[2])/2).toPolygons().map(poly=>
    'M'+poly.map(([x,y])=>`${(x-min[0]+1).toFixed(3)},${(max[1]-y+1).toFixed(3)}`).join('L')+'Z')
  const [w,h]=[0,1].map(i=>(max[i]-min[i]+2).toFixed(3))
  return strToU8(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}"><path fill="none" stroke="black" stroke-width="0.1" d="${paths.join('')}"/></svg>`)
}

for (const { solid, ...part } of [...parts, gauge]) {
  if (solid.status() !== 'NoError' || solid.volume() <= 0) throw Error(`Invalid solid: ${part.id}`)
  const { min, max } = solid.boundingBox()
  const size = min.map((v, i) => +(max[i] - v).toFixed(2))
  if(part.fabricate && (size.some(n=>n>212) || solid.decompose().length!==1)) {
    throw Error(`Redesign ${part.id}: printable pieces must be connected and fit with bed margin`)
  }
  const side=part.id.endsWith('-seals')
  if(side || part.id.startsWith('seal-') || ['plate-seal','gasket','seal'].includes(part.id)){
    const pair=part.id==='plate-seal'
    part.pattern=pair?'plate-seal-v3.svg':`${part.id}.svg`
    const bytes=pattern(pair?solid.decompose()[0]:solid,side)
    const [,w,h]=Buffer.from(bytes).toString().match(/width="([\d.]+)mm" height="([\d.]+)mm"/)
    part.sheetSize=[w,h].map(n=>+(n-2).toFixed(2)) // exclude the 1 mm template margin
    archive[`gaskets/${part.pattern}`]=bytes
    writeFileSync(`${output}/${part.pattern}`,bytes)
  }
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
let slices
if (existsSync('validation.json')) {
  const data=readFileSync('validation.json')
  const { parts: results }=JSON.parse(data)
  if (manifest.filter(p=>p.fabricate).every(p=>results[p.file]?.sha256===p.sha256)) {
    archive['validation.json']=data
    slices=results
  } else console.warn('Cart meshes changed. Repeat tests/slice.py before sharing the print set.')
}
const rows=schedule(manifest,slices,readFileSync('public/guide/index.html','utf8'))
const link = row => `/?shop=${row.page}&item=${row.key}`
const csv = records => records.map(row=>row.map(v=>`"${String(v??'').replaceAll('"','""')}"`).join(',')).join('\r\n')
const save = (file,text,path=file) => {
  archive[path]=strToU8(text)
  writeFileSync(`${output}/${file}`,archive[path])
}
for(const item of wood) save(`cut-${item.key}.svg`,item.svg,`drawings/cut-${item.key}.svg`)
for(const p of manifest) {
  const matches=rows.filter(r=>r.ids.includes(+p.number))
  if(!matches.some(r=>!r.relatedOnly)) throw Error(`Missing fabrication or supply line for ${p.id}`)
  p.jobs=matches.map(link)
}
save('schedule.json', JSON.stringify(rows,null,2))
save('parts.json', JSON.stringify(manifest,null,2))
save('bom.csv',csv([['ID','part','name','group','source','x_mm','y_mm','z_mm','filename','viewer','schedule links'],
  ...manifest.map(p=>[p.number,p.id,p.name,p.group,p.fabricate?'print':p.pattern?'sheet':'reference',
    ...p.size,p.fabricate?p.file:p.pattern,`/?shop=parts&item=${p.number}`,p.jobs.join(' ')])]))
for(const page of ['print','make','buy']) {
  save(`to-${page}.csv`,csv([['item','section','scope','quantity','unit','description','dimensions / spec','instructions',
    'supplier / shop','source URL','model IDs','relation','download','viewer','dry slice filament m'],
  ...rows.filter(r=>r.page===page).map(r=>[r.key,r.group,r.scope,r.qty,r.unit,r.name,r.spec,r.detail,r.source,r.url,
    r.ids.map(id=>manifest[id-1].number).join(' '),r.relatedOnly?'related site only':'modeled',r.file,link(r),r.filamentM])]))
}
// This ignored output directory is owned by the generator. Do not let Vite
// copy retired adapters or old split meshes into a subsequent release.
const current=new Set([...manifest.map(p=>p.file),...rows.map(r=>r.file)])
for (const file of readdirSync(output)) {
  if (/\.(stl|bin|svg)$/.test(file) && !current.has(file)) unlinkSync(`${output}/${file}`)
}
for (const file of ['README.md', 'package.json', 'package-lock.json', 'index.html',
  ...['cad','src','tests','public/guide'].flatMap(dir=>readdirSync(dir).sort().map(f=>`${dir}/${f}`))]) {
  archive[file] = readFileSync(file)
}
const zip=zipSync(archive,{mtime:new Date(2000,0,1)})
writeFileSync(`${output}/leafire-cart.zip`,zip)
if(process.argv.includes('--archive')) {
  if(!archive['validation.json']) throw Error('Dry slice results are missing or out of date')
  mkdirSync('artifacts',{recursive:true})
  writeFileSync('artifacts/leafire-cart.zip',zip)
}
console.log(`${parts.length} assembly parts; ${manifest.filter(p => p.fabricate).length} custom STLs including test collar.`)
