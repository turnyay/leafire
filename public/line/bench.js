/* All scene coordinates in mm. X along the top, +Z towards operator, +Y up. */
function makeBench(host, select) {
  const T = THREE, scene = new T.Scene(), camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 25000);
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  host.prepend(renderer.domElement);
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-label', 'Orbitable scale model of the folding bench');
  scene.add(new T.HemisphereLight(0xf5faff, 0x99a6bd, 1.8));
  const key = new T.DirectionalLight(0xffefd9, 2.3);
  key.position.set(-3, 6, 4);
  const rim = new T.DirectionalLight(0xa5dcff, 1.8);
  rim.position.set(1, 2, -5);
  scene.add(key, rim);
  const grid = new T.GridHelper(6000, 60, 0x5e7485, 0x485964);
  grid.material.transparent = true;
  grid.material.opacity = .32;
  scene.add(grid);
  const steel = 0x899ca6, dark = 0x273039, ivory = 0xe5e9e3, wood = 0xcc9055;
  const red = 0xc83324, lime = 0x9eda4f, paper = 0xd6b78e, black = 0x14191f;
  const tableH = 736.6, materials = new Map();
  function group(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }
  function material(color) {
    if (color.isMaterial) return color;
    if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({
      color, metalness: color === steel ? .4 : .04, roughness: color === steel ? .28 : .68, side: T.DoubleSide
    }));
    return materials.get(color);
  }
  function put(parent, geometry, color, x, y, z) {
    const mesh = new T.Mesh(geometry, material(color));
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  function box(g, x, y, z, w, h, d, color, r = 0) {
    if (!r) return put(g, new T.BoxGeometry(w,h,d), color,x,y,z);
    const s = new T.Shape(), a = w/2, b = d/2;
    s.moveTo(-a+r,-b);
    s.lineTo(a-r,-b); s.quadraticCurveTo(a,-b,a,-b+r);
    s.lineTo(a,b-r); s.quadraticCurveTo(a,b,a-r,b);
    s.lineTo(-a+r,b); s.quadraticCurveTo(-a,b,-a,b-r);
    s.lineTo(-a,-b+r); s.quadraticCurveTo(-a,-b,-a+r,-b);
    const bevel = Math.min(h*.22, 2, r/2);
    const geo = new T.ExtrudeGeometry(s, {depth:h-2*bevel, bevelSize:bevel, bevelThickness:bevel,
      bevelSegments:2, curveSegments:4}).center().rotateX(-Math.PI/2);
    geo.scale(w/(w+2*bevel),1,d/(d+2*bevel));
    return put(g,geo,color,x,y,z);
  }
  function cyl(g, x, y, z, r, h, color, bottom = r, open = false) {
    return put(g, new T.CylinderGeometry(r,bottom,h,48,1,open),color,x,y,z);
  }
  function face(g, x, y, z, r, d, color) {
    const obj = cyl(g,x,y,z,r,d,color);
    obj.rotation.x = Math.PI/2;
    return obj;
  }
  function rod(g, a, b, r, color) {
    const start = new T.Vector3(...a), end = new T.Vector3(...b);
    const delta = end.clone().sub(start);
    const obj = put(g,new T.CylinderGeometry(r,r,delta.length(),12),color,...start.lerp(end,.5).toArray());
    obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
    return obj;
  }
  function ring(g, x, y, z, radius, thickness, color, vertical = false) {
    const obj = put(g,new T.TorusGeometry(radius,thickness,8,64),color,x,y,z);
    if (!vertical) obj.rotation.x = Math.PI/2;
  }
  function texture(draw) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    draw(c.getContext('2d'));
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    return map;
  }
  const shade = texture(ctx => {
    ctx.scale(2,1);
    const grad = ctx.createRadialGradient(128,128,0,128,128,128);
    grad.addColorStop(0,'#000e'); grad.addColorStop(.55,'#0008'); grad.addColorStop(1,'#0000');
    ctx.fillStyle = grad; ctx.fillRect(0,0,256,256);
  });
  function shadow(g,x,y,z,w,d,opacity=.65) {
    put(g,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shade,opacity,transparent:true,depthWrite:false}),
      x,y+.65,z).rotation.x = -Math.PI/2;
  }
  function decal(g,x,y,z,w,h,title,sub,fg,bg) {
    const map = texture(ctx => {
      ctx.fillStyle = bg; ctx.fillRect(0,0,512,256);
      ctx.textAlign='center'; ctx.fillStyle=fg;
      ctx.font='900 107px sans-serif'; ctx.fillText(title,256,147,480);
      ctx.font='bold 34px monospace'; ctx.fillText(sub,256,207,450);
    });
    put(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z);
  }
  let seed = 42;
  const random = () => (seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296;
  function leaves(g,x,y,z,w,d,count,size) {
    const positions=[], colors=[];
    const palette=[0xd58121,0xaa4217,0xa68027,0x936239,0xc4a33d,0x777e35,0x90421f];
    for(let i=0;i<count;i++){
      const a=random()*6.28,l=size*(.45+random()*.75), col=new T.Color(palette[i%palette.length]);
      const u=(random()-.5)*w,v=(random()-.5)*d;
      const center=y+random()*size*.15;
      const pts=[[0,0,0],[.56,.07,-.22],[.27,.1,.06],[.29,.06,.27],[0,.11,.43],
        [-.23,.06,.36],[-.56,.13,.1],[-.43,.02,-.23],[0,.08,-.58]];
      for(let j=1;j<=8;j++) for(const n of [0,j,j%8+1]){
        const [p,h,q]=pts[n];
        positions.push(x+u+l*(p*Math.cos(a)+q*Math.sin(a)),center+h*l,z+v+l*(q*Math.cos(a)-p*Math.sin(a)));
        colors.push(col.r,col.g,col.b);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();
    put(g,geo,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,flatShading:true}),0,0,0);
  }

  const table=group(scene,0,tableH,0);
  box(table,0,-20,0,1219.2,40,609.6,0xd6dad4,26);
  box(table,0,-43,0,1170,8,566,dark,20);
  box(table,0,-20,0,2,40.4,608,steel);
  shadow(scene,0,0,0,1900,1060,.48);
  for(const side of [-1,1]){
    const x=side*451;
    for(const z of [-215,215]){
      rod(table,[x,-44,z],[x*1.05,-722,z],15,dark);
      rod(table,[x*.25,-48,z],[x*1.02,-321,z],8,steel);
      rod(table,[x*.25,-48,z],[x*.67,-199,z],10,dark);
      face(table,x*1.02,-321,z+13,9,8,steel);
      shadow(scene,x*1.05,0,z,190,95);
    }
    rod(table,[x*1.05,-719,-242],[x*1.05,-719,242],16,dark);
    for(const z of [-224,224]) rod(table,[x*1.05,-719,z-25],[x*1.05,-719,z+25],17.6,black);
    rod(table,[x,-64,-220],[x,-64,220],13,steel);
  }
  const bin = group(scene,-924,0,70);
  shadow(bin,0,0,0,585,540);
  cyl(bin,0,218,0,192,422,ivory,157,true);
  cyl(bin,0,11,0,160,22,ivory);
  for(const h of [34,365,409,427]) ring(bin,0,h,0,h===34?158:190,8,ivory);
  for(const s of [-1,1]){
    box(bin,207*s,392,0,62,22,132,ivory,9);
    for(const z of [-55,55]) box(bin,s*201,378,z,46,36,9,ivory);
  }
  cyl(bin,0,379,0,187,12,0x845123);
  leaves(bin,0,386,0,250,245,270,59);
  decal(bin,0,249,190,130,69,'BRUTE','10  GAL','#212729','#e2e8e4');

  const screen=group(table,-346,0,-75);
  shadow(screen,0,0,0,595,438);
  box(screen,0,67,0,427,134,299,0x345664,16);
  box(screen,0,131,0,440,12,310,0x527689,14);
  box(screen,0,138,0,400,3,270,0x22303b,6);
  for(const s of [-1,1]){
    box(screen,0,149,s*145,440,24,20,wood,2);
    box(screen,s*210,149,0,20,24,270,wood,2);
    for(const x of [-209,209]) cyl(screen,x,161,s*145,4,1,steel);
  }
  for(let i=-15;i<=15;i++) box(screen,12.7*i,143,0,1.6,1.5,272,steel);
  for(let i=-10;i<=10;i++) box(screen,0,144,12.7*i,402,1.5,1.6,steel);
  leaves(screen,-35,146,0,273,178,60,47);
  for(let i=0;i<5;i++) rod(screen,[i*40-125,155,-30],[i*48-78,164,39],4,0x6a4121);
  decal(screen,0,77,150,109,42,'SORT','12.7 mm','#c3f56a','#1b2730');

  const pans = [group(scene),group(scene)];
  for (const pan of pans){
    shadow(pan,0,0,0,570,418);
    box(pan,0,2,0,451,4,324,steel,12);
    for(const s of [-1,1]){
      box(pan,0,13,s*163,457.2,24,4.2,steel);
      box(pan,s*226.5,13,0,4.2,24,326,steel);
    }
    leaves(pan,0,5,0,403,278,330,33);
  }
  const fan=group(scene,948,0,-22);
  shadow(fan,0,0,0,710,328);
  const housing = box(fan,0,270,0,540,126,540,ivory,38);
  housing.rotation.x=Math.PI/2;
  face(fan,0,270,64,248,6,black);
  for(let i=0;i<5;i++){
    const blade=group(fan,0,270,70);
    blade.rotation.z=i*Math.PI*2/5;
    const fin=put(blade,new T.SphereGeometry(1,24,12),0xa1bbc2,0,131,0);
    fin.scale.set(68,105,8); fin.rotation.z=.37;
  }
  face(fan,0,270,78,55,23,steel);
  for(let i=-22;i<=22;i++){
    const half=Math.sqrt(248**2-(i*11)**2);
    box(fan,i*11,270,91,3.5,half*2,3,ivory);
    if(i%4===0) box(fan,0,270+i*11,92,half*2,3.5,3,ivory);
  }
  ring(fan,0,270,92,248,7,ivory,true);
  face(fan,0,270,95,44,5,ivory);
  face(fan,0,270,98,23,4,steel);
  cyl(fan,172,546,0,21,12,dark);
  for(const s of [-1,1]) box(fan,s*176,5,0,46,10,230,ivory,3);

  const mill=group(table,54,0,245);
  shadow(mill,0,0,-21,204,147);
  box(mill,0,10,22,82,20,94,red,10);
  box(mill,0,-21,73,53,92,20,red,6);
  box(mill,0,-60,40,52,17,80,red,8);
  cyl(mill,0,-65,17,7,50,steel);
  cyl(mill,0,-49,17,18,4,dark);
  rod(mill,[-36,-84,17],[36,-84,17],4,steel);
  cyl(mill,0,70,7,29,117,red,36);
  face(mill,0,130,0,40,165,red);
  face(mill,0,130,-84,61,33,steel);
  face(mill,0,130,-105,51,18,red);
  face(mill,0,130,-145,9,64,steel);
  cyl(mill,0,176,-5,34,51,red);
  cyl(mill,0,232,-5,74,76,steel,31,true);
  cyl(mill,0,196,-5,30,4,black);
  ring(mill,0,270,-5,71.5,5,steel);
  face(mill,0,130,84,24,25,dark);
  rod(mill,[0,130,102],[65,35,102],11,red);
  face(mill,0,130,103,15,18,steel);
  face(mill,65,35,138,11.5,78,wood);
  const catchPan=group(table,54,0,106);
  cyl(catchPan,0,25,0,64,50,steel,48,true);
  cyl(catchPan,0,2,0,48,4,steel);
  const scale=group(table,-351,0,193);
  shadow(scale,0,0,0,282,205);
  box(scale,0,14,0,195,28,145,dark,11);
  box(scale,0,31,-13,172,9,112,steel,8);
  box(scale,0,29,57,72,3,21,0x79bfcd);
  cyl(scale,0,60,-11,58,50,steel,39,true);
  cyl(scale,0,38,-11,38,5,steel);
  for(const s of [-1,1]) cyl(scale,s*56,29,57,8,2,lime);

  const pot=group(table,350,0,-148);
  shadow(pot,0,0,0,307,263);
  cyl(pot,0,12,0,78,24,black);
  cyl(pot,0,97,0,91,157,0x22252a,79);
  for(const s of [-1,1]) box(pot,s*97,151,0,32,22,81,black,10);
  ring(pot,0,177,0,87,6.9,black);
  cyl(pot,0,191,0,26,22,steel,89);
  ring(pot,0,181,0,89,3,steel);
  cyl(pot,0,213,0,21,23,black,11);
  cyl(pot,0,224.3,0,23,8.6,black);
  face(pot,0,57,85,23,12,steel);
  face(pot,0,57,91,18,5,black);
  box(pot,0,68,94,3,10,2,ivory);
  decal(pot,0,123,91,93,36,'CROCK','2  QT','#e5e9e3','#1a1c20');
  const wax=group(table,133,0,-148);
  shadow(wax,0,0,0,190,105);
  box(wax,0,80,0,125,160,68,0xfcdb8c,2);
  decal(wax,0,112,34.5,124,87,'GULF','HOUSEHOLD','#fffbd1','#153c71');
  decal(wax,0,37,34.5,124,61,'WAX','NET WT 1 LB','#fffcdf','#bf3020');

  const nest=group(table,360,0,150), carton=group(table,360,15,150);
  shadow(nest,0,0,0,487,290);
  box(nest,0,7.5,0,380,15,220,wood,5);
  const halves=[];
  for(const s of [-1,1]){
    const half=group(nest,s*158,15,0);
    halves.push(half);
    box(half,-s*3,8.4,0,6,16.8,116,lime);
    for(const p of [-1,1]){
      box(half,-s*70,8.4,p*61,140,16.8,6,lime);
      box(half,-s*80,2.8,p*72,60,5.6,16,lime,2);
      box(half,-s*80,5.6,p*72,34.6,.2,4.6,0x655439,2);
      cyl(nest,s*78,22,p*72,5,3,steel);
    }
  }
  const fills=[];
  for(const s of [-1,1]){
    box(carton,0,43,s*53,300,6,6,paper,2);
    box(carton,s*147,43,0,6,6,100,paper,2);
    for(let i=0;i<6;i++){
      const x=(i-2.5)*49;
      cyl(carton,x,21,s*25,24,42,paper,15,true);
      cyl(carton,x,1,s*25,15,2,paper);
      ring(carton,x,42,s*25,23,2.6,paper);
      fills.push(cyl(carton,x,32,s*25,21,5,0x99502a));
      if (s===1&&i<5) cyl(carton,x+24.5,26,0,5,44,paper,14);
    }
  }
  const rack=group(table,360,0,150);
  for(const s of [-1,1]){
    box(rack,0,24,95*s,380,4,4,steel);
    for(const t of [-1,1]) cyl(rack,s*175,12,t*95,4,24,steel);
  }
  for(let i=-18;i<=18;i++) box(rack,i*10,26,0,2,2,192,steel);
  const sets=[
    [bin,screen,fan,...pans,mill,catchPan,scale,pot,wax,nest,carton],
    [bin,screen,scale], [fan,...pans], [mill,catchPan], [pot,wax,scale], [nest,carton], [rack,carton]
  ];
  // View centre, horizontal span and minimum vertical span; fixed camera scale for each preset.
  const views=[
    [0,470,0,2590,1420],[-560,502,0,1510,1310],[300,440,0,2130,1190],
    [54,825,226,690,547],[259,839,-148,740,470],[360,766,150,558,354],[360,772,150,558,354]
  ];
  const markers = [
    [bin,0,420,0,1,'10 gal'],[screen,0,166,0,1,'Screen'],[fan,0,543,0,2,'Dry'],
    [mill,0,275,0,3,'Mill'],[pot,0,229,0,4,'Wax'],[nest,0,5,110,5,'Nest']
  ].map(([g,x,y,z,index,name])=>{
    const tag=document.createElement('button');
    tag.className='pin'; tag.innerHTML=`<i></i>${name}`;
    tag.onclick=()=>select(index);
    host.append(tag);
    return {tag,point:g.localToWorld(new T.Vector3(x,y,z)),down:g===nest};
  });
  let stage=0, azimuth, elevation, zoom, labels=true, preset='iso', oldW, oldH;
  function draw(){
    const [x,y,z,width,height]=views[stage], w=host.clientWidth, h=host.clientHeight;
    if(!w||!h) return;
    if(oldW!==w || oldH!==h) {
      renderer.setSize(w,h,false);
      oldW=w;
      oldH=h;
    }
    const span=Math.max(width*h/w,height)/zoom;
    camera.top=span/2; camera.bottom=-span/2;
    camera.right=span*w/(2*h); camera.left=-camera.right;
    camera.position.setFromSphericalCoords(5000, Math.PI/2-elevation,azimuth).add(new T.Vector3(x,y,z));
    camera.lookAt(x,y,z); camera.updateProjectionMatrix();
    renderer.render(scene,camera);
    const placed=[];
    for(const {tag,point,down} of markers){
      const p=point.clone().project(camera);
      const left=(p.x+1)*w/2, top=(1-p.y)*h/2;
      tag.hidden=!labels||stage!==0||left<38||left>w-38||top<(down?30:left<224?111:58)||top>h-(down?87:20)
        ||placed.some(([u,v])=>Math.abs(left-u)<68&&Math.abs(top-v)<52);
      if(!tag.hidden) placed.push([left,top]);
      tag.classList.toggle('below',down);
      tag.style.left=left+'px'; tag.style.top=top+'px';
    }
  }
  function setView(view='iso'){
    preset=view; zoom=1;
    azimuth=view==='iso' ? .43 : 0;
    elevation=view==='top' ? Math.PI/2-.00001 : view==='front' ? 0 : stage>=5 ? .75 : .47;
    draw();
  }
  function setStage(index) {
    stage=index;
    for(const g of [...sets[0],rack]) g.visible=sets[index].includes(g);
    pans.forEach((pan,i)=>pan.position.set(...(index===2?[(i-.5)*520,tableH,0]:[0,1+i*27,100])));
    carton.position.y=index===6?27:15;
    fills.forEach((fill,i)=>fill.visible=index===6 || (index===5 && i<4));
    setView();
  }
  function magnify(factor){zoom=Math.max(.65,Math.min(4,zoom*factor));draw()}
  const pointers=new Map();
  const separation=()=>{const [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)};
  canvas.onpointermove=e=>{
    const prev=pointers.get(e.pointerId);
    if(!prev)return;
    const before=pointers.size===2&&separation();
    pointers.set(e.pointerId,e);
    if(before){magnify(separation()/before);return}
    azimuth-=(e.x-prev.x)*.009;
    elevation=Math.max(-.1,Math.min(1.57,elevation+(e.y-prev.y)*.008));
    draw();
  };
  canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
  canvas.onwheel=e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.0015))};
  canvas.ondblclick=()=>setView(preset);
  new ResizeObserver(draw).observe(host);
  setStage(0);
  return {setStage,setView,magnify,toggle:()=>{labels=!labels;draw();return labels},
    adjust:length=>{halves.forEach((half,i)=>half.position.x=(i?1:-1)*(length/2+6));carton.scale.x=(length-4)/300;draw()}};
}
