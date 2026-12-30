import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { STLLoader } from 'three/addons/loaders/STLLoader.js'
import { createIcons, Leaf, Download, Layers, List, Scan, X, Pause, Play } from 'lucide'
import { flow } from './flow.js'
import { jetAngle, millX, railZ, Y } from '../cad/layout.js'

const $ = selector => document.querySelector(selector)
const icons = () => createIcons({ icons:{ Leaf, Download, Layers, List, Scan, X, Pause, Play } })
icons()
const canvas = $('canvas')
const renderer = new T.WebGLRenderer({ canvas, alpha:true, antialias:true })
const gl=renderer.getContext()
const info=gl.getExtension('WEBGL_debug_renderer_info')
const software=info && /swiftshader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
renderer.setPixelRatio(Math.min(devicePixelRatio,software ? 0.85 : 1.6))
renderer.localClippingEnabled = true
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(34, 1, 3, 25000)
camera.up.set(0,0,1)
const controls = new OrbitControls(camera,canvas)
controls.minDistance = 90
controls.maxDistance = 9500
const grid = new T.GridHelper(30480,100,0x778899,0x778899)
grid.rotation.x = Math.PI/2
grid.position.z = -436
grid.material.opacity = 0.11
grid.material.transparent = true
scene.add(grid)
const light = new T.DirectionalLight(0xfffff5,2.1)
light.position.set(-2,-4,7)
const rim = new T.DirectionalLight(0xc6e5ff,1.6)
rim.position.set(4,5,3)
scene.add(new T.HemisphereLight(0xffffff,0xc8d4da,1.65),light,rim)
const shadowCanvas=document.createElement('canvas')
shadowCanvas.width=shadowCanvas.height=256
const ctx=shadowCanvas.getContext('2d')
const shade=ctx.createRadialGradient(128,128,15,128,128,128)
shade.addColorStop(0,'#060a10bf')
shade.addColorStop(1,'#060a1000')
ctx.fillStyle=shade
ctx.fillRect(0,0,256,256)
const shadow=new T.Mesh(new T.PlaneGeometry(2200,1200),new T.MeshBasicMaterial({
  map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false,
}))
shadow.position.set(130,0,-435)
scene.add(shadow)
const meshes = []
const loader = new STLLoader()
const manifest = await (await fetch('/model/parts.json')).json()
await Promise.all(manifest.filter(p => p.group !== 'gauge').map(async part => {
  const geometry = loader.parse(await (await fetch(`/model/${part.file}`)).arrayBuffer())
  if(part.spin) geometry.translate(-millX,-Y,-railZ)
  const material = new T.MeshLambertMaterial({color:part.color,side:T.DoubleSide})
  const mesh = new T.Mesh(geometry,material)
  mesh.userData = part
  scene.add(mesh)
  meshes.push(mesh)
}))
$('#loading').hidden = true
const animateFlow = flow(scene)
const layers = new Map([...new Set(meshes.map(m=>m.userData.group))].sort().map(g=>[g,true]))
layers.set('12 in grid',true)
layers.set('Motion paths',true)
let mode = 'cut', playing = true, elapsed = 8, last = performance.now(), exploded=false
let dirty=true
controls.addEventListener('change',()=>{dirty=true})
let highlight
const backward = new T.Vector3(-1,0,0).applyAxisAngle(new T.Vector3(0,0,1),T.MathUtils.degToRad(jetAngle))
const plane = (x,y,z,d) => new T.Plane(new T.Vector3(x,y,z),d)

