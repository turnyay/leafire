// One cart, not the line bench. IDs are the stable, numbered assembly callouts.
// A kit can supply several model IDs and a modeled fastener group can consume
// several order lines. A relatedOnly line references its installation site.
import { wood, woodHardware } from './wood.js'
import { lidBore } from './layout.js'

const range = (a,b) => Array.from({length:b-a+1},(_,i)=>a+i)
const mill = 'Mill option'
const metal = 'Metal shop'
const fasteners = 'Metric fastener supplier'
const ducts = 'Industrial hose and duct supplier'
const framing = 'Frame & restraints'
const controls = 'Trigger linkage'
const shop = 'Shop & tests'
const hardware = 'Bolts, nuts & pins'
const suction = 'Pickup & couplings'
const safety = 'Safety equipment supplier'
const part = (key,ids,name,qty,spec,detail,source,extra={}) =>
  ({ key,ids,name,qty,spec,detail,source,unit:'each',scope:'Cart',...extra })
const purchase = (group,...args) => ({ ...part(...args), page:'buy', group })
const supply = (...args) => ({ ...purchase(...args), relatedOnly:true })
const make = (...args) => ({ ...part(...args),page:'make',group:metal,scope:mill })

const orders = [
  purchase('Equipment', 'wagon',range(111,128),'Gorilla GOR1201B wagon',1,'49 × 24½ in bed · 13 in tires',
    'Complete wagon including both axles, four wheels and tow handle. Template the actual clear bed; no separate casters or DIY chassis in this list.',315979458),
  purchase('Equipment','blowers',[...range(55,60),62,64,...range(70,75),77,79],'Milwaukee M18 FUEL 2724-20',2,'Tool only · estimated 13.3 × 5.87 × 9.7 in without tube',
    'Grille, impeller, handle, trigger, slide shoe and housing come with each tool. Retain the original tubes off the cart. Gauge both outlets with packs absent.',302752040),
  purchase('Equipment','packs',[61,63,76,78],'M18 XC8.0 packs',2,'48-11-1880 · 5.46 × 3.30 × 3.22 in',
    'Includes release tabs. Check 180 mm extraction and finger access with both tools restrained.',307848596),
  supply('Equipment','charger',[61,76],'M18 rapid charger',1,'48-59-1808 · one M18 bay','Charge separately away from dust.',206211757),
  purchase('Equipment','drum',[1],'Orange 32 gal BRUTE',1,'2119308 · nominal Ø556.77 × 705.36 mm body',
    'Supplier overall dimensions differ from the simplified drum. Verify floor contact, actual lid and handle clearance. Not a pressure vessel.',315432770),
  purchase('Equipment','lid',[3],'White 32 gal lid',1,'RCP2631WHI · check snap fit before cutting',
    'Buy intact; see To Make for the spout hole. The molded lid cannot carry the head.',203920762),
  purchase('Equipment','bin',[2],'White 10 gal transfer bin',1,'RCP2610WHI / FG261000WHT · 457 × 398 × 441 mm',
    'Open top. Handles included in envelope. Trial-fit under the 50 mm spout overlap and check lift-out to the separate Line bench.',204656673),
  purchase('Equipment','panel',[43,44],'Pleated MERV 8 panel',1,'Nominal 20 × 20 × 2 in including frame',
    'Frame and media bought together. Measure actual frame against the gasket and 480 mm square clear opening. Check pressure drop; not certified dust containment.', 'HVAC supplier'),
  supply('Spares','more-packs',[61,76],'Spare battery pair',2,'48-11-1880','Optional second pair, not installed.',307848596,{scope:'Spare'}),
  supply('Spares','more-bin',[2],'Swap bin',1,'RCP2610WHI','Optional transfer spare.',204656673,{scope:'Spare'}),
  supply('Spares','more-panel',[43,44],'Spare panel',1,'Match measured frame and approved media','Keep a clean replacement on hand. Isolate before changing.', 'HVAC supplier',{scope:'Spare'}),

  purchase(suction,'conduit',[141],'Wand stock',1,'2½ in conduit · 10 ft stick, use 48 in straight',
    'Exclude bell. Verify 73.02 OD and actual bore before fitting shoe and cuff. Not pressure stock.',100355472),
  purchase(suction,'hose',[145],'Ribbed vacuum hose',1,'49-90-2004 · 2½ in nominal × 16 ft',
    'Model shows a shortened ~1.26 m sweep, not a cut length. Guide uses an 8 ft pressure example. Keep intact unless replacement cuff retention is proven; remeasure loss.',319230377),
  purchase(suction,'cuff',[143],'Wand end cuff',1,'Stepped ID 73.02 / 76 × 82 mm long',
    '42 mm over wand, 40 over hose. Verify rib pitch and retention; reuse factory cuff if it fits.',ducts),
  purchase(suction,'socket',[146],'Barb end cuff',1,'Stepped ID 76 / 69.5 × 79 mm long',
    '39 mm hose seat, 40 mm on printed barb. Measure stocked hose ends first.',ducts),
  purchase(suction,'hose-clamp',[147],'Barb clamp',1,'19 mm wide · fits Ø86 cuff','Clock screw away from hose and shelf. Check crush and pull-off.',ducts),
  purchase(suction,'grip',[144],'Wand grip',1,'Sleeve ID 73.02 × 212 mm','Non-slip grip; verify on actual tube before ordering.',ducts),
  supply(suction,'retainers',[141,142,143,145,146],'Pickup retention sets',1,'Four joints: shoe, wand/cuff and both hose ends',
    'Specify compatible non-intruding retention with cuff vendor. Allow strain relief and two replaceable shoe skids for a pickup air gap.',ducts,{unit:'kit'}),
  purchase(suction,'barrel-sleeves',[49,51,53],'Barrel sleeves',3,'Ø109.6 ID × 3 wall × 20 mm long',
    'Center at X −674, −481 and −291. Only 10 mm nominal overlap per end; require separate pull-out restraint.',ducts),
  purchase(suction,'barrel-bands',[50,52,54],'Barrel bands',3,'Stainless · 12 mm wide for Ø115.6',
    'One per sleeve. Check available lands, access and allowable compression.',ducts),
  purchase(suction,'jet-seals',[66,81],'Profiled jet split seals',2,'Nominal Ø78.87 throat OD · 9 mm axial land',
    'Order to measured cone taper and branch. Very short engagement; these seals do not mechanically retain the joint.',ducts),
  purchase(suction,'liners',[67,82],'Blower socket liners',2,'Ø114.3 × 30 mm · 0.35 mm radial allowance',
    'Measure each tool with the gauge. Specify compatible shim stock for compressed clearance, not nominal free thickness.',ducts),
  purchase(suction,'socket-bands',[68,83],'Outer socket bands',2,'15 mm wide · fits Ø125 collar',
    'One per housing socket, not the small jet seam. Rigid printed sockets are not split; validate grip independently.',ducts),
  supply(suction,'joint-retention',[49,51,53,66,81,106,108],'Positive duct restraints',7,'3 barrel + 2 jet + 2 transfer joints',
    'Engineer external captive couplers to actual lands and thrust. Do not rely on friction bands, drill through the bore or load blower noses.', 'Duct fabricator'),
  purchase(suction,'transfer-seals',[106,108],'Split transfer sleeves',2,'Ø109.6 ID × 3 wall × 32 mm long',
    '16 mm seat per end at X −59 and 227. Top joint releases for service.',ducts),
  purchase(suction,'transfer-bands',[107,109],'Removable transfer bands',2,'24 mm wide · fits Ø115.6',
    'One at each end of riser. Check screw access against lid and R120 turns.',ducts),
  purchase(suction,'riser-stock',[105],'Full-bore transfer stock',1,'Two R120 90° bends + matching straight stock · 101.6 ID / 109.6 OD',
    'One custom run. Have a duct shop quote the developed assembly; these are not standard 4 in PVC socket dimensions.',ducts,{unit:'set'}),

  purchase(hardware,'base-bolts',[6],'M8 × 60 bolts',8,'M8 × 1.25 · hex head','Through foot, gasket, disk and lid on Ø178 pitch circle. Verify 42 mm stack, edge distances and clearance.',fasteners),
  purchase(hardware,'base-nuts',[6],'M8 nuts',8,'M8 × 1.25 · match bolts','One per lid bolt. Specify compatible anti-loosening method.',fasteners),
  purchase(hardware,'base-washers',[6],'M8 bonded sealing washers',8,'Ø24 OD × 2 mm installed · seal to M8 shank',
    'One under each lid nut. Verify a flat seat and continuous seal at every penetration. Nominal 2 mm to the bore and 1 mm inside the foot perimeter; recheck dimensions before drilling.',fasteners),
  ...['bolts','nuts'].map(kind=>purchase(hardware,`course-${kind}`,[10,12,14,20,22,28,30],
    kind==='bolts'?'M5 × 25 through-bolts':'M5 through-nuts',68,
    `M5 × 0.8 · ${kind==='bolts'?'25 mm under head':'5 mm nominal height'}`,
    '32 on four horizontal joints (8 each) + 36 on twelve radial seams (3 each). No washers in the model. Verify thread projection, bearing area and vibration retention before selecting hardware.',fasteners)),
  purchase(hardware,'pins',[14,22,30],'Locating dowels',24,'Ø5 × 14 mm removable pins','Two per radial seam. Test fit in Ø5.4 holes and check removal access.',fasteners),
  purchase(hardware,'roof-bolts',[36],'M5 × 20 roof screws',8,'M5 × 0.8 · 20 mm under head',
    'Through 8 mm flange + 2 mm seal into blind inserts. Verify nominal 10 mm engagement without bottoming.',fasteners),
  purchase(hardware,'roof-inserts',[40],'Blind M5 threaded inserts',8,'M5 × 0.8 · Ø7 × 12 mm reference',
    'Select insert for plywood. Follow supplier pilot diameter and pull-out data. No through holes into the plenum.',fasteners),

  purchase(controls,'hinge',[86],'Momentary paddle hinge',1,'Ø12 × 32 mm pin envelope · leaf geometry TBD',
    'Choose spring-return hardware after measuring the bracket. A generic 3 in hinge is not a verified fit. No latch or lock-on.', 'Hardware supplier'),
  supply(controls,'hinge-steel',[140],'Hinge support blanks',1,'Steel · 12 × 22 × 204 upright and 10 × 22 × 66.47 arm allowance',
    'See To Make. Include mounting plate stock per verified edge and hinge placement.',metal,{unit:'set'}),
  supply(controls,'hinge-screws',[85,86,140],'Hinge leaf fasteners',1,'Estimate 2 × #6 × ½ in wood screws + 2 × M4 × 16 tapped-side screws',
    'Match actual leaves and bracket threads. Verify edge distance, screw length and return stroke before drilling.',fasteners,{unit:'set'}),
  ...[['springs','Return springs','Independent positive return'],['stops','Travel stops','Adjustable mechanical limit'],['pads','Soft trigger pads','Non-marring adjustable contact']].map(([key,name,spec])=>
    supply(controls,key,[60,75,85,86],name,2,spec,'One per tool with compatible mounting hardware. No modeled spare pad thickness: reset hinge height. Prove full release with both packs removed.', 'Linkage supplier')),
  supply(framing,'guides',[1,2],'Insert locators',3,'Low removable non-marking blocks','Fit to the actual taper. Keep both handles and straight lift free.', 'Hardware supplier'),
  supply(framing,'head-frame',[1,3,39,110],'Independent separator support',1,'Removable rated head cradle, bracing, stand and lift points',
    'Required engineering package, not modeled. Size structure, anchors and lift path from weighed loads, steering, hose pull and stability. Do not suspend by the lid or prints.', 'Structural fabricator',{unit:'system'}),
  supply(framing,'chocks',[111],'Wheel chocks',2,'Sized for 13 in pneumatic tires','Immobilize both directions on level ground; evaluate brakes separately.', 'Wagon supplier'),
  supply('Materials','seal-sheet',[5,9,11,13,19,21,27,29,35,38],'Joint gasket stock',1,'Allow 1 × 1.5 m sheet · target 2 mm compressed',
    '20 pieces across ten profiles. Select compatible closed-cell stock from compression and leak tests. Allow for kerf, nesting and coupons.', 'Gasket supplier',{unit:'sheet'}),
  supply('Materials','panel-sheet',[42],'Filter gasket stock',1,'Minimum 520 × 520 mm · target 4 mm compressed',
    'Cut one continuous square ring. Measure frame and qualify compression first.', 'Gasket supplier',{unit:'sheet'}),
  supply('Materials','glue',[41,110,135],'Exterior wood adhesive',1,'One shop bottle · verify substrate and coverage','Use only where permanent bonding is specified. Not a replacement for mechanical restraint.', 'Lumberyard'),
  supply('Materials','finish',[4,39,41,45,85,110,135],'Edge and face sealer',1,'One finish kit sized for both faces and cut edges','Select compatible exterior finish; cure before fitting gaskets.', 'Lumberyard',{unit:'kit'}),
  supply('Materials','caulk',[3,4,39,41,45],'Seam sealant',1,'One cartridge allowance · compatible with selected surfaces',
    'Seal plenum seams and penetrations. Keep removable seals free. Verify adhesion and leakage.', 'Gasket supplier'),
  supply('Materials','rim-seal',[1,3],'Lid perimeter seal',1,'Allow 2 m closed-cell strip for measured rim',
    'Confirm snap engagement and compatibility; do not convert a refuse can to a pressure vessel.', 'Gasket supplier'),
  supply('Materials','pads-stock',[69,84,138,139],'Saddle lining',1,'One sheet allowance · 400 × 400 mm',
    'Measure before adding non-slip pads; the modeled seats have no pad clearance. Adjust or remake them.', 'Rubber supplier',{unit:'sheet'}),

  supply('Air test','spool',[87,105],'Straight bypass spool',1,'232 mm face-to-face · Ø101.6 ID / 109.6 OD',
    'For initial no-rotor tests, replace the complete mill between X −291 and −59. Reuse end sleeves with independent support. Not a printed part.',ducts,{scope:'Trial'}),
  supply('Air test','blank',[46,47],'Sealed test blank',1,'Retained cap for measured jet branch',
    'Close only the unused inlet during a single-jet comparison on a rated rig. Never cap the outlet.',ducts,{scope:'Trial'}),
  supply(shop,'rig',[1,39,141],'Rated clean-air test rig',1,'Rated receiver, controlled air source, independent relief and shutdown',
    'Have a qualified engineer size protection for a blocked filter. Do not pressure-test a plastic bin or printed shell.',safety,{scope:'Trial',unit:'system'}),
  supply(shop,'taps',[1,43,141],'Pressure & flow instruments',1,'4 flush taps (wand, receiver, both sides of filter), tubing, trap, differential gauge, calibrated flow station',
    'Use with rated rig. Record flow, static pressure and filter differential before considering material tests.', 'Instrumentation supplier',{scope:'Trial',unit:'kit'}),
  supply(shop,'tools',[110,148],'Build & inspection tools',1,'Calipers, square, saw, drill, bits, clamps, deburring tools, torque tools, scale and timer',
    'Use measured rail, screw and insert dimensions for pilot selection. Include a calibrated printer and cutting tools for the patterns.', 'Shop inventory',{scope:'Shop',unit:'kit'}),
  supply(shop,'ppe',[1,43],'Personal protection',1,'Per operator · impact eye, hearing, footwear and task-rated respiratory protection',
    'Assess dust, noise, chips and discharge hazards. PPE does not replace guards or containment.',safety,{scope:'Shop',unit:'kit'}),
]

