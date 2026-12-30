// Assembly coordinates in mm: +Z up, wagon deck at Z = 0, flow toward +X.
export const barrel = 4 * 25.4 / 2
export const hose = 2.5 * 25.4 / 2
export const Y = -120
export const Z = 1250
export const cycloneX = 432
export const railZ = 390
export const millX = -175
export const jets = [-535, -371]
export const deck = [49 * 25.4, 24.5 * 25.4]
export const drumH = 27.77 * 25.4
export const drumR = 21.92 * 25.4 / 2
export const printColor = '#ddbd90'
export const socketR = 4.5 * 25.4 / 2
export const fit = 0.35 // radial clearance, tune to a measured housing and test print
export const jetAngle = -76
const c = Math.cos(jetAngle*Math.PI/180), s = Math.sin(jetAngle*Math.PI/180)
export const jetPoint = (x, t, across = 0, dz = 0) => [
  x + t*c - across*s, Y + t*s + across*c, railZ + dz,
]
export const turnR = 53
export const injection = -35
export const arcCenter = x => jetPoint(x,-85,turnR)
export const arcPoint = (x, angle) => {
  const [cx,cy] = arcCenter(x)
  return [cx+turnR*Math.sin(angle*Math.PI/180),cy-turnR*Math.cos(angle*Math.PI/180),railZ]
}
export const hosePoints = [
  [-1240,-510,850], [-1240,-510,910], [-1240,-510,965], [-1160,-450,1070],
  [-1030,-330,1010], [-980,-250,685], [-915,-155,450], [-830,Y,railZ], [-765,Y,railZ], [-715,Y,railZ],
]
