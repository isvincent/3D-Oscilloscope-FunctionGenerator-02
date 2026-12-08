import * as T from './assets/vendor/three.module.min.js';

export const palette = {
  wall:0x445761, wallTrim:0x273940, floor:0x38474c, desk:0x667a7e,
  metal:0x364954, gasket:0x26313a, panel:0x26343d, shell:0x9ba6a7,
  black:0x152026, green:0xbbea70, yellow:0xf1cb62, cyan:0x60cce8,
};
const materials = new Map();
export function material(color) {
  if (color.isMaterial) return color;
  if (!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({color,roughness:.69,metalness:.09}));
  return materials.get(color);
}
const unitBox = new T.BoxGeometry(1,1,1);
export function mesh(parent, geo, color, x = 0, y = 0, z = 0) {
  const object = new T.Mesh(geo,material(color));
  object.position.set(x,y,z);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}
export function box(parent,x,y,z,w,h,d,color) {
  const object = mesh(parent,unitBox,color,x,y,z);
  object.scale.set(w,h,d);
  return object;
}
export function group(parent,x,y,z) {
  const object = new T.Group();
  object.position.set(x,y,z);
  parent.add(object);
  return object;
}
export function ellipsoid(parent,x,y,z,w,h,d,color) {
  const obj = mesh(parent,new T.SphereGeometry(1,20,14),color,x,y,z);
  obj.scale.set(w,h,d);
  return obj;
}
export function rod(parent, a, b, radius, color, endRadius = radius) {
  const p = new T.Vector3(...a), q = new T.Vector3(...b);
  const offset = q.clone().sub(p);
  const obj = mesh(parent,new T.CylinderGeometry(endRadius,radius,offset.length(),14),color);
  obj.position.copy(p.addScaledVector(offset,.5));
  obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),offset.normalize());
  return obj;
}
function roundedBox(parent,x,y,z,w,h,d,r,color) {
  const shape = new T.Shape();
  const a=w/2-r, b=h/2-r, curve=r*.6;
  shape.moveTo(-a+curve,-b);
  shape.lineTo(a-curve,-b); shape.quadraticCurveTo(a,-b,a,-b+curve);
  shape.lineTo(a,b-curve); shape.quadraticCurveTo(a,b,a-curve,b);
  shape.lineTo(-a+curve,b); shape.quadraticCurveTo(-a,b,-a,b-curve);
  shape.lineTo(-a,-b+curve); shape.quadraticCurveTo(-a,-b,-a+curve,-b);
  const geometry = new T.ExtrudeGeometry(shape,{depth:d-2*r,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelSegments:3,steps:1,curveSegments:5});
  geometry.translate(0,0,-d/2+r);
  return mesh(parent,geometry,color,x,y,z);
}
export function canvasTexture(canvas) {
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
function picture(parent,canvas,x,y,z,w,h) {
  const texture = canvasTexture(canvas);
  const display = mesh(parent,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,transparent:true}),x,y,z);
  display.castShadow = false;
  return texture;
}
function imageCanvas(w,h) {
  const canvas = document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  return [canvas,canvas.getContext('2d')];
}
function caption(parent,x,y,z,w,h,string,color='#dce5e9',bg) {
  const [canvas,c] = imageCanvas(768,128);
  if (bg) {c.fillStyle = bg; c.fillRect(0,0,768,128);}
  c.fillStyle = color;
  c.font = '700 86px Consolas, monospace';
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  c.fillText(string,384,65,735);
  return picture(parent,canvas,x,y,z,w,h);
}
function surface(base, amplitude) {
  const [c,ctx]=imageCanvas(256,256);
  const data=ctx.createImageData(256,256);
  for(let i=0;i<data.data.length;i+=4) {
    const n=(Math.sin(i*12.9898)*43758.5453)%1 * amplitude;
    data.data.set([base[0]+n,base[1]+n,base[2]+n,255],i);
  }
  ctx.putImageData(data,0,0);
  const tex=canvasTexture(c);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.repeat.set(8,4);
  return new T.MeshStandardMaterial({map:tex,roughness:.88});
}
function frame(parent,x,y,z,w,h,d,color,edge=.045) {
  for(const side of [-1,1]) {
    box(parent,x+side*(w-edge)/2,y,z,edge,h,d,color);
    box(parent,x,y+side*(h-edge)/2,z,w-2*edge,edge,d,color);
  }
}