const fabrication = [
  {...make('lid-cut',[3],'Open the receiver lid',1,`Ø${lidBore} center · 8 × Ø8.6 on Ø178 PCD`,
    'Template the disk and lid together. The Ø148 flange passes through before the foot seats. Recess the disk only. Verify washer bearing and seal the penetrations. Do not drill a rib or weaken the snap rim.', 'Shop'),group:'Fit & cut',scope:'Cart'},
  {...make('wand-cut',[141],'Trim the wand',1,'1219.2 mm straight · nominal 63.5 ID',
    'Cut square off the bell, deburr, test 29 mm shoe overlap and 42 mm cuff engagement. Confirm retention and ground gap.', 'Shop'),group:'Fit & cut',scope:'Cart'},
  {...make('transfer',[105],'Fit the rising transfer',1,'19 + R120 quarter turn + 570 + R120 quarter turn + 27 mm',
    'Tangent spans, not cuts. Hold Y −120; lower X −59 to −40 at Z390, upright X80, upper X200 to 227 at Z1200. Deduct actual fitting take-ups, preserve full bore and leave union accessible.',ducts),group:'Fit & cut',scope:'Cart'},
  {...make('lever-arm',[140],'Paddle hinge support',1,'12 × 22 × 204 upright · 10 × 22 top arm · 66.47 mm overall reach',
    'Fit at shelf end X −768; verify the hinge axis and tool travel before fixing. Check the very short edge distance; add a designed mounting plate.',metal),scope:'Cart'},
  make('chamber',[87],'Chamber and sump',1,'Ø194 OD / 180 ID × 127 · ports Ø101.6 ID · sump Ø66 / 56',
    'Reference envelope for a specialist quote only. Require impact containment, inlet and outlet guards and rated joint retention. No powered printed chamber.',metal),
  make('face',[88],'Cover plate',1,'Ø194 × 5 · center Ø6 clearance',
    'Clamp holes Ø4.6 at X ±32 / Z ±54 from center. Rim X ±65 / Z ±67. Model shows clearance envelopes; tapped receiver holes require a separate thread design.',metal),
  make('feet',[93],'Two shield saddle halves',2,'180 × 108 × 40 overall pair · 110 center relief',
    'One separated support either side of the sump; template to the actual chamber. Verify anchorage and keep cup removal clear.',metal),
  make('cup',[94],'Removable stone cup',1,'Ø76 × 27 · Ø66 socket × 20 deep',
    'No positive lock shown. A rated closure, gasket and interlock require separate design.',metal),
  make('mount',[98],'Motor clamp body',1,'80 × 128 × 6 plate · Ø42 seat · Ø52 boss',
    'Four Ø4.6 holes on 64 × 108 centers. Envelope only: require engineered motor retention and cooling.',metal),
  make('head',[103],'Rotor reference only',1,'64 × 22 × 24 envelope · Ø5 shaft reference',
    'Reference for a rated, balanced head and positive retention. Not a machining drawing. Do not build a powered rotor from this model.', 'Qualified rotating equipment supplier'),
]

