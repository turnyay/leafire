import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { STLLoader } from 'three/addons/loaders/STLLoader.js'
import { createIcons, Leaf, Download, Layers, List, Scan, X, Pause, Play } from 'lucide'

const $ = selector => document.querySelector(selector)
const icons = () => createIcons({ icons:{ Leaf, Download, Layers, List, Scan, X, Pause, Play } })
icons()
const canvas = $('canvas')
const renderer = new T.WebGLRenderer({ canvas, alpha:true, antialias:true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6))
renderer.localClippingEnabled = true
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(34, 1, 3, 25000)
camera.up.set(0,0,1)
const controls = new OrbitControls(camera,canvas)
controls.minDistance = 90
controls.maxDistance = 9500
const grid = new T.GridHelper(30480,100,0x778899,0x778899)
grid.rotation.x = Math.PI/2
grid.position.z = -445
grid.material.opacity = 0.18
grid.material.transparent = true
scene.add(grid)
const light = new T.DirectionalLight(0xfffff5,2.1)
light.position.set(-2,-4,7)
const rim = new T.DirectionalLight(0xc6e5ff,1.6)
rim.position.set(4,5,3)
scene.add(new T.HemisphereLight(0xffffff,0xc8d4da,1.65),light,rim)
const meshes = []
const loader = new STLLoader()
const manifest = await (await fetch('/model/parts.json')).json()
await Promise.all(manifest.filter(p => p.group !== 'gauge').map(async part => {
  const geometry = loader.parse(await (await fetch(`/model/${part.file}`)).arrayBuffer())
  const material = new T.MeshStandardMaterial({color:part.color,side:T.DoubleSide,roughness:0.65})
  const mesh = new T.Mesh(geometry,material)
  mesh.userData = part
  scene.add(mesh)
  meshes.push(mesh)
}))
$('#loading').hidden = true
function home() {
  camera.aspect = canvas.clientWidth / canvas.clientHeight
  renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
  controls.target.set(-100,0,580)
  camera.position.copy(controls.target).addScaledVector(new T.Vector3(0.4,-1,0.45).normalize(),
    Math.max(4550,4500/camera.aspect))
  camera.updateProjectionMatrix()
  controls.update()
}
window.addEventListener('resize', home)
$('#home').onclick = home
home()
renderer.setAnimationLoop(() => renderer.render(scene,camera))