export function buildRoom(scene) {
  const p=palette;
  const room=group(scene,0,0,0);
  box(room,0,-.12,0,22,.23,19,surface([72,85,89],10));
  for (let x=-11;x<=11;x+=1.4) box(room,x,.001,0,.014,.004,18,0x28383f);
  for (let z=-8;z<=8;z+=1.4) box(room,0,.001,z,22,.004,.014,0x28383f);
  box(room,0,2.5,-3.28,22,5,.19,surface([66,83,94],8));
  box(room,0,.14,-3.13,22,.28,.09,p.wallTrim);
  for(let x=-10;x<=10;x+=1.65) box(room,x,2.5,-3.174,.012,4.5,.012,0x35464f);
  box(room,0,1.5,-3.14,22,.043,.048,p.wallTrim);
  box(room,0,4.1,-3.13,22,.095,.095,0x536c76);
  box(room,-7.5,2.5,1.5,.18,5,9.6,0x4b5d63);
  box(room,-7.38,.14,1.5,.12,.28,9.65,p.wallTrim);
  box(room,-6.9,2.5,-3.09,.27,5,.32,0x576b72);
  box(room,6.9,2.5,-3.09,.24,5,.32,0x576b72);

  const window=group(room,-3.3,2.83,-3.02);
  box(window,0,0,0,4.72,1.79,.14,0x253d48);
  const [glass,c]=imageCanvas(768,256);
  const sky=c.createLinearGradient(0,0,0,256);
  sky.addColorStop(0,'#305270');sky.addColorStop(.56,'#60828b');sky.addColorStop(1,'#a1aea8');
  c.fillStyle=sky;c.fillRect(0,0,768,256);
  c.fillStyle='#506f76';c.beginPath();c.moveTo(0,213);
  for (let x=0;x<=768;x+=12) c.lineTo(x,178+Math.sin(x*.02)*13+Math.cos(x*.05)*5);
  c.lineTo(768,256);c.lineTo(0,256);c.fill();
  for(let b=0;b<22;b++){
    const gx=(b*83)%768, gy=183+(b*23)%49, gw=18+(b*13)%55;
    c.fillStyle=b%3===0?'#486268':'#5e777a';c.fillRect(gx,gy,gw,256-gy);
    c.fillStyle='#95a1a0';
    for(let lx=gx+5;lx<gx+gw-3;lx+=9) c.fillRect(lx,gy+8,3,4);
  }
  const glare=c.createLinearGradient(190,0,560,256);
  glare.addColorStop(0,'#eaffff00');glare.addColorStop(.39,'#eaffff00');glare.addColorStop(.41,'#eaffff23');glare.addColorStop(.68,'#deffff11');glare.addColorStop(.71,'#deffff00');
  c.fillStyle=glare;c.fillRect(0,0,768,256);
  picture(window,glass,0,0,.077,4.56,1.65);
  frame(window,0,0,.10,4.72,1.79,.13,0x32434a,.085);
  for(const x of [-1.14,0,1.14]) box(window,x,0,.094,.047,1.72,.10,0x3f555e);
  box(window,0,-.93,.145,4.93,.095,.38,0x879699);
  box(window,0,.91,.14,4.83,.105,.28,0x506067);

  const peg=group(room,1.48,2.36,-3.035);
  box(peg,0,0,0,3.39,1.41,.14,0x283a40);
  frame(peg,0,0,.081,3.43,1.45,.06,0x5a6d6e);
  const holes=new T.InstancedMesh(new T.CircleGeometry(.012,8),new T.MeshBasicMaterial({color:0x142228}),32*12);
  const matrix=new T.Matrix4();
  for(let col=0;col<32;col++) for(let row=0;row<12;row++){
    matrix.makeTranslation((col-15.5)*.10,(row-5.5)*.105,.073);
    holes.setMatrixAt(col*12+row,matrix);
  }
  peg.add(holes);
  for(const [x,y,color,length] of [[-.98,.22,0xdab267,.48],[-.56,.22,0x729eb2,.48],[-.1,.22,0xc87965,.51],[.8,.21,0xc7b98d,.42]]) {
    rod(peg,[x,y,.15],[x,y-length,.15],.027,color,.035);
    rod(peg,[x,y-length,.15],[x,y-length-.15,.15],.011,0xb2bdbb);
    box(peg,x,y+.04,.124,.11,.046,.08,0x9aa9ab);
  }
  const plaque=group(room,1.48,3.49,-2.98);
  box(plaque,0,0,0,2.54,.45,.08,0x26363e);
  caption(plaque,0,.025,.042,2.26,.35,'ELECTRONICS LAB','#c5d6dc','#26363e');
  box(plaque,0,-.19,.048,2.54,.018,.013,0x98be87);
  for (const x of [-1.17,1.17]) ellipsoid(plaque,x,.15,.052,.022,.022,.009,0x9caeb1);

  box(room,0,.86,-2.50,13.4,.11,1.1,0x6a7b80);
  box(room,0,.41,-2.56,13.1,.82,.87,0x33484f);
  for(let x=-6.1;x<6.3;x+=1.22) {
    box(room,x,.43,-2.107,1.16,.68,.036,0x4e666d);
    box(room,x,.64,-2.065,.38,.039,.045,0x98a8aa);
  }
  const shelf=group(room,4.63,0,-2.78);
  box(shelf,0,1.77,0,1.55,3.52,.61,0x263942);
  for(const x of [-.76,.76]) box(shelf,x,1.75,.052,.075,3.5,.65,0x64767c);
  for(const y of [.13,.83,1.56,2.3,3.05,3.49]) {
    box(shelf,0,y,.058,1.52,.075,.66,0x536970);
    if(y===3.49) continue;
    for (let i=0;i<3;i++) {
      const col=[0x5a7681,0x798887,0x646e53,0x3f566a][(i+Math.round(y))%4];
      const x=(i-1)*.43, h=.24+(i%2)*.11;
      box(shelf,x,y+h/2+.045,.14,.35,h,.44,col);
      box(shelf,x,y+h/2+.055,.368,.14,.048,.009,0xabbcb9);
    }
  }
  box(room,-1.4,4.52,-.14,4.1,.12,.48,0xb2b9b6);
  box(room,-1.4,4.45,-.14,3.97,.031,.40,new T.MeshBasicMaterial({color:0xc8e1dc}));
  for (const x of [-2.9,.1]) rod(room,[x,4.55,-.14],[x,5.1,-.14],.024,p.wallTrim);
  const plant=group(room,-5.28,.94,-2.21);
  mesh(plant,new T.CylinderGeometry(.18,.13,.22,20),0xb3b2a2,0,.11,0);
  for(let i=0;i<12;i++) {
    const angle=i*2.4, dx=Math.cos(angle)*(.12+i*.012), dz=Math.sin(angle)*(.12+i*.012), y=.34+(i%5)*.074;
    rod(plant,[0,.19,0],[dx,y,dz],.008,0x58764d);
    const leaf=ellipsoid(plant,dx,y,dz,.075,.14,.031,i%2?0x587d55:0x6f9163);
    leaf.rotation.z=angle;
  }
}

