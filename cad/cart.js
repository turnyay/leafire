import { add, union, M, cyl, tube, box, alongX, alongY, profile, black, graphite, plywood, steel } from './solid.js'
import { deck, Y, railZ, jetPoint, jets, printColor, barrel, mountShift } from './layout.js'

export function cart() {
  const frame = (id,name,color,solid,opts) => add(id,name,'wagon',color,solid,opts)
  const gold = '#f4b726'
  const center = 744 - deck[0]/2
  const wheelZ = -269.9
  frame('deck','¾ in plywood bed insert',plywood,box(center,0,-9.525,...deck,19.05))
  frame('bed','GOR1201B · 49 × 24½ in bed',gold,
    box(center,0,-44.05,...deck,50).subtract(box(center,0,-48,1170,550,50)))
  for (const x of [-319,562]) {
    frame(`bogie${x}`,'Axle carrier',graphite,union(box(x,0,-135.05,110,110,132),
      alongY(tube(-218,218,16,26)).translate([x,0,wheelZ]),box(x,0,-230,64,85,100))
      .subtract(alongY(cyl(-219,219,16)).translate([x,0,wheelZ])))
    frame(`axle${x}`,'Wagon axle',steel,alongY(cyl(-330,330,16)).translate([x,0,wheelZ]))
    for (const y of [-275,275]) {
      const roll = s => alongY(s).translate([x,y,wheelZ])
      frame(`tire${x}-${y}`,'13 in pneumatic tire',black,roll(profile([
        [81,-40],[140,-50],[159,-36],[165.1,-24],[165.1,-10],[161,-9],[161,-5],
        [165.1,-4],[165.1,4],[161,5],[161,9],[165.1,10],[165.1,24],[159,36],[140,50],[81,40],
      ])))
      frame(`rim${x}-${y}`,'Yellow steel rim',gold,roll(union(tube(-40,40,69,81),tube(-22,22,16,69))))
      frame(`hub${x}-${y}`,'Hub bearing',steel,roll(tube(-50,50,16,36).subtract(tube(-22,22,16,36))))
    }
  }
  frame('drawbar','Pivoting tow handle',graphite,union(
    M.hull([box(611.5,0,-235,35,35,20),box(829,0,-249,35,35,20)]),
    M.hull([box(829,0,-249,35,35,20),box(1080,0,390,30,30,25)]),
    alongY(cyl(-130,130,18)).translate([1080,0,390])))

  // Support the staggered housings and barrel on the same low shelf.
  for (const x of [-449,-79]) {
    for (const y of [-168,155]) frame(`foot${x}-${y}`,'2 × 4 trestle post',plywood,box(x,y,113,38,89,226))
    frame(`tie${x}`,'2 × 4 cross tie',plywood,box(x,0,245,89,455,38))
  }
  const shelf = box(-380,14,277,790,490,26).subtract(box(-175,-118,277,108,130,40))
  frame('shelf','Cantilever equipment shelf',plywood,shelf)
  for (const y of [-168,155]) {
    frame(`brace${y}`,'Cantilever knee brace',plywood,
      M.hull([box(-487,y,39,38,65,38),box(-710,y,245,38,65,38)]))
  }
  for (const x of [-547,-372]) {
    const cradle = box(x,Y,315,36,140,50).subtract(alongX(cyl(x-20,x+20,barrel+4)).translate([0,Y,railZ]))
    frame(`cradle${x}`,'Barrel cradle',printColor,cradle,{fabricate:true})
  }
  const [tx,ty] = jetPoint(jets[0],mountShift-301)
  frame('hinge-support','Paddle hinge support',steel,
    union(box(-768,ty,392,12,22,204),box((tx-41-768)/2,ty,493,tx-41+768,22,10)))
}