const motor = [
  purchase(mill,'motor',[95,96,97],'Documented 12 V 775 motor',1,'Ø42 × 66 body · Ø5 × 30 shaft projection',
    'End bell and shaft included. Obtain speed, current and thermal limits for actual winding.', 'Motor supplier'),
  purchase(mill,'cover-screws',range(89,92),'M4 × 16 cover screws',4,'M4 × 0.7 · 16 mm under head',
    'Assumes tapped metal behind the 5 mm cover. Ø4.6 modeled clearance is not a tap drill. Verify actual thread engagement.',fasteners),
  purchase(mill,'clamp-bolts',range(99,102),'M4 × 20 clamp bolts',4,'M4 × 0.7 · 20 mm under head',
    'Through 6 + 5 mm plate stack. Verify clearance behind nuts and rotor separation.',fasteners),
  purchase(mill,'clamp-nuts',range(99,102),'M4 clamp nuts',4,'M4 × 0.7 · match bolts','Use a qualified vibration-retention method.',fasteners),
  purchase(mill,'nylon',[104],'Round nylon line',1,'Ø2.4 mm · two tips shown, not cut lengths',
    'Only line approved for the rated head. The 80 mm sweep radius is not a cutting instruction.',316131010,{unit:'roll'}),
  supply(mill,'containment',[87,88,93,94,98,103],'Engineered mill package',1,'Quoted metal work, rated balanced head, hub, retention, bearings, guarded ports and cup lock',
    'Include seals, clamps, independent guards, interlocks, overspeed protection and fasteners per approved design. No release for powered fabrication.', 'Machine safety specialist',{unit:'system'}),
  ...[
    ['power','Enclosed isolated 12 V supply','Limit current; verify starting surge, wiring, outdoor rating and GFCI protection.'],
    ['fuse','DC fuse and holder','Coordinate interruption rating and time-current curve with cables and source.'],
    ['drive','Current-limiting drive','Require motor sensing, ramp, jam and thermal protection; prevent automatic restart.'],
    ['stop','Safety disconnect & stop circuit','Rated disconnect, latching stop, guard switches, monitored reset and coast-down protection.'],
    ['leads','Wiring and strain relief','Flexible copper pair, terminals, cable glands, sleeves, grommets and heat-shrink sized to actual run.'],
    ['meter','Electrical test kit','Meter, current probe and tachometer for qualified testing.'],
  ].map(([key,name,spec])=>supply(mill,key,[95],name,1,spec,
    'Specify only after motor and protection review. Never modify the blower packs or triggers.', 'Electrical supplier',{unit:'set'})),
  supply(mill,'solder',[95],'Electronics solder',1,'Lead-free rosin core · solder-rated tabs only',
    'Conditional: use only where the motor manufacturer specifies soldered leads.',335953663,{unit:'spool'}),
].map(row=>({...row,scope:mill}))