export function buildBench(scene) {
  const table=group(scene,0,0,0);
  roundedBox(table,0,1.19,.46,6.47,.18,2.10,.035,0x93a5a5);
  roundedBox(table,0,1.12,.46,6.52,.08,2.15,.021,0x34464f);
  for(const x of [-2.9,2.9]){
    for(const z of [-.37,1.29]) {
      box(table,x,.57,z,.12,1.13,.12,0x3f555f);
      box(table,x,.047,z,.21,.073,.21,0x293a43);
    }
    box(table,x,.39,.46,.10,.09,1.67,0x4d666f);
  }
  box(table,0,.78,-.36,5.83,.12,.10,0x41545b);
  roundedBox(table,-1.57,1.29,.35,2.24,.020,1.43,.008,0x526c70);
  roundedBox(table,1,1.29,.35,2.57,.020,1.43,.008,0x526c70);
  const safety=group(table,.19,1.287,1.33);
  for(let i=-3;i<=3;i++){
    const strip=box(safety,i*.06,.004,0,.035,.005,.18,i%2?0x82949a:0xdac487);
    strip.rotation.y=.27;
  }
  const notebook=group(table,-2.60,1.31,.65);
  notebook.rotation.y=-.14;
  roundedBox(notebook,0,0,0,.55,.05,.66,.013,0x587985);
  box(notebook,0,.034,.014,.51,.035,.62,0xe1d9b7);
  for(let i=0;i<8;i++) box(notebook,.024,.053,(i-4)*.062,.38,.002,.004,0xa1a8a7);
  const pen=rod(notebook,[.08,.065,-.21],[.16,.065,.22],.018,0x536677);
  rod(notebook,[.16,.065,.22],[.17,.065,.27],.016,0xa5b4b2,.002);
  pen.castShadow=true;
  return table;
}

