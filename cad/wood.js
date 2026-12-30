// V2 timber takeoff. No CAD runtime required: each sheet is a standalone SVG.
import { cycloneX, deck, drumH, jetAngle, jetPoint, jets, lidBore, mountShift, panelClear, shellR } from './layout.js'

const [tx, ty] = jetPoint(jets[0], mountShift - 301)
const pitch = jets[1] - jets[0]
const saddles = jets.map(x => jetPoint(x, mountShift - 365))
const rim = 530, wall = (rim - panelClear) / 2
const num = n => +n.toFixed(2)
const xy = ([x, y]) => `${num(x)}, ${num(y)}`
const group = (items, draw) => items.map(draw).join('')
const ink = '#173243', teal = '#086b61', ochre = '#9a4a0b', paper = '#fff'
const timber = '#f9e7c7', ghost = '#587886', mint = '#d7eee8'
const escape = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const text = (x,y,s,size=18,color=ink,anchor='start',weight=400) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}">${escape(s)}</text>`
const label = (x,y,s,color=teal) => text(x,y,s,17,color,'middle',700)
const line = (x,y,a,b,color=ghost,dash='') =>
  `<line x1="${x}" y1="${y}" x2="${a}" y2="${b}" stroke="${color}" stroke-width="1.5" stroke-dasharray="${dash || 'none'}"/>`
const rect = (x,y,w,h,fill=timber,color=ink,dash='') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${color}" stroke-width="2" stroke-dasharray="${dash || 'none'}"/>`
const circle = (x,y,r,fill='none',color=ink,dash='') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${color}" stroke-width="2" stroke-dasharray="${dash || 'none'}"/>`
const path = (points,fill=timber,color=ink) =>
  `<polygon points="${points.map(p => p.join(',')).join(' ')}" fill="${fill}" stroke="${color}" stroke-width="2"/>`
const center = (x,y,r=10) => line(x-r,y,x+r,y,teal,'9 3 2 3') + line(x,y-r,x,y+r,teal,'9 3 2 3')

// Dimension endpoints are the feature coordinates; the last coordinate sets
// the dimension rail. Extension lines stop just beyond the oblique ticks.
function dim(x,a,b,y,value) {
  const d = Math.sign(y-b)
  return line(x,y,a,y,teal) + group([x,a], u =>
    line(u,b+3*d,u,y+8*d) + line(u-5,y+6,u+5,y-6,teal)) +
    label((x+a)/2,y-8,value)
}
const vertical = (y,b,x,a,value) =>
  `<g transform="rotate(-90)">${dim(-b,-y,x,a,value)}</g>`

// Plot an elevation or plan. Geometry uses a lower-left datum, +X right.
function view(x0, y0, scale) {
  const x = u => x0+u*scale, y = v => y0-v*scale
  return {
    x,y,
    box: (u,v,w,h,...style) => rect(x(u),y(v+h),w*scale,h*scale,...style),
    point: (u,v) => [x(u),y(v)],
    h: (u,a,v,offset,s=a-u) => dim(x(u),x(a),y(v),y(v)+offset,s),
    v: (v,b,u,offset,s=b-v) => vertical(y(b),y(v),x(u),x(u)+offset,s),
  }
}

