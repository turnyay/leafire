import init from 'manifold-3d'

const cad = await init()
cad.setup()
export const M = cad.Manifold
export const Mesh = cad.Mesh
export const parts = []
export const add = (id, name, group, color, solid, options = {}) => {
  parts.push({ id, name, group, color, solid, ...options })
  return solid
}

export const union = (...shapes) => M.union(shapes)
export const box = (x, y, z, w, d, h) => M.cube([w, d, h], true).translate([x, y, z])
export const cyl = (a, b, r, top = r, n = 80) => M.cylinder(b - a, r, top, n).translate([0, 0, a])
export const tube = (a, b, inner, outer) => cyl(a, b, outer).subtract(cyl(a - 1, b + 1, inner))
export const profile = points => M.revolve(points, 80)
export const alongX = solid => solid.rotate([0, 90, 0])
export const alongY = solid => solid.rotate([-90, 0, 0])
export const radial = (count, solid) => union(...Array.from({ length: count },
  (_, i) => solid.rotate([0, 0, i * 360 / count])))
export const graphite = '#343d43'
export const steel = '#acbcc1'
export const plywood = '#dda96b'
export const red = '#df2939'
export const black = '#20262c'
