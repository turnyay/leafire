import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { hosePoints, Y, Z, railZ, jets, jetPoint, arcPoint, jetAngle, injection, cycloneX as X,
  bendR, riserX, inletX, barrelStations, turnStart, mountShift } from '../cad/layout.js'

const curve = points => {
  const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
  path.arcLengthDivisions = 1400
  return path
}
const steps = (count, point) => Array.from({length:count},(_,j) => point((j+1)/count))
const intake = [[-1240,-510,-450],[-1240,-510,-300],[-1240,-510,400],...hosePoints,
  ...barrelStations.map(x=>[x,Y,railZ]),[-175,Y,railZ],[-59,Y,railZ],[riserX-bendR,Y,railZ],
  ...steps(12,t => [riserX-bendR*(1-Math.sin(t*Math.PI/2)), Y, railZ+bendR*(1-Math.cos(t*Math.PI/2))]),
  [riserX,Y,550],[riserX,Y,1040],[riserX,Y,Z-bendR],
  ...steps(12,t => [riserX+bendR*(1-Math.cos(t*Math.PI/2)),Y,Z-bendR*(1-Math.sin(t*Math.PI/2))]),
  [inletX,Y,Z],[330,Y,Z],[X,Y,Z]]
const spin = (turns,z0,z1,r0,r1) => steps(48,t => {
  const radius = T.MathUtils.lerp(r0,r1,t)
  const phi = t*Math.PI*2*turns
  return [X+radius*Math.sin(phi),-radius*Math.cos(phi),T.MathUtils.lerp(z0,z1,t)]
})
export const leafPath = curve([...intake,...spin(1.2,Z,1080,120,114),
  ...spin(1.8,1080,780,114,26).map(([x,y,z]) => {
    const a = Math.PI*0.4
    return [X+(x-X)*Math.cos(a)-y*Math.sin(a),(x-X)*Math.sin(a)+y*Math.cos(a),z]
  }),[X,-9,720],[X,0,410],[X,0,120]])
export const airPath = curve([...intake,...spin(1,Z,1040,120,85),
  [X+36,-64,1004],[X+44,-12,1006],[X,0,1060],[X,0,1140],[X,0,1320],[X,0,1520],[X,0,1670]])
export const jetPaths = jets.map(x => curve([
  jetPoint(x,mountShift-522),jetPoint(x,-180),jetPoint(x,turnStart-5),jetPoint(x,turnStart),
  ...steps(10,t => arcPoint(x,T.MathUtils.lerp(jetAngle,injection,t))),
  [x+98,Y+14,railZ],[x+126,Y+5,railZ],[x+160,Y,railZ],
]))

export function flow(scene) {
  const arrows = mergeGeometries([
    new T.CylinderGeometry(8,8,46,12).translate(0,-12,0),
    new T.ConeGeometry(19,31,12).translate(0,26,0),
  ])
  const shape = new T.Shape()
  shape.moveTo(0,-24)
  shape.bezierCurveTo(-15,-11,-22,6,0,24)
  shape.bezierCurveTo(22,6,15,-11,0,-24)
  const leaves = new T.ShapeGeometry(shape)
  const dummy = new T.Object3D(), up = new T.Vector3(0,1,0)
  function stream(path,count,speed,color,leaf=false) {
    const material = new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,depthTest:false,depthWrite:false})
    const mesh = new T.InstancedMesh(leaf ? leaves : arrows,material,count)
    mesh.frustumCulled = false
    mesh.renderOrder = leaf ? 12 : 11
    scene.add(mesh)
    return (time,active) => {
      mesh.visible = active
      if (!active) return
      for(let i=0;i<count;i++) {
        const t = (i/count+time*speed/path.getLength())%1
        dummy.position.copy(path.getPointAt(t))
        dummy.quaternion.setFromUnitVectors(up,path.getTangentAt(t))
        dummy.scale.setScalar(leaf ? 1.12 : 1)
        if(leaf) {
          dummy.rotateY(time*3+i)
          dummy.rotateZ(Math.sin(24*t)*0.6)
          dummy.position.x += Math.cos(i*7+time)*6
        }
        dummy.updateMatrix()
        mesh.setMatrixAt(i,dummy.matrix)
      }
      mesh.instanceMatrix.needsUpdate = true
    }
  }
  const draft = stream(airPath,31,690,0xffffff)
  const solids = stream(leafPath,37,760,0xffab42,true)
  const fans = jetPaths.map(path => stream(path,5,540,0x41dcff))
  return (time,mode,enabled,exploded) => {
    const normal = enabled && (mode==='cut' || mode==='full')
    fans.forEach(move=>move(time,normal || (enabled && mode==='jets' && !exploded)))
    draft(time,normal && time>=3)
    solids(time,normal && time>=6)
  }
}