function showMode() {
  dirty=true
  grid.visible=layers.get('12 in grid')
  shadow.visible=layers.get('wagon') && mode!=='jets'
  for(const mesh of meshes) {
    const {id,group,stage,section,spin,translucent,parent} = mesh.userData
    const mat=mesh.material
    const selected=parent || id
    mesh.visible=layers.get(group) && (mode!=='jets'||['blowers','barrel'].includes(group))
    mesh.position.set(0,0,0)
    if(spin) mesh.position.set(millX,Y,railZ)
    mat.clippingPlanes=[]
    mat.clipIntersection=false
    if(mode==='cut' && section!==undefined) {
      mat.clippingPlanes=[plane(0,1,0,-section-0.5)]
      if(selected==='scroll') {
        mat.clipIntersection=true
        mat.clippingPlanes.push(plane(-1,0,0,330))
      }
    }
    if(mode==='jets') {
      if(group==='barrel'||stage) mat.clippingPlanes=[plane(0,0,-1,railZ)]
      if(!stage && group==='blowers') mesh.visible=false
      if(exploded && stage) {
        const offset=({union:35,collar:95,liner:145,band:190})[selected.split('-')[0]] ?? 255
        mesh.position.copy(backward).multiplyScalar(offset)
      }
    }
    if(mode==='service') {
      if(/^(battery|release)-/.test(id)) mesh.position.copy(backward).multiplyScalar(180)
      if(['filter','cyclone'].includes(group)||['plate-bolts','disk','lid'].includes(id)) mesh.position.z=375
      if(id==='brute') mat.clippingPlanes=[plane(0,1,0,0)]
      if(id==='disconnect'||id==='strap231') mesh.position.y=-155
    }
    mat.opacity=translucent ? (mode==='cut' ? 0.24 : 0.55) : 1
    mat.transparent=mat.opacity<1
    mat.depthWrite=!mat.transparent
    mat.needsUpdate=true
  }
  for(const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed',b.dataset.mode===mode)
  $('#explode').hidden=mode!=='jets'
  $('#explode').textContent=exploded ? 'Mate joints' : 'Explode joints'
}
function home() {
  dirty=true
  camera.aspect = canvas.clientWidth / canvas.clientHeight
  renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
  const mobile=innerWidth<960
  const joints=mode==='jets'
  const service=mode==='service'
  controls.target.set(...(joints ? [-470,exploded ? 225 : 84,390] : [-105,-120,(service ? 668 : 486)+(mobile?85:0)]))
  const direction=joints ? [0.13,-0.47,1] : [0.26,-1,0.5]
  const d=joints ? (exploded?2300:1630) : service ? 5730 : 4920
  camera.position.copy(controls.target).addScaledVector(new T.Vector3(...direction).normalize(),
    Math.max(d*(mobile?1.23:1), (joints?1300:4580)/camera.aspect))
  camera.updateProjectionMatrix()
  controls.update()
}
window.addEventListener('resize', home)
$('#home').onclick = () => {
  layers.forEach((_,k)=>layers.set(k,true))
  $('aside').hidden=true
  showMode()
  home()
}
for(const button of document.querySelectorAll('[data-mode]')) button.onclick=()=>{
  mode=button.dataset.mode
  exploded=false
  showMode()
  home()
}
$('#explode').onclick=()=>{ exploded=!exploded; showMode(); home() }

const ray=new T.Raycaster()
const tip=$('#tip')
function select(mesh) {
  dirty=true
  if(highlight) highlight.material.emissive.set(0)
  highlight=mesh
  if(mesh) mesh.material.emissive.set(0x57752a)
  else tip.hidden=true
}
canvas.onpointerleave=()=>select()
canvas.onpointermove=e=>{
  if(e.buttons) return select()
  const {left,top,width,height}=canvas.getBoundingClientRect()
  const x=e.clientX-left, y=e.clientY-top
  ray.setFromCamera(new T.Vector2(x/width*2-1,1-y/height*2),camera)
  const hit=ray.intersectObjects(meshes.filter(m=>m.visible),false).find(({point,object})=>{
    const {clippingPlanes,clipIntersection}=object.material
    return !clippingPlanes.length || (clipIntersection ? clippingPlanes.some(p=>p.distanceToPoint(point)>=0)
      : clippingPlanes.every(p=>p.distanceToPoint(point)>=0))
  })
  select(hit?.object)
  if(!highlight) return
  const p=highlight.userData
  tip.textContent=`${p.number} · ${p.name}`
  tip.hidden=false
  tip.style.left=Math.max(6,Math.min(x+16,width-tip.offsetWidth-6))+'px'
  tip.style.top=Math.min(y+16,height-tip.offsetHeight-6)+'px'
}
controls.addEventListener('start',()=>select())
const aside=$('aside'), panel=$('#panel')
$('#close').onclick=()=>{ aside.hidden=true;select() }
function openPanel(title) {
  aside.hidden=!aside.hidden && $('aside b').textContent===title
  $('aside b').textContent=title
  panel.replaceChildren()
  aside.scrollTop=0
}
$('#layers').onclick=()=>{
  openPanel('Layers')
  for(const [group,enabled] of layers) {
    const label=document.createElement('label')
    label.className='row'
    label.innerHTML=`${group}<input type="checkbox" ${enabled?'checked':''}>`
    label.onchange=e=>{layers.set(group,e.target.checked);showMode()}
    panel.append(label)
  }
}
$('#parts').onclick=()=>{
  openPanel('Parts · mm')
  panel.innerHTML='<a href="/model/bom.csv" download>Download numbered BOM ↗</a><p>Estimated envelopes, not fit tolerances. Select a part to frame it. STL links are prototype prints.</p>'
  for(const p of manifest) {
    const row=document.createElement('div')
    row.className='row'
    row.innerHTML=`<button><small>${p.number}</small><span>${p.name}<sub>${p.size.join(' × ')}</sub></span></button>`+
      (p.fabricate ? `<a href="/model/${p.file}" download>STL</a>` : '')
    const mesh=meshes.find(m=>m.userData.id===p.id)
    row.querySelector('button').disabled=!mesh
    row.querySelector('button').onclick=()=>{
      if(mode==='jets' && !['barrel','blowers'].includes(p.group)) mode='full'
      layers.set(p.group,true)
      showMode()
      if(!mesh.visible) { mode='full'; showMode() }
      const bounds=new T.Box3().setFromObject(mesh)
      bounds.getCenter(controls.target)
      camera.position.copy(controls.target).addScaledVector(new T.Vector3(-0.3,-1,0.55).normalize(),
        Math.max(150,Math.max(...p.size)*2.6))
      controls.update()
      select(mesh)
      aside.hidden=true
    }
    panel.append(row)
  }
}
const seek=$('#seek')
function play(value) {
  dirty=true
  playing=value
  $('#play').innerHTML=`<i data-lucide="${playing?'pause':'play'}"></i>`
  $('#play').setAttribute('aria-label',playing?'Pause animation':'Play animation')
  icons()
}
$('#play').onclick=()=>play(!playing)
seek.oninput=()=>{elapsed=Number(seek.value);play(false)}
function caption() {
  if(mode==='jets') return 'Separate sockets feed two swept ports. Only the 4 in barrel connects the stages.'
  if(mode==='service') return 'Isolate power · slide packs back 180 mm · release the union before lifting the lid.'
  if(elapsed<3) return '01   /   Twin jets enter separate ports, both aimed downstream.'
  if(elapsed<6) return '02   /   Induced draft draws air up the wand. Suction is unverified.'
  if(elapsed<10) return '03   /   Leaves bypass both fans and pass through the flail chamber.'
  if(elapsed<13) return '04   /   Tangential entry sends solids down the cyclone into the white bin.'
  return '05   /   Air rises through the finder, crosses the panel and exits above.'
}
showMode()
home()
renderer.setAnimationLoop(now=>{
  if(playing) elapsed=(elapsed+(now-last)/1000)%16
  last=now
  if(!playing && !dirty) return
  dirty=false
  for(const m of meshes) if(m.userData.spin) m.rotation.y=elapsed*10
  seek.value=elapsed
  $('#time').textContent=`${elapsed.toFixed(1).padStart(4,'0')} / 16 s`
  const text=caption()
  if($('#caption').textContent!==text) $('#caption').textContent=text
  animateFlow(elapsed,mode,layers.get('Motion paths'),exploded)
  renderer.render(scene,camera)
})