function knob(parent,x,y,z,r,accent,action,targets) {
  const part=group(parent,x,y,z);
  const dial=group(part,0,0,0);
  rod(dial,[0,0,.01],[0,0,.105],r,0x151e25);
  rod(dial,[0,0,.105],[0,0,.118],r*.86,0x4f626c);
  for(let i=0;i<16;i++){
    const point=i/16*Math.PI*2;
    const grip=box(dial,Math.cos(point)*r,Math.sin(point)*r,.055,.016,.018,.083,0x293941);
    grip.rotation.z=point;
  }
  box(dial,0,r*.60,.122,.016,r*.48,.009,accent);
  part.userData.action=action;
  targets.push(part);
  return dial;
}
function key(parent,x,y,z,w,h,color,action,targets) {
  const button=roundedBox(parent,x,y,z,w,h,.053,.012,color);
  if(action) { button.userData.action=action; targets.push(button); }
  return button;
}
function bnc(parent,x,y,z,color,targets) {
  rod(parent,[x,y,z],[x,y,z+.06],.060,color);
  const ring=mesh(parent,new T.TorusGeometry(.045,.014,9,24),0xaebbbc,x,y,z+.067);
  ring.userData.action='connect'; targets.push(ring);
  rod(parent,[x,y,z+.059],[x,y,z+.065],.032,0x24313a);
}
function chassis(parent,w,h,d,front) {
  roundedBox(parent,0,0,0,w,h,d,.086,palette.shell);
  roundedBox(parent,0,0,d/2-.025,w+.045,h+.014,.16,.057,0x495b62);
  roundedBox(parent,0,0,d/2+.058,w-.12,h-.13,.045,.033,front);
  for(const x of [-w*.36,w*.36]) for(const z of [-d*.26,d*.26]) box(parent,x,-h/2-.027,z,.25,.07,.23,0x222d34);
  for(let i=0;i<13;i++) box(parent,(i-6)*w*.054,h/2+.004,-d*.22,.035,.009,d*.30,0x546367);
  for(const x of [-w*.44,w*.44]) rod(parent,[x,-h*.4,d/2+.083],[x,-h*.4,d/2+.090],.019,0x9aa3a4);
}