function sheet({key,ids,name,qty,spec,detail,caption,notes,drawing}) {
  const refs = ids.map(n => String(n).padStart(3,'0')).join(' / ')
  let y = 191
  const instructions = group(notes, ([heading,...lines]) => {
    const title = text(844,y,heading,16,teal,'start',700)
    y += 29
    const content = group(lines, s => {
      const row = text(844,y,s,17)
      y += 24
      return row
    })
    y += 22
    return title + content
  })
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 1260 891" font-family="Arial, Helvetica, sans-serif" role="img">
    <title>Leafire V2 · ${escape(name)} · ${refs}</title>
    <desc>${escape(spec)}. ${escape(detail)}</desc>
    ${rect(0,0,1260,891,paper,'none')}
    ${rect(30,28,1200,103,ink,'none')}
    ${text(52,57,`LEAFIRE   /   CART V3     •     WOODWORK     /     ${refs}`,16,'#9ee6d7','start',700)}
    ${text(51,105,name,34,paper,'start',700)}
    ${text(1206,66,`CUT   × ${qty}`,22,paper,'end',700)}
    ${text(1206,104,'mm    /    A3    /    DO NOT SCALE',16,paper,'end',700)}
    ${text(48,171,caption,16,ghost,'start',700)}
    ${drawing}
    ${rect(822,152,408,609,'#eff6f5','none')}
    ${instructions}
    ${line(30,783,1230,783)}
    ${text(47,817,spec,20,ink,'start',700)}
    ${text(47,852,'FIT STUDY   /   Verify stock and mates before cutting. Proposed joints are unmodeled; qualify supports, fasteners and loads.',17,ochre)}
  </svg>`
  return { key, ids, name, qty, spec, detail, svg }
}

const postX = [-449,-79], postY = [-168,155]
function deckPlan() {
  const [w,h] = deck
  const p = view(95,632,0.55)
  const u = x => x+w-744, v = y => y+h/2
  const cx = p.x(u(cycloneX)), cy = p.y(v(0))
  return p.box(0,0,w,h) + p.h(0,w,h,-48) + p.v(0,h,0,-40) +
    group(postX, x => group(postY, y =>
      p.box(u(x)-19,v(y)-44.5,38,89,mint,teal) + center(...p.point(u(x),v(y)),17))) +
    p.h(u(-449),u(-79),v(-168)-45,52) +
    p.v(v(-168),v(155),u(-79)+20,52) +
    circle(cx,cy,220*0.55,'none',ghost,'7 5') + center(cx,cy,21) +
    label(cx,cy-36,'Ø440 BASE',ink) + label(cx,cy+48,`X ${cycloneX}   Y 0`,ink) +
    label(225,721,'4 POST CENTERS') + label(602,721,'DASHED  /  CAN FOOTPRINT',ghost)
}

function shelfPlan() {
  const p = view(98,659,0.86)
  const ref = (x,y,w,h) => p.box(x+775-w/2,y+231-h/2,w,h,'none',ghost,'6 4')
  return p.box(0,0,790,490) + p.h(0,790,490,-33) + p.v(0,490,0,-39) +
    group(postX, x => ref(x,0,89,455)) +
    group(postY, y => ref(-710,y,38,65)) +
    group(saddles, ([x,y]) => {
      const [a,b] = p.point(x+775,y+231)
      return `<g transform="rotate(${-jetAngle} ${a} ${b})">${p.box(x+775-26,y+231-68,52,136,mint,teal)}</g>` +
        center(a,b)
    }) +
    group([-547,-372], x => p.box(x+775-18,41,36,140,mint,teal)) +
    p.box(1,ty+220,12,22,mint,teal) +
    group([510,655], u => p.box(u,57,35,108,mint,teal)) +
    p.box(546,48,108,130,paper,ochre) + center(...p.point(600,113),20) +
    line(p.x(651.5),p.y(48),p.x(651.5),p.y(178),ghost,'6 4') +
    p.h(0,546,0,54) + line(p.x(546),p.y(48),p.x(546),p.y(0)) +
    p.h(546,654,48,54+48*0.86) +
    p.v(0,48,654,65) + p.v(48,178,654,65) +
    label(p.x(600),p.y(203),'THRU',ochre) +
    label(p.x(501),p.y(317),'TEAL  /  ABOVE') +
    label(p.x(501),p.y(267),'DASH  /  BELOW',ghost)
}

function braceSide() {
  // Convex hull of the two 38 × 38 end squares, not a mitered 2 × 4.
  const p = view(185,679,1.74)
  const points = [[0,206],[223,0],[261,0],[261,38],[38,244],[0,244]]
  return path(points.map(([x,z]) => p.point(x,z))) +
    p.h(0,261,0,76) + p.v(0,244,261,83) +
    line(p.x(0),p.y(206),p.x(0),p.y(0),ghost,'6 4') +
    line(p.x(38),p.y(244),p.x(261),p.y(244),ghost,'6 4') +
    p.h(0,38,244,-38) + p.v(206,244,0,-42) +
    p.h(223,261,0,37) + p.v(0,38,261,41) +
    line(p.x(223),p.y(0),p.x(223),p.y(38),ghost,'6 4') +
    line(p.x(0),p.y(206),p.x(38),p.y(206),ghost,'6 4') +
    `<g transform="translate(${p.x(130.5)} ${p.y(122)}) rotate(42.73)">
      ${line(-224,0,224,0,teal,'10 4')}${label(0,-9,'GRAIN   /   42.73°')}
    </g>` +
    label(272,565,'65 THICK  /  Y',ink) +
    label(501,311,'TOP BEARS ON SHELF',ink) +
    label(501,340,'RIGHT BUTTS TO POST',ink)
}

function trestle(post) {
  const length = post ? 226 : 455
  const p = view(104,post ? 432 : 406,post ? 2.03 : 1.36)
  const e = view(620,447,1.81)
  const a = view(139,695,1.29)
  // Common cross section, broad face presented in each cut view.
  return p.box(0,0,length,89) + p.h(0,length,89,-38) + p.v(0,89,0,-43) +
    label(p.x(length/2),p.y(44.5)+6,post ? 'GRAIN   /   Z' : 'GRAIN   /   Y',ink) +
    (post ? e.box(0,0,38,89) + e.h(0,38,89,-38) + e.v(0,89,38,51)
      : p.box(0,-93,length,38) + p.v(-93,-55,0,-43) + label(414,513,'EDGE   /   Z THICKNESS',ink)) +
    text(73,573,'PLAN AT JOINT   /   +Y TO RIGHT   /   TAN = THIS CUT',16,ghost,'start',700) +
    a.box(0,0,455,89,post ? 'none' : timber,ink) +
    group(postY, y => a.box(y+227.5-44.5,25.5,89,38,post ? timber : mint,teal) +
      center(...a.point(y+227.5,44.5))) +
    a.h(59.5,382.5,25.5,75,'323  C/C')
}

function paddlePlan() {
  const w = pitch+58
  const p = view(152,399,2.43)
  const e = view(152,617,2.43)
  return p.box(0,0,w,21) + p.h(0,w,21,-81) + p.v(0,21,w,43) +
    group([29,w-29], u => center(...p.point(u,10.5),36)) +
    p.h(0,29,0,60) + p.h(29,w-29,0,60) + p.h(w-29,w,0,60) +
    p.box(-12,-5.5,12,32,'none',ghost,'6 4') +
    text(97,528,'SIDE   /   HINGE SHOWN FOR LOCATION ONLY',16,ghost,'start',700) +
    e.box(0,0,w,19.05) + label(450,653,'19.05 THICK') +
    circle(e.x(-6),e.y(9.05),6*2.43,'none',ghost) + center(...e.point(-6,9.05),24) +
    label(449,602,'TOP   Z 503   /   NO PRELOAD',ink) +
    label(436,690,'CROSSES  /  TRIGGER CONTACTS, NOT DRILLS',ochre)
}

function boltCircle(x,y,scale,r,diameter,start,color) {
  return circle(x,y,r*scale,'none',ghost,'9 5') +
    group(Array.from({length:8},(_,i) => (start+i*45)*Math.PI/180), a =>
      circle(x+r*scale*Math.cos(a),y-r*scale*Math.sin(a),diameter*scale/2,paper,color))
}
function diskPlan() {
  const x = 406, y = 480
  return circle(x,y,254,timber) + circle(x,y,102,mint,teal) + circle(x,y,lidBore/2,paper) +
    center(x,y,36) + boltCircle(x,y,1,89,8.6,0,ink) +
    dim(x-254,x+254,y,198,'Ø508') +
    label(x,y-158,'8 × Ø8.6  /  45°',ink) +
    label(x,y-124,'Ø178 PCD',ghost) + label(x,y+134,`Ø${lidBore} THRU`,ink) +
    label(x,y+167,'Ø204 × 2 DEEP BELOW')
}
function roofPlan() {
  const x = 320, y = 492, s = 0.83
  const p = view(x-265*s,y+265*s,s)
  const section = view(589,429,6)
  return p.box(0,0,rim,rim) + p.h(0,rim,rim,-40) + p.v(0,rim,0,-40) +
    circle(x,y,(shellR+6.4)*s,mint,teal) + circle(x,y,(shellR+1.6)*s,timber,teal) +
    circle(x,y,78*s,'none',ochre,'5 4') + circle(x,y,65*s,paper) +
    center(x,y,35) + boltCircle(x,y,s,shellR+16,7,22.5,teal) +
    label(x,y-100,'Ø384 PCD') + label(x,y+104,'Ø130 THRU',ink) +
    label(681,250,'RADIAL SECTIONS',ghost) +
    label(681,284,'TOP STEP',ochre) +
    path([[0,0],[0,16],[13,16],[13,18],[30,18],[30,0]].map(([u,v])=>section.point(u,v))) +
    label(681,462,'13 W × 2 DEEP',ochre) +
    path([[589,530],[769,530],[769,638],[724.4,638],[724.4,623.6],[695.6,623.6],
      [695.6,638],[659,638],[659,566],[617,566],[617,638],[589,638]]) +
    label(681,680,'BLIND  /  GROOVE') +
    label(681,708,'12 DEEP  /  2.4 DEEP')
}

function plenumPlan(long) {
  const w = long ? rim : panelClear
  const p = view(104,418,1.23)
  const a = view(100,738,0.49)
  const color = full => full === long ? timber : mint
  return p.box(0,0,w,135) + p.h(0,w,135,-33) + p.v(0,135,0,-43) +
    label(p.x(w/2),p.y(67)+6,long ? 'FULL RUN   /   X' : 'BETWEEN ENDS   /   Y',ink) +
    group([0,rim-wall], d => a.box(0,d,rim,wall,color(true)) + a.box(d,wall,wall,panelClear,color(false))) +
    label(230,599,'480 CLEAR',ink) + label(230,627,'530 OUTSIDE',ink) +
    text(401,510,'PLAN   /   TAN = THIS PAIR',16,ghost,'start',700) +
    rect(443,559,281,75) + rect(443,634,75,95,mint) +
    dim(443,518,634,671,wall) + vertical(559,634,724,766,wall) +
    label(630,684,'BUTT JOINT',ink)
}

function outletPlan() {
  const p = view(151,728,0.93)
  return p.box(0,0,rim,rim) + p.box(wall,wall,panelClear,panelClear,paper) +
    p.h(0,rim,rim,-36) + p.v(0,rim,0,-44) +
    p.h(wall,rim-wall,wall,-76) + p.v(wall,rim-wall,rim-wall,-74) +
    label(379,460,'OPEN  /  CUT OUT',ochre) + label(379,493,'25 RAIL ALL ROUND',ink)
}

function panel(long) {
  const w = long ? rim : panelClear
  return sheet({
    key:long ? 'plenum-long' : 'plenum-short', ids:[41], qty:2,
    name:long ? 'Plenum · full walls' : 'Plenum · infill walls',
    spec:`Exterior plywood  /  ${w} × 135 × ${wall} mm  /  square ends`,
    detail:`Split the modeled one-piece ring into four butt-jointed walls. ${long ? 'Run full width on ±Y; wall centers Y ±252.5.' : 'Fit between full walls on ±X; wall centers X 179.5 and 684.5.'} Set on roof at Z 1315; top Z 1450. Bond, seal and check the 480 square opening.`,
    caption:'ELEVATION   /   CUT TWO ALIKE     +     ASSEMBLY PLAN',
    drawing:plenumPlan(long),
    notes:[
      ['01   /   FROM RING 041', 'Proposed four-piece box; one solid', 'in CAD. Both pairs are required.', '25 finished wall; square butt joints.', 'Hold 530 OD and 480 clear both ways.'],
      ['02   /   REGISTER TO ROOF 039', `Center X ${cycloneX}, Y 0. Bottom Z 1315.`, 'Top Z 1450. Glue on full bearing.', long ? 'Y ±252.5; cover infill end grain.' : 'X 179.5 / 684.5; between full walls.', 'Clamp square; compare diagonals.'],
      ['03   /   SEAL THE BOX', 'Allow 3 screws per corner through', 'full wall into 25 edge center; pilot.', 'Seal joints, edges and screw paths.', 'Keep gasket land flat and unbroken.', 'No exposed tips in airflow.'],
    ],
  })
}

export const wood = [
  sheet({
    key:'deck', ids:[110], name:'Wagon deck insert', qty:1,
    spec:`Exterior plywood  /  ${deck.join(' × ')} × 19.05 mm  /  ¾ in finished`,
    detail:`Top Z 0; −X/−Y corner (−500.6, −311.15). Post grid X −449, −79 × Y −168, 155. Outer can center (${cycloneX}, 0). Template the actual bed and transfer approved backed mounts after steering checks.`,
    caption:'TOP   /   +X RIGHT   •   +Y UP   /   REFERENCE FOOTPRINTS ONLY', drawing:deckPlan(),
    notes:[
      ['01   /   MACHINE DATUM','Upper face Z 0; underside −19.05.', 'X −500.6 to 744; Y ±311.15.', 'Check bed radii, ribs and latches.', 'Fit to actual bed without forcing.'],
      ['02   /   SET OUT FROM LOWER LEFT','Post centers: X offsets 51.6, 421.6;', 'Y offsets 143.15, 466.15. Use all four.', 'Can axis: 932.6 right, 311.15 up.', 'Keep strap fixings off bearing faces.'],
      ['03   /   FIELD MATCH ONLY','Clamp insert; mark rated frame points.', 'Back the joints. Check full steering,', 'dump lock, axle travel and tire sweep.', 'Do not drill a plastic bed on its own.', 'Qualify overhang, restraint and tipping.'],
    ],
  }),
  sheet({
    key:'post', ids:[129,130,132,133], name:'Trestle posts', qty:4,
    spec:'Dressed 2 × 4  /  38 × 89 section × 226 mm long  /  grain along Z',
    detail:'Stand on deck Z 0, narrow dimension along X. Centers X −449 and −79 crossed with Y −168 and 155. Square ends; seat tie underside Z 226. Keep −X face of rear pair free for knees.',
    caption:'BROAD FACE   /   END SECTION   /   POST & TIE REGISTRATION', drawing:trestle(true),
    notes:[
      ['01   /   MAKE TWO TRESTLES','Cut all four to one stop. Square ends.', 'No notch or tenon in the CAD length.', '38 along X, 89 along Y. Plumb posts.'],
      ['02   /   SET OUT ON DECK 110','Centers X −449 / −79, spacing 370.', 'Centers Y −168 / 155, spacing 323.', 'Base Z 0. Top Z 226. Align tie center', 'on post X; 25.5 overhang both sides.'],
      ['03   /   PROPOSED JOINERY','Seat on deck; back base angles into', 'approved structural mounts. Locate', 'upper angles inside the post pair.', 'At X −449 reserve the −X face for', 'the knee: contact Z 20 through 58.', 'Check for crossing drills and splitting.'],
    ],
  }),
  sheet({
    key:'tie', ids:[131,134], name:'Trestle cross ties', qty:2,
    spec:'Dressed 2 × 4  /  89 × 38 section × 455 mm long  /  grain along Y',
    detail:'Lay flat centered at X −449 and −79, Y 0; Z 226–264. Post centers 59.5 and 382.5 from −Y end. Keep tie intact at the sump opening; check service clearance.',
    caption:'BROAD FACE   /   EDGE   /   POST & TIE REGISTRATION', drawing:trestle(false),
    notes:[
      ['01   /   ORIENTATION','Lay flat, 89 along X; 38 along Z.', 'Y −227.5 to 227.5. Center X −449', 'and −79. Top bearing at Z 264.'],
      ['02   /   MARK FROM −Y END','Post centers 59.5 and 382.5 along Y.', 'End reveals 15 and 28 respectively.', 'Seat directly on posts at Z 226.', 'Fit angles inside, not on short ends.'],
      ['03   /   CHECK SHELF 135','Fasten shelf down from above; map', 'screw paths clear of other mounts.', 'Tie at X −79 runs 2.5 under the', 'opening edge. Check cup withdrawal;', 'do not rout through the tie in place.'],
    ],
  }),
  sheet({
    key:'brace', ids:[136,137], name:'Cantilever knee braces', qty:2,
    spec:'Straight-grain timber  /  65 mm through Y  /  261 × 244 mm X–Z envelope  /  six-sided profile',
    detail:'Rip along the slope, not across the grain. Local (X,Z) vertices from lower-left envelope: (0,206), (0,244), (38,244), (261,38), (261,0), (223,0). Origin X −729, Z 20. Centers Y −168 and 155. Seat 38 flats to shelf and rear posts.',
    caption:'SIDE   /   +X RIGHT   •   +Z UP   /   SAME HAND BOTH SIDES', drawing:braceSide(),
    notes:[
      ['01   /   MARK THE ACTUAL HULL','Local X,Z from lower-left envelope:', '(0,206) → (0,244) → (38,244)', '→ (261,38) → (261,0) → (223,0).', 'Close to start. Four flats of 38.'],
      ['02   /   STOCK ALONG SLOPE','Long cuts run 223, fall 206 each.', 'Length 303.59 along each diagonal.', 'Allow 357.3 × 53.7 in grain axes', 'before waste; 65 finished through Y.'],
      ['03   /   BUTT ON BOTH FLATS','Origin X −729, Z 20. Y −168 / 155.', 'Top Z 264, X −729 to −691. Post', 'face X −468, Z 20 to 58. Dry fit.', 'Check offset plates at lower joint;', 'do not rely on screws into end grain.'],
    ],
  }),
  sheet({
    key:'shelf', ids:[135], name:'Cantilever equipment shelf', qty:1,
    spec:'Exterior plywood  /  790 × 490 × 26 mm  /  cut one 108 × 130 mm through opening',
    detail:'Lower-left X −775, Y −231; underside Z 264, top 290. Sump cut starts 546 right, 48 up; center (−175, −118), 2 mm off pipe Y. Seal cut edges. Check 274.4 overhang past deck, tie overlap and cup extraction.',
    caption:'TOP   /   +X RIGHT   •   +Y UP   /   MILL OPENING FROM LOWER LEFT', drawing:shelfPlan(),
    notes:[
      ['01   /   THROUGH CUT','X −775 to 15; Y −231 to 259.', 'Z 264 to 290. Cut X −229 to −121,', 'Y −183 to −53. Square the corners.', 'Center −175, −118; pipe Y −120.', 'Check tie lip of 2.5 below +X edge.'],
      ['02   /   SEAT AT Z 290',`Saddle centers: ${xy(saddles[0])};`, `${xy(saddles[1])}. Axes ${jetAngle}° from +X.`, 'Cradles X −547 / −372, Y −120.', 'Mill feet X −247.5 / −102.5, Y −120.', `Hinge post X −768, Y ${num(ty)}.`],
      ['03   /   MATCH AFTER DRY FIT','Use inset bracket at thin hinge edge.', 'Riser axis X 80, Y −120 off shelf.', 'Check ties, knees, straps and access', 'before marking any fixing holes.'],
    ],
  }),
  sheet({
    key:'paddle', ids:[85], name:'Momentary trigger paddle', qty:1,
    spec:`Exterior plywood  /  ${pitch+58} × 21 × 19.05 mm  /  cut from deck offcut`,
    detail:`Centerline Y ${num(ty)}; X ${num(tx-29)} to ${num(tx+pitch+29)}. Top Z 503. Trigger contacts at 29 and ${pitch+29} from −X. Match actual hinge with batteries removed. Reject any binding, preload or lock-on.`,
    caption:'TOP   /   +X RIGHT   •   +Y UP   /   CONTACT PITCH', drawing:paddlePlan(),
    notes:[
      ['01   /   FINISH THE STRIP','Use sound, flat deck offcut. Cut full', 'thickness, ease splinters only.', 'Keep both contact faces coplanar.'],
      ['02   /   WORLD REGISTRATION',`Y center ${num(ty)}; Z 483.95 to 503.`, `Left X ${num(tx-29)}; right ${num(tx+pitch+29)}.`, 'Hinge axis parallel Y, 6 left of end:', `X ${num(tx-35)}, Z 493. Match actual leaf.`, 'No modeled screw holes. Stop short', 'of far face; avoid splitting thin strip.'],
      ['03   /   BATTERIES REMOVED','Check each trigger releases freely', 'and both return independently. No', 'latch, preload or bypass. Qualify', 'travel and return before use.'],
    ],
  }),
  sheet({
    key:'disk', ids:[4], name:'Lid load spreader', qty:1,
    spec:`Exterior plywood  /  Ø508 × 18 mm  /  Ø${lidBore} through  /  Ø204 × 2 lower recess  /  8 × Ø8.6 on Ø178 PCD`,
    detail:`Center (${cycloneX}, 0); bottom Z ${num(drumH+12)}. Index from +X at 45° intervals. Rebate the underside for the lower seal only. Fit one V3 gasket each side of the disk. Check bearing, seal compression and independent head support.`,
    caption:'UNDERSIDE   /   GREEN = LOWER SEAL POCKET   /   Ø112 TEMPLATE OBSOLETE', drawing:diskPlan(),
    notes:[
      ['01   /   WORK FROM ONE CENTER','Square blank ≥508 each way. Mark', 'center 254 from finished tangents.', 'Scribe OD and bore before cutting.', 'Finish smooth; seal all exposed plies.'],
      ['02   /   INDEX FROM +X','Radius 89; start 0°, step 45° × 8.', 'Use foot as check jig; back the cut.', 'Ø148 flange passes through Ø150.', 'Cut 2 × plate-seal-v3.svg.'],
      ['03   /   STACK FROM BELOW',`Axis X ${cycloneX}, Y 0. Disk Z ${num(drumH+12)}–${num(drumH+30)}.`, 'Lid 12 + seal 2 + wood 16 at rebate', '+ seal 2 + foot 10. Check grip and', 'washer bearing. Thin lid cannot carry', 'the head; support it independently.'],
    ],
  }),
  sheet({
    key:'roof', ids:[39], name:'Cyclone roof & plenum floor', qty:1,
    spec:'Exterior plywood  /  530 × 530 × 18 mm  /  Ø130 through  /  two-sided machining',
    detail:`Axis (${cycloneX}, 0) at 265,265. Z 1297–1315. Top Ø156 × 2 deep. Bottom annulus Ø355.2–364.8 × 2.4 deep and 8 blind Ø7 × 12 on Ø384 PCD starting 22.5°. Confirm insert pilot on scrap; no breakthrough.`,
    caption:'BOTTOM FEATURES IN TEAL   /   TOP STEP DASHED   /   COMMON CENTER', drawing:roofPlan(),
    notes:[
      ['01   /   TOP FACE   Z 1315','Axis 265 from both edges; X 432, Y 0.', 'Bore Ø130 thru; step Ø156 × 2 deep', 'from top for seal 038. Gauge Ø130', 'finder before bonding the plenum.'],
      ['02   /   UNDERSIDE   Z 1297','Route concentric key groove 2.4 deep.', 'ID Ø355.2, OD Ø364.8; 4.8 wide.', 'Insert centers R192, first 22.5° from', '+X, then 45° pitch around axis.'],
      ['03   /   BLIND ONLY   × 8','CAD seats Ø7 × 12; 6 skin remains.', 'Check actual pilot and thread depth.', 'Stop at 12 including tool tip; use flat', 'bottom. Test pullout and sealing.', 'No open path into clean air.'],
    ],
  }),
  panel(true), panel(false),
  sheet({
    key:'outlet', ids:[45], name:'Open outlet retaining ring', qty:1,
    spec:'Proposed exterior plywood  /  530 × 530 × 15.2 mm  /  480 × 480 mm centered cutout',
    detail:`Material assumed for reference outlet. Cut one continuous frame with 25 rails. Center (${cycloneX}, 0), Z 1504.8–1520. Clamp over 508 filter perimeter only. Keep media and clean-air path clear.`,
    caption:'TOP   /   ONE-PIECE RING   /   MATERIAL ASSUMED', drawing:outletPlan(),
    notes:[
      ['01   /   RETAIN THE BORDER','Start 25 in from every edge. Support', 'the drop, cut inside the line and', 'square corners. Seal exposed plies.', 'Keep the ring flat; no crossbars.'],
      ['02   /   CLEAN-AIR STACK','Center X 432, Y 0. Wall top Z 1450.', 'Gasket 4 compressed; frame 50.8.', 'Ring underside 1504.8, top 1520.', 'The 508 frame leaves 11 setback', 'and 14 nominal bearing per edge.'],
      ['03   /   RESTRAINT','Use removable external clamps onto', 'rim only. No holes through media.', 'Verify filter size, uniform compression,', 'ring stiffness and bypass leakage.'],
    ],
  }),
]

// Reference IDs locate the joints, not extra solids. Count a kit once, with
// its contents spelled out; the roof inserts and lid stack are separate orders.
const yard = 'Plywood & lumber supplier'
const shop = 'Structural fabricator'
const fixings = 'Fastener supplier'
const rigging = 'Restraint supplier'
const posts = [129,130,132,133], ties = [131,134], knees = [136,137]
const stock = (key,ids,name,unit,spec,detail) =>
  ({key:`stock-${key}`,ids,name,qty:1,unit,spec,detail,source:yard})
const fitting = (key,ids,name,qty,unit,spec,detail,source=fixings) =>
  ({key,ids,name,qty,unit,spec,detail:`Unmodeled estimate. ${detail}`,source})

export const woodHardware = [
  stock('deck',[110,85],'Deck & paddle plywood','sheet','2440 × 1220 mm · 19.05 finished thickness',
    'Allow one exterior sheet. Run deck length with long face grain; reserve a sound 245 × 21 offcut for paddle. Verify actual thickness; nominal ¾ in may be undersize.'),
  stock('frame',[...posts,...ties],'Trestle lumber','length','Dressed 38 × 89 mm · 2440 mm long',
    'One straight graded 2 × 4: 4 × 226 + 2 × 455 = 1814 mm net. Allow for kerf, square ends and defects. Confirm grade and loads before selection.'),
  stock('brace',knees,'Knee brace timber','length','Mill to 65 × 60 mm · 900 mm long',
    'Clear straight grain; allow two 400 mm blanks. Each six-sided profile fits 357.3 × 53.7 along/across grain, through width 65. Do not cut across the grain from a wide flat board.'),
  stock('shelf',[135],'Equipment shelf plywood','blank','1220 × 610 mm · 26 finished thickness',
    'Allow exterior structural panel stock milled to size or a qualified layup. Maintain 26 finished; changing it moves every equipment datum. Check deflection and cantilever loads.'),
  stock('head',[4,39],'Roof & spreader plywood','blank','1220 × 610 mm · 18 finished thickness',
    'Allow 530 square and 508 square in line from flat void-free exterior stock. Reserve scrap to test insert pilot, thread grip and blind depth.'),
  stock('plenum',[41],'Plenum wall plywood','blank','1220 × 610 mm · 25 finished thickness',
    'Rip two 135-wide strips from exterior stock; cut one 530 and one 480 per strip. Allow for saw kerf and edge dressing.'),
  stock('outlet',[45],'Outlet ring plywood','blank','610 × 610 mm · 15.2 finished thickness',
    'Assumed exterior plywood for the reference outlet. Dress oversize stock or specify finished panel. Check strength of 25 mm rails before clamping.'),

  fitting('deck-bolts',[110,111],'Deck to wagon fixings',6,'sets','M6 through-bolt + backing plate + 2 washers + locknut per set',
    'Allow three per long side, separate from post anchors. Ø6.6 clearance only at approved supports. Size grip from actual 19.05 deck, bed, structure and hardware. Verify dump lock, full steering and axle travel. No unsupported plastic fixings.'),
  fitting('base-angles',[110,...posts],'Post foot angles',4,'each','Gusseted steel · 1 per post, +X face',
    'Fit within 89 face. Provide two deck anchors and two staggered post holes above the knee bolt path per angle. Qualify for uplift and racking; add engineered bracing as required.',shop),
  fitting('base-anchors',[110,111,...posts],'Foot to bed anchors',8,'sets','M6 through-bolt + backer + 2 washers + locknut per set',
    'Two per foot angle. Ø6.6 clearance subject to frame approval. Size through angle, deck and actual rated structure; sleeve crushable layers. Rework mounts if no backing access or interference with wagon.'),
  fitting('tie-angles',[...posts,...ties],'Tie seat angles',4,'each','Steel · 1 per joint · fit inside 38 mm post width',
    'Place on inboard Y faces; keep full post-to-tie bearing. Two holes per leg, stagger away from shelf screws. Confirm lateral bracing in both axes.',shop),
  fitting('angle-screws',[...posts,...ties],'Angle connector screws',24,'each','4.5 × 30 mm provisional · match rated angles',
    '8 foot-to-post + 8 tie-angle-to-post + 8 tie-angle-to-tie. Pilot per connector and timber grade. Limit depth including tip to 30 in 38 stock; check edge distances and crossing bolts.'),
  fitting('knee-plates',[129,130,...knees],'Knee splice plates',4,'each','Formed steel cheek plates · 12 mm offset',
    'Pair per lower butt joint. Bridge centered 65 brace to 89 post, 12 step on each side. Template to seated flats; clear deck and foot angles. Engineer bearing and splitting resistance.',shop),
  fitting('knee-bolts',[129,130,...knees],'Knee through fixings',4,'sets','M6 through-bolt + 2 washers + locknut per set',
    'One through brace and one through post per plate pair, parallel Y. Allow Ø6.6 clearance; lengths to actual 65 or 89 plus plates and hardware. Check end distances, shear and wood crushing before drilling.'),
  fitting('shelf-screws',[...ties,135,...knees],'Shelf fixing screws',12,'each','5 × 55 mm flush structural wood screws',
    'Four per tie + two per knee top. Clear 26 shelf for shank, pilot receiver per grade. Limit penetration to 29 with flush heads; do not overdrive. Check 38 top flats for edge distance and splitting. Qualify knee restraint separately.'),

  fitting('saddle-clips',[69,84,135],'Blower saddle clips',4,'each','Two fitted opposed toe clips per printed saddle',
    'Capture the base without penetrating prints or casings. Use two shelf screws per clip. Clock at −76° and trial-fit to actual contour; keep battery and trigger travel clear.',shop),
  fitting('cradle-clips',[135,138,139],'Barrel cradle clips',4,'each','Two fitted opposed toe clips per cradle',
    'Capture feet at X −547 and −372, Y −120. Two shelf screws per clip. Avoid weakening printed walls; verify pull-off, support and barrel alignment at Z 390.',shop),
  fitting('support-screws',[69,84,135,138,139,140],'Equipment mounting screws',20,'each','4 × 20 mm pan-head wood screws · shelf only',
    '8 for saddle clips + 8 for cradle clips + 4 for hinge support plate. Pilot to screw root per timber supplier. Stop at 20 including tip in 26 shelf. Extend hinge plate inboard; never drill on post center only 7 from edge.'),
  fitting('mill-anchors',[93,135],'Mill saddle anchors',4,'sets','M6 bolt + 2 washers + backer + locknut per set',
    'Mill option only. Two per support half via engineered offset tabs. Ø6.6 clearance through 26 shelf only after backing and edge checks. Right foot overlaps tie; offset fixings clear of tie, 108 × 130 opening and cup. Do not drill shield.'),
  fitting('riser-bracket',[105,110,135],'Offset riser support',1,'set','Braced metal upright with 2 lined split clamps for Ø109.6 OD',
    'Deck-mounted offset bracket to straight pipe at X 80, Y −120, between Z 510 and 1080. Shelf ends at X 15; only 10.2 to pipe skin. Check can, elbow and release access. No duct penetrations or loads on printed inlet.',shop),
  fitting('riser-anchors',[105,110,111],'Riser foot anchors',4,'sets','M6 bolt + 2 washers + backing plate + locknut per set',
    'Four at bracket base. Allow Ø6.6 clearance after checking approved frame pick-ups; grip to measured deck and support stack. Independently verify bending and fatigue.'),
  fitting('blower-straps',[55,69,70,84,135],'Blower restraints',2,'each','One adjustable non-marring strap with buckle per tool',
    'Measure fitted route over casing, not trigger or handle. Check intake, release tabs, 180 mm battery extraction and spring return. Qualify working load and slip with tools isolated.',rigging),
  fitting('blower-anchors',[69,84,135],'Blower strap eyes',4,'sets','Through eye + spreader + washer + locknut per set',
    'Two per strap through 26 shelf. Select rated shank and matching clearance from supplier. Move anchors inboard from tight rear edges; check bearing, brace, tie, grip and buckle clearance.',rigging),
  fitting('can-straps',[1,110],'Outer can restraints',2,'each','Adjustable webbing assemblies with buckles',
    'Allow two independent deck-to-deck restraints with positive capture of the tapered body. Measure on actual drum, leave lid and lift route clear. Check crush, slip, dynamic load and tipping.',rigging),
  fitting('can-anchors',[1,110,111],'Can strap eyes',4,'sets','Through eye + backer + washer + locknut per set',
    'Two per restraint, through 19.05 deck to approved backing. Match clearance and grip to rated hardware. Verify narrow rim allowance, can removal and underside travel before drilling.',rigging),
  fitting('lid-clips',[1,3],'Lid-to-can clamps',4,'each','Removable matched rim clamps · separate from disk bolts',
    'Allow one per quadrant clear of handles. Match actual molded lip and seal without piercing the drum; confirm closure and release. Not a pressure rating or support for the head.',rigging),

  fitting('wall-screws',[41],'Plenum corner screws',12,'each','4 × 50 mm exterior countersunk wood screws',
    'Three per corner. Clear full wall for shank; pilot infill edge on 12.5 centerline to suit stock. Nominal 25 embedment. Clamp and bond butt joints; seal screw paths. Test for splitting and leaks.'),
  fitting('floor-screws',[39,41],'Roof to plenum screws',16,'each','4 × 40 mm exterior countersunk wood screws',
    'Four per wall from below through 18 roof into 25 wall centerline. Limit embedment to 22; pilot per stock and stagger away from corner screws. Bond and seal perimeter. Do not enter open plenum, groove or blind seats.'),
  fitting('filter-clips',[39,41,42,43,45],'Filter retaining clamps',8,'each','External removable draw clamps · 2 per side',
    'Bridge roof underside to outlet rim, nominal 223 stack. Fit to measured compression. Spread load on 25 border; avoid media, seams and inserts. Verify ring flex, bypass and pressure loads; no through holes.',rigging),
]
