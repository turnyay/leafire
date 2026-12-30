// Assembly coordinates in mm: +Z up, wagon deck at Z = 0, flow toward +X.
export const barrel = 4 * 25.4 / 2
export const hose = 2.5 * 25.4 / 2
export const Y = -120
export const Z = 1250
export const cycloneX = 432
export const millX = 37
export const jets = [-360, -143]
export const deck = [49 * 25.4, 24.5 * 25.4]
export const drumH = 27.77 * 25.4
export const drumR = 21.92 * 25.4 / 2
export const printColor = '#ddbd90'
export const socketR = 4.5 * 25.4 / 2
export const fit = 0.35 // radial clearance, tune to a measured housing and test print
export const jetAngle = -45
export const jetPoint = (x, t, across = 0, dz = 0) => [
  x + (t + across) * Math.SQRT1_2, Y + (across - t) * Math.SQRT1_2, Z + dz,
]
export const hosePoints = [
  [-1040, -450, 795], [-1040, -450, 895], [-1020, -420, 1080],
  [-960, -330, 1200], [-855, -195, 1250], [-755, Y, Z],
  [-665, Y, Z], [-585, Y, Z],
]