export function buildInstruments(scene,targets) {
  const gen=group(scene,-1.39,1.82,.40);
  const scope=group(scene,1.01,1.94,.35);
  chassis(gen,1.97,.97,1.10,0x313e45);
  chassis(scope,2.46,1.19,1.22,0x26363f);
  const gz=.626, sz=.688;
  caption(gen,-.388,.354,gz,.99,.155,'FUNC GENERATOR','#e1e9e8');
  caption(gen,.58,.354,gz,.48,.103,'FG-120','#adbcbe');
  caption(scope,-.435,.47,sz,1.50,.17,'DIGITAL OSCILLOSCOPE','#e1e9e8');
  caption(scope,.86,.45,sz,.37,.096,'DS-240','#aebecc');

  roundedBox(gen,-.32,.013,gz,.98,.53,.040,.025,0x19242a);
  const [genCanvas,g]=imageCanvas(520,256);
  const genTexture=picture(gen,genCanvas,-.32,.013,gz+.023,.91,.465);
  const freqDial=knob(gen,.58,.085,gz,.145,palette.green,'frequency',targets);
  const ampDial=knob(gen,.80,-.19,gz,.078,palette.green,'amplitude',targets);
  caption(gen,.58,.265,gz,.26,.061,'FREQ');
  caption(gen,.80,-.33,gz,.26,.058,'AMPL');
  caption(gen,-.385,-.38,gz,.45,.054,'FUNC');
  for(const [i,name] of ['sine','square','triangle'].entries()){
    const x=-.64+i*.23;
    key(gen,x,-.30,gz,.169,.077,0x647880,name,targets);
    caption(gen,x,-.30,gz+.029,.135,.064,['SIN','SQR','TRI'][i],'#ecf2ed');
  }
  const outputKey=key(gen,.24,-.30,gz,.23,.084,0x94ca61,'output',targets);
  caption(gen,.24,-.30,gz+.03,.19,.067,'OUT','#233319');
  bnc(gen,.55,-.329,gz,palette.yellow,targets);

  roundedBox(scope,-.34,-.013,sz,1.58,.91,.047,.035,0x0a141c);
  const [scopeCanvas]=imageCanvas(560,350);
  const scopeTexture=picture(scope,scopeCanvas,-.34,-.013,sz+.027,1.478,.824);
  const timeDial=knob(scope,.66,.245,sz,.121,0xeac57d,'timebase',targets);
  const voltsDial=knob(scope,.66,-.025,sz,.097,palette.yellow,'volts',targets);
  caption(scope,.98,.25,sz,.37,.085,'TIME/DIV');
  caption(scope,.98,-.025,sz,.38,.080,'VOLTS/DIV');
  key(scope,.92,.095,sz,.22,.065,0x6e9a94,'mode',targets);
  caption(scope,.92,.095,sz+.030,.17,.062,'X–Y','#eff5f2');
  const runKey=key(scope,.92,-.16,sz,.25,.068,0x8cbd68,'run',targets);
  caption(scope,.92,-.16,sz+.030,.205,.063,'RUN/STOP','#182b20');
  key(scope,.92,-.265,sz,.24,.068,0x637681,'autoset',targets);
  caption(scope,.92,-.265,sz+.030,.22,.064,'AUTOSET','#eff5f2');
  bnc(scope,.54,-.438,sz,palette.yellow,targets);
  bnc(scope,.87,-.438,sz,palette.cyan,targets);
  caption(scope,.57,-.331,sz,.24,.062,'CH1','#f0d378');
  caption(scope,.86,-.38,sz,.23,.055,'CH2','#88d7e7');

  const cover=(parent,action,w,h,d) => {
    const front=box(parent,0,0,d,w,h,.002,new T.MeshBasicMaterial({visible:false}));
    front.userData.action=action; targets.push(front);
  };
  cover(gen,'generator',1.88,.88,gz-.01);
  cover(scope,'oscilloscope',2.39,1.10,sz-.01);

  const anchors={
    generator:new T.Vector3(gen.position.x,gen.position.y+.69,gen.position.z+.08),
    oscilloscope:new T.Vector3(scope.position.x,scope.position.y+.81,scope.position.z+.23),
  };
  return {gen,scope,genCanvas,g,genTexture,scopeCanvas,scopeTexture,anchors,freqDial,ampDial,timeDial,voltsDial,outputKey,runKey};
}