const printNotes = {
  gauge:'Print first. Ø115 ID × 125 OD × 12 mm. Measure both unpowered, tube-free outlets. Adjust socket fit before printing collars.',
  barrel:'Clear both duct interiors and inspect for webs. Align +X toward the chamber. No support or fastener may project into the bore.',
  blowers:'Check against the actual tube-free 2724 with batteries removed. Keep intakes, latches and trigger return clear.',
  intake:'Test the 73.02 mm socket against actual conduit. Provide non-intruding retention and skids to keep the mouth open.',
  wagon:'Check the Ø109.6 seat, duct center Z390 and restraint spacing before drilling or adding pads.',
  cyclone:'Check pilot, pin and bolt fit on coupons. Assemble on a flat jig with continuous seals; verify roundness and support independently.',
}

export function schedule(manifest, slices, guide) {
  const prints = manifest.filter(p=>p.fabricate).map(p=>{
    const slice = slices?.[p.file]
    const note = p.id==='finder' ? 'Seat Ø120 ID finder through the sealed roof from above. Do not leave a bypass around the shoulder.' :
      p.id.startsWith('spout-') ? 'Pass Ø148 lower flange through the Ø150 stack from above; seat Ø204 foot on the top seal. Attach lower tube below. Check 50 mm overlap into the insert.' : printNotes[p.group]
    return { ...part(p.id,[+p.number],p.name,1,`${p.size.join(' × ')} mm`,note,'FFF prototype'),
      page:'print', group:p.group, file:p.file, scope:p.group==='gauge'?'Gauge':'Cart',
      filamentM:slice ? +(slice.filament_mm/1000).toFixed(1) : null }
  }).sort((a,b)=>Number(b.scope==='Gauge')-Number(a.scope==='Gauge'))
  const seals = manifest.filter(p=>p.pattern).map(p=>{
    const seam=p.pattern.endsWith('-seals.svg')
    const thickness=p.id==='gasket'?4:2
    const pair=p.id==='plate-seal'
    const use=pair?'Ø150 ID. One under the foot and one in the underside recess of the disk.':
      seam?'One per seam, four identical strips.':'One continuous piece.'
    return { ...part(p.id,[+p.number],pair?'Spout face gasket':p.name.replace('4 profiled seam seals','profiled seam seal'),seam?4:pair?2:1,`${p.sheetSize.join(' × ')} mm per cut · ${thickness} mm compressed · 1:1 SVG`,
      `${use} Check 1:1 scale and kerf. Match free stock to measured compression; dry-fit holes and leak-test before use.`,'Sheet cutting'),
      page:'make',group:'Sheet seals',file:p.pattern }
  })
  const cuts=wood.map(({svg,...row})=>({page:'make',group:'Woodwork',unit:'each',scope:'Cart',
    source:'Wood shop',...row,file:`cut-${row.key}.svg`}))
  const fittings=woodHardware.map(row=>({page:'buy',relatedOnly:true,...row,
    group:row.key.startsWith('stock-')?'Wood stock':row.key.endsWith('-screws')?'Wood screws':framing,
    scope:row.key==='mill-anchors'?mill:'Cart'}))
  const filament=prints.every(p=>p.filamentM) ? Math.ceil(prints.reduce((s,p)=>s+p.filamentM,0)) : null
  const stock=supply('Materials','filament',prints.map(p=>p.ids[0]),'Prototype filament',1,
    filament ? `About ${filament} m total in reference slices, including the gauge` : 'Reslice to estimate length',
    'One print of each. Check slicer diameter and polymer before converting to spool weight. Allow extra for trials, supports and waste. Material and service strength not qualified.', 'Printer supplier',{unit:'lot'})
  const rows=[...prints,...cuts,...seals,...fabrication,...orders,...fittings,stock,...motor]
  for (const row of rows) {
    if(typeof row.source==='number') {
      row.url=guide.match(new RegExp(`href="(https://www.homedepot.com/[^"]+/${row.source})"`))?.[1]
      if(!row.url) throw Error(`Missing supplier link: ${row.key}`)
      row.source=`Home Depot US · ${row.source}`
    }
  }
  return rows
}
