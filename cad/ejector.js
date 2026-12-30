import { M, add, box, tube, cyl, alongX, alongY, profile, radial, union, graphite, black, red, plywood, steel } from './solid.js'
import { Y, railZ as Z, jets, jetAngle, jetPoint, printColor, fit, socketR, barrel, hose,
  arcCenter, arcPoint, turnR, injection, turnStart, mountShift, barrelStations } from './layout.js'

const jetR = 2.79 * 25.4 / 2
const bodyR = 5.87 * 25.4 / 2
const axis = solid => alongX(solid).translate([0, Y, Z])
const mount = (x, solid) => solid.rotate([0, 0, jetAngle]).translate([x, Y, Z])
const nose = -185
const inlet = -522.82

function blower(x, index) {
  const place = (id, label, color, s, opts = {}) => add(`${id}-${index}`, `${label} · ${index}`,
    'blowers', color, mount(x, s.translate([mountShift,0,0])), { stage:index, ...opts })
  const spin = shape => alongX(profile(shape))
  // Round duct, sculpted taper, no stock extension tube. The last 30 mm
  // of the native outlet sits inside the gauge-sized socket.
  place('casing', 'Milwaukee 2724 housing', red, spin([
    [69,-490],[bodyR,-490],[bodyR,-351],[72,-320],[65,-282],[60,-245],
    [socketR,-215],[socketR,nose],[socketR-5,nose],[socketR-5,-215],[55,-245],
    [60,-282],[67,-320],[69,-351],
  ]))
  place('guard', 'Intake grille', black, union(spin([
    [64,inlet],[70,inlet],[74,-514],[74,-490],[68,-490],[64,-502],
  ]), alongX(union(radial(8,box(34,0,-517,62,3,5)),cyl(-522,-513,14),
    tube(-520,-515,43,46)))))
  place('motor', 'Impeller & hub', graphite, alongX(union(cyl(-490,-420,20),
    radial(9,box(42,0,0,49,5,26).rotate([23,0,0]).translate([0,0,-467])))))
  place('ribs', 'Housing grip ribs', '#ae1928', alongX(union(...[-474,-458,-442,-426]
    .map(t => tube(t,t+5,bodyR,bodyR+1.4)))))

  const pad = (t, z, w, d, h) => box(t,0,z,w,d,h)
  const handle = union(
    M.hull([pad(-360,72,40,42,8), pad(-365,152,32,36,27)]),
    M.hull([pad(-357,154,30,36,28), pad(-234,147,26,36,28)]),
    M.hull([pad(-221,66,40,50,18), pad(-228,140,31,36,26)]))
  place('handle', 'Insulated handle', black, handle.subtract(alongX(cyl(-460,-180,bodyR))))
  place('trigger', 'Spring-return trigger', red, pad(-301,125,39,27,24).subtract(handle))
  const battery = pad(-452,120.894,138.684,83.82,81.788)
  place('battery', 'M18 XC8.0 battery', black, battery)
  place('shoe', 'Battery slide rails', graphite, pad(-426,78,95,45,4).subtract(handle))
  place('release', 'Battery release tabs', red, union(...[-1,1]
    .map(s => box(-423, s*44, 115, 55,4.18,24))))
  place('boot', 'Tool handle mount', red, M.hull([pad(-234,55,74,54,6),
    pad(-232,89,50,48,9)]).subtract(handle).subtract(alongX(cyl(-340,-170,bodyR))))

  const end = -135
  const collar = spin([[socketR+fit,-215],[socketR+fit+5,-215],[socketR+fit+5,-180],
    [jetR+4,end],[jetR,end],[socketR-5,nose],[socketR+fit,nose]])
  place('collar', 'Socket & 2.79 in jet cone', printColor, collar, { fabricate:true, section:Y+124 })
  place('union', 'Jet joint · split seal', graphite, alongX(tube(-139,-130,jetR+4,jetR+7))
    .subtract(collar))
  place('liner', 'Socket shim / seal', graphite, alongX(tube(-215,nose,socketR,socketR+fit)))
  place('band', 'Removable collar band', steel, alongX(tube(-212,-197,socketR+fit+5,socketR+fit+8)))
  const saddle = box(-365,0,-79,52,136,42).subtract(alongX(cyl(-407,-305,bodyR)))
  place('saddle', 'Contoured blower saddle', printColor, saddle, { fabricate:true })
}

export function ejector() {
  const duct = (id, name, solid) => add(id, name, 'barrel', printColor, solid, { fabricate:true, section:Y })
  const pods = r => jets.map(x => {
    const circle = Array.from({length:80},(_,i) => [turnR + r*Math.cos(i*Math.PI/40),r*Math.sin(i*Math.PI/40)])
    const turn = M.revolve(circle,80,injection-jetAngle)
      .rotate([0,0,jetAngle-90]).translate(arcCenter(x))
    return union(mount(x,alongX(cyl(turnStart-5,turnStart,r))),turn,
      alongX(cyl(0,120,r)).rotate([0,0,injection]).translate(arcPoint(x,injection)))
  })
  const [start,seam,end] = barrelStations
  const outside = union(axis(cyl(start,end,barrel+4)), ...pods(jetR+4))
  // Subtract the continuous bore and BOTH branches from the entire shell.
  // Continue the cutter beyond both ends so the angled tube tip can never
  // leave a loose ring downstream of the barrel.
  const voids = union(axis(cyl(-710,-180,barrel)), ...pods(jetR))
  const [second, first] = outside.subtract(voids).splitByPlane([1,0,0], seam)
  duct('barrel-upstream', '4 in barrel · first port', first)
  duct('barrel-downstream', '4 in barrel · second port', second)
  duct('barb', 'Hose barb & expander', axis(profile([
    [hose,start-111],[hose+3,start-111],[hose+3,start-71],[hose+7,start-71],[barrel+4,start],
    [barrel,start],[hose,start-71],
  ])))
  for (const x of barrelStations) {
    add(`joint${x}`,'Barrel joint · elastomer sleeve','barrel',black,
      axis(tube(x-10,x+10,barrel+4,barrel+7)),{section:Y})
    add(`clamp${x}`,'Stainless joint clamp','barrel',steel,
      axis(tube(x-6,x+6,barrel+7,barrel+9)),{section:Y})
  }
  jets.forEach((x,i) => blower(x,i+1))
  const [tx,ty] = jetPoint(jets[0],mountShift-301)
  const span = jets[1]-jets[0]
  add('paddle','¾ in plywood · momentary paddle','blowers',plywood,
    box(tx+span/2,ty,Z+113-19.05/2,span+58,21,19.05))
  add('hinge','Return hinge · no lock-on','blowers',steel,
    alongY(cyl(ty-16,ty+16,6)).translate([tx-35,0,Z+103]))
}
