import * as T from './assets/vendor/three.module.min.js';
import { OrbitControls } from './assets/vendor/OrbitControls.js';
import { buildRoom, buildBench, buildInstruments, buildGuide, buildLeads } from './models.js';
import { plot } from './signal.js';

export function createLab(host, onAction) {
  const renderer = new T.WebGLRenderer({antialias:true, powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1,1.5));
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.44;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;
  renderer.domElement.setAttribute('aria-hidden','true');
  host.append(renderer.domElement);

  const scene = new T.Scene();
  scene.background=new T.Color(0x32464f);
  scene.fog=new T.Fog(0x3c535e,13,34);
  scene.add(new T.HemisphereLight(0xc8e3fa,0x74706a,1.46));
  const key=new T.DirectionalLight(0xffebd1,2.45);
  key.position.set(-3.6,7.8,5.5);
  key.target.position.set(0,1,.4);
  key.castShadow=true;
  key.shadow.mapSize.set(1536,1536);
  Object.assign(key.shadow.camera,{near:1,far:21,left:-7,right:7,top:5.5,bottom:-5.5});
  key.shadow.normalBias=.025;
  scene.add(key,key.target);
  const fill=new T.DirectionalLight(0xa5dfef,.93);
  fill.position.set(5,4,-2);
  scene.add(fill);
  const lamp=new T.PointLight(0xcaffec,8,9,2);
  lamp.position.set(-1,4.2,.05);
  scene.add(lamp);

  const targets=[];
  buildRoom(scene);
  buildBench(scene);
  const units=buildInstruments(scene,targets);
  const guide=buildGuide(scene,targets);
  const {lead,spare}=buildLeads(scene,units,targets);
  const anchors={...units.anchors,instructor:guide.anchor};

  const camera=new T.PerspectiveCamera(27,1,.08,48);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.enableDamping=true;
  controls.dampingFactor=.15;
  controls.enablePan=false;
  controls.zoomSpeed=.85;
  controls.rotateSpeed=.73;
  controls.minDistance=2.2;
  controls.maxDistance=15;
  controls.minAzimuthAngle=-1.05;
  controls.maxAzimuthAngle=1.13;
  controls.minPolarAngle=.60;
  controls.maxPolarAngle=1.53;
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const baseEye=new T.Vector3(3.03,3.93,8.42);
  const baseTarget=new T.Vector3(0,1.71,.28);
  camera.position.copy(baseEye);
  controls.target.copy(baseTarget);
  controls.update();

  const views={
    generator:[[-.91,2.79,4.76],[-1.32,1.84,.97]],
    oscilloscope:[[1.46,2.79,4.86],[1.01,1.97,.98]],
    instructor:[[3.53,2.68,3.3],[2.82,1.29,-.43]],
  };
  const spots=Object.fromEntries(Object.keys(anchors).map(name=>[name,document.querySelector(`[data-focus="${name}"]`)]));
  const ndc=new T.Vector3();
  let moving=null, waving=0, movingLead=0, dirty=true, width=1,height=1, lastDraw=0;
  function render(now) {
    requestAnimationFrame(render);
    if(now-lastDraw<30 && !reducedMotion.matches) return;
    if(moving) {
      const t=Math.min(1,(now-moving.start)/480);
      const easing=1-Math.pow(1-t,3);
      camera.position.lerpVectors(moving.eye,moving.nextEye,easing);
      controls.target.lerpVectors(moving.target,moving.nextTarget,easing);
      if(t===1) moving=null;
      dirty=true;
    }
    if(waving) {
      const t=(now-waving)/1500;
      if(t>=1) {waving=0;guide.arm.rotation.x=0;guide.arm.rotation.z=0;guide.head.rotation.y=0;}
      else {
        const reach=Math.sin(Math.PI*t);
        guide.arm.rotation.x=-1.6*reach;
        guide.arm.rotation.z=.65*reach + Math.sin(t*28)*.22*reach;
        guide.head.rotation.y=.32*reach;
      }
      dirty=true;
    }
    if(movingLead) {
      const t=Math.min(1,(now-movingLead)/410);
      spare.position.y=Math.sin(Math.PI*t)*.15;
      spare.rotation.y=Math.sin(Math.PI*t)*.08;
      if(t===1) movingLead=0;
      dirty=true;
    }
    controls.update();
    if(!dirty) return;
    dirty=false;
    lastDraw=now;
    renderer.render(scene,camera);
    for(const [name,position] of Object.entries(anchors)){
      const element=spots[name];
      ndc.copy(position).project(camera);
      const px=(ndc.x*.5+.5)*width, py=(-ndc.y*.5+.5)*height;
      const visible=ndc.z<1 && px>element.offsetWidth*.53 && px<width-element.offsetWidth*.53 && py>64 && py<height-55;
      element.classList.toggle('placed',visible);
      element.style.visibility=visible?'visible':'hidden';
      if(visible) element.style.transform=`translate(${px-element.offsetWidth/2}px,${py-element.offsetHeight/2}px)`;
    }
  }
  const observer=new ResizeObserver(()=>{
    width=host.clientWidth; height=host.clientHeight;
    if(!width || !height) return;
    camera.aspect=width/height;
    camera.fov=T.MathUtils.clamp(27+Math.max(0,2.04-camera.aspect)*20,27,47);
    camera.updateProjectionMatrix();
    renderer.setSize(width,height,false);
    dirty=true;
  });
  observer.observe(host);
  controls.addEventListener('change',()=>{dirty=true;});
  controls.addEventListener('start',()=>{moving=null;});
  function moveTo(eye,target) {
    if(reducedMotion.matches) {camera.position.copy(eye);controls.target.copy(target); controls.update();dirty=true;return;}
    moving={eye:camera.position.clone(),target:controls.target.clone(),nextEye:eye,nextTarget:target,start:performance.now()};
  }
  function reset(){moveTo(baseEye,baseTarget);}
  function focus(name){
    const pair=views[name];
    if(pair) moveTo(new T.Vector3(...pair[0]),new T.Vector3(...pair[1]));
  }
  function zoom(amount) {
    moving=null;
    const offset=camera.position.clone().sub(controls.target);
    offset.setLength(T.MathUtils.clamp(offset.length()*amount,controls.minDistance,controls.maxDistance));
    camera.position.copy(controls.target).add(offset);
    controls.update();
  }
  function rotate(theta,phi) {
    moving=null;
    const angle=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    angle.theta+=theta;angle.phi+=phi;
    camera.position.setFromSpherical(angle).add(controls.target);
    controls.update();
  }
  host.addEventListener('keydown',event=>{
    const commands={ArrowLeft:()=>rotate(-.12,0),ArrowRight:()=>rotate(.12,0),ArrowUp:()=>rotate(0,-.10),ArrowDown:()=>rotate(0,.10),'+':()=>zoom(.83),'=':()=>zoom(.83),'-':()=>zoom(1.21),Home:reset};
    if(!commands[event.key]) return;
    event.preventDefault();commands[event.key]();
  });

  const raycaster=new T.Raycaster(), pointer=new T.Vector2(), pointers=new Set();
  let down=null;
  const canvas=renderer.domElement;
  canvas.addEventListener('pointerdown',event=>{
    pointers.add(event.pointerId);
    down=pointers.size===1 && event.button===0 ? [event.clientX,event.clientY] : null;
  });
  canvas.addEventListener('pointercancel',event=>{pointers.delete(event.pointerId);down=null;});
  canvas.addEventListener('pointerup',event=>{
    pointers.delete(event.pointerId);
    if(!down || Math.hypot(event.clientX-down[0],event.clientY-down[1])>6) {down=null;return;}
    down=null;
    const rect=canvas.getBoundingClientRect();
    pointer.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);
    raycaster.setFromCamera(pointer,camera);
    const hit=raycaster.intersectObjects(targets,true).find(({object})=>{
      let current=object;
      while(current) {if(!current.visible) return false;current=current.parent;}
      return true;
    });
    if(!hit) return;
    let part=hit.object;
    while(part && !part.userData.action) part=part.parent;
    if(part) onAction(part.userData.action);
  });

  const {g,genCanvas,genTexture,scopeCanvas,scopeTexture}=units;
  let lastState=null;
  function sync(state,acquisition) {
    if(lastState?.connected!==undefined && state.connected!==lastState.connected && !state.connected && !reducedMotion.matches) movingLead=performance.now();
    lead.visible=state.connected;
    spare.visible=!state.connected;
    units.freqDial.rotation.z=1.8-(state.freq-100)/1900*3.6;
    units.ampDial.rotation.z=1.8-(state.amp-.2)/5.8*3.6;
    units.timeDial.rotation.z=-Math.log10(state.timebase)*1.8;
    units.voltsDial.rotation.z=-Math.log10(state.volts)*1.8;
    units.outputKey.material.color.setHex(state.output?0x94ca61:0x707e72);
    units.runKey.material.color.setHex(state.run?0x8cbd68:0xc38367);
    const {width:w,height:h}=genCanvas;
    g.fillStyle='#10211f';g.fillRect(0,0,w,h);
    g.fillStyle='#263c34';g.fillRect(0,0,w,47);
    g.fillStyle=state.output?'#b9e59d':'#c8ae8b';g.font='bold 26px monospace';g.fillText(state.output?'CH1  OUTPUT ON':'CH1  OUTPUT OFF',22,32);
    g.fillStyle='#c7f17f';g.font='bold 68px monospace';g.fillText(state.freq>=1000?`${(state.freq/1000).toFixed(2)} kHz`:`${state.freq} Hz`,20,135);
    g.fillStyle='#95b7a3';g.font='bold 35px monospace';g.fillText(`${state.amp.toFixed(1)} Vpp`,22,213);
    g.fillStyle='#a8d0a7';g.font='bold 27px monospace';g.fillText({sine:'SIN',square:'SQR',triangle:'TRI'}[state.wave],370,211);
    genTexture.needsUpdate=true;
    plot(scopeCanvas,acquisition,true);
    scopeTexture.needsUpdate=true;
    lastState={...state};
    dirty=true;
  }
  function updateTrace(acquisition) {plot(scopeCanvas,acquisition,true);scopeTexture.needsUpdate=true;dirty=true;}
  function wave(){if(!reducedMotion.matches) {waving=performance.now();dirty=true;}}
  requestAnimationFrame(render);
  return {sync,updateTrace,reset,focus,zoom,wave};
}