export function buildGuide(scene,targets) {
  const actor=group(scene,2.77,.01,-.63);
  actor.rotation.y=.13;
  const white=0xc3d5d7, seam=0xa9bfc2, pants=0x253a45, skin=0xc49676, hair=0x202831;
  for(const x of [-.135,.135]){
    rod(actor,[x,.13,0],[x,.94,.015],.083,pants,.095);
    ellipsoid(actor,x,.075,.065,.107,.075,.179,0x24323b);
  }
  roundedBox(actor,0,1.27,0,.54,.75,.33,.063,white);
  box(actor,0,1.49,.176,.24,.33,.025,0x32545e);
  box(actor,0,1.15,.179,.025,.40,.019,seam);
  for(const x of [-.15,.15]){
    const lapel=box(actor,x,1.50,.207,.097,.29,.035,0xe3eded);
    lapel.rotation.z=x*1.6;
    box(actor,x,1.18,.184,.15,.14,.029,seam);
    box(actor,x,1.15,.202,.14,.094,.019,white);
  }
  box(actor,-.19,1.48,.211,.15,.09,.014,0x4d7882);
  caption(actor,-.19,1.48,.222,.134,.081,'LAB','#e1eeee');
  for(const y of [1.06,1.17,1.28,1.39]) ellipsoid(actor,.02,y,.194,.015,.015,.008,0x6c8589);
  rod(actor,[0,1.56,0],[0,1.74,.016],.08,skin);
  const head=group(actor,0,1.865,.015);
  ellipsoid(head,0,0,0,.148,.18,.128,skin);
  ellipsoid(head,0,.103,-.023,.155,.103,.135,hair);
  ellipsoid(head,0,.026,-.063,.148,.139,.078,hair);
  const fringe=ellipsoid(head,-.084,.092,.074,.082,.059,.055,hair);
  fringe.rotation.z=.35;
  for(const x of [-.151,.151]) ellipsoid(head,x,-.005,.004,.024,.042,.027,skin);
  for(const x of [-.065,.065]) {
    frame(head,x,.026,.123,.106,.065,.014,0x23313b,.012);
    ellipsoid(head,x,.023,.130,.014,.015,.009,0x253039);
  }
  box(head,0,.036,.136,.034,.01,.015,0x27313b);
  ellipsoid(head,0,-.006,.123,.023,.03,.033,skin);
  ellipsoid(head,0,-.068,.108,.035,.008,.012,0x8c4f40);
  rod(actor,[-.24,1.54,0],[-.36,1.24,.10],.085,white,.070);
  rod(actor,[-.36,1.24,.10],[-.38,1.03,.18],.069,white,.055);
  ellipsoid(actor,-.38,1.005,.188,.056,.079,.052,skin);
  rod(actor,[.232,1.54,0],[.32,1.26,.105],.086,white,.069);
  const arm=group(actor,.32,1.26,.105);
  rod(arm,[0,0,0],[.035,-.248,.10],.070,white,.055);
  ellipsoid(arm,.04,-.268,.113,.055,.078,.051,skin);
  actor.userData.action='instructor';
  targets.push(actor);
  const anchor=new T.Vector3(2.91,2.23,-.65);
  return {actor,arm,head,anchor};
}

export function buildLeads(scene,units,targets) {
  const {gen,scope}=units;
  const lead=group(scene,0,0,0), spare=group(scene,0,0,0);
  function cable(parent,points,color) {
    return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),44,.023,10,false),color);
  }
  const a=[gen.position.x+.55,gen.position.y-.329,gen.position.z+.75];
  const b=[scope.position.x+.54,scope.position.y-.438,scope.position.z+.82];
  const d=[scope.position.x+.87,scope.position.y-.438,scope.position.z+.82];
  for (const [point,color] of [[a,palette.yellow],[b,palette.yellow],[d,palette.cyan]]) {
    rod(lead,point,[point[0],point[1],point[2]+.088],.045,0xa2b1b1);
    rod(lead,[point[0],point[1],point[2]+.085],[point[0],point[1],point[2]+.17],.039,color,.029);
  }
  cable(lead,[[a[0],a[1],a[2]+.15],[-.66,1.32,1.39],[-.15,1.315,1.445],[.60,1.315,1.43],[1.28,1.32,1.41],[b[0],b[1],b[2]+.155]],0xc7a249);
  cable(lead,[[a[0]-.12,a[1]+.02,a[2]+.09],[-.95,1.325,1.42],[-.5,1.314,1.48],[.23,1.315,1.48],[1.13,1.315,1.46],[1.68,1.34,1.43],[d[0],d[1],d[2]+.15]],0x4cabbf);
  cable(spare,[[-.95,1.32,1.39],[-.43,1.32,1.41],[.03,1.32,1.31],[.4,1.32,1.48],[.96,1.32,1.43],[1.39,1.32,1.43]],0xc7a249);
  for(const p of [[-.95,1.32,1.39],[1.39,1.32,1.43]]) rod(spare,p,[p[0]+.115,p[1],p[2]],.041,0xa2b1b1);
  for(const item of [lead,spare]) {item.userData.action='connect';targets.push(item);}
  spare.visible=false;
  return {lead,spare};
}

