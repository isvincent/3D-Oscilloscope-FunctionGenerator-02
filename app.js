import { lessons, guideVoice, manuals, quiz } from './lessons.js';
import { defaults, presets, capture, plot, signalAvailable, triggered, waveNames } from './signal.js';
import { createLab } from './scene.js';

const $=id=>document.getElementById(id);
const all=selector=>[...document.querySelectorAll(selector)];
const shapes={
  wave:'<path d="M2 12h3c2.5 0 2.5-7 5-7s2.5 14 5 14 2.5-7 5-7h2"/>',
  squarewave:'<path d="M2 17h4V7h6v10h6V7h4"/>',
  trianglewave:'<path d="m2 16 5-9 5 9 5-9 5 9"/>',
  cube:'<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z M4 7.5l8 4.5 8-4.5M12 12v9"/>',
  book:'<path d="M12 5v15m0-15C9.7 3.6 6.8 3.2 3 4v14c3.8-.8 6.7-.4 9 2 2.3-2.4 5.2-2.8 9-2V4c-3.8-.8-6.7-.4-9 1Z"/>',
  flag:'<path d="M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0"/>',
  volume:'<path d="M3 9v6h4l5 4V5L7 9H3Z M16 9a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/>',
  pause:'<path d="M9 5H6v14h3zm9 0h-3v14h3z"/>',
  layers:'<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  person:'<circle cx="12" cy="8" r="3.5"/><path d="M5 20v-1a7 7 0 0 1 14 0v1"/>',
  message:'<path d="M20 11.5a8 8 0 0 1-8 8c-1.1 0-2.2-.2-3.2-.6L4 21l1.1-4.7A8 8 0 1 1 20 11.5Z M8 11.5h.01m4 0h.01m4 0h.01"/>',
  reset:'<path d="M3 11a9 9 0 1 1 2.5 7M3 5v6h6"/>',
  mouse:'<rect x="6" y="2.5" width="12" height="19" rx="5"/><path d="M12 6v4"/>',
  minus:'<path d="M5 12h14"/>',plus:'<path d="M5 12h14m-7-7v14"/>',
  chevron:'<path d="m9 5 7 7-7 7"/>',
  headphones:'<path d="M3 13v-1a9 9 0 0 1 18 0v1M3 13h4v7H5a2 2 0 0 1-2-2v-5Zm18 0h-4v7h2a2 2 0 0 0 2-2v-5Z"/>',
  sliders:'<path d="M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-5 2v4"/>',
  link:'<path d="M9 15l6-6M7 13l-2 2a3 3 0 0 0 4 4l2-2m2-10 2-2a3 3 0 0 1 4 4l-2 2"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
};
function icon(name) {return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[name] ?? ''}</svg>`;}
for(const element of all('[data-icon]')) element.insertAdjacentHTML('afterbegin',icon(element.dataset.icon));

const state={...defaults};
let acquisition=capture(state,performance.now()), lesson=0, scene;
let toastTimeout, quizIndex=0, quizScore=0;
const indexed=(key,limit)=>{try{return (JSON.parse(localStorage.getItem(key))??[]).filter(number=>Number.isInteger(number)&&number>=0&&number<limit);}catch{return [];}};
const completed=new Set(indexed('waveform-lab-lessons-v1',lessons.length));
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const scrollToPanel=element=>element.scrollIntoView({block:'start',behavior:motion.matches?'instant':'smooth'});
const monitor=$('monitor');
const overlay=$('overlay');
const timeScales=[.1,.2,.5,1,2,5], voltScales=[.2,.5,1,2,5];

function say(message) {
  $('toast').textContent=message;
  $('toast').hidden=false;
  clearTimeout(toastTimeout);
  toastTimeout=setTimeout(()=>$('toast').hidden=true,2900);
}
function toFrequency(hz) {return hz>=1000?`${(hz/1000).toFixed(2)} <em>kHz</em>`:`${hz} <em>Hz</em>`;}
function drawMonitor() {plot(monitor,acquisition);}
new ResizeObserver(()=>{
  const scale=Math.min(2,devicePixelRatio || 1);
  monitor.width=Math.max(1,Math.round(monitor.clientWidth*scale));
  monitor.height=Math.max(1,Math.round(monitor.clientHeight*scale));
  drawMonitor();
}).observe(monitor);

function reflect() {
  for(const name of ['freq','amp','amp2','timebase','volts','phase','ratio','trigger']) $(name).value=state[name];
  $('freq-value').textContent=`${state.freq.toLocaleString('en-US')} Hz`;
  $('amp-value').textContent=`${state.amp.toFixed(1)} Vpp`;
  $('amp2-value').textContent=`${state.amp2.toFixed(1)} Vpp`;
  $('phase-value').textContent=`${state.phase}°`;
  $('trigger-value').textContent=`${state.trigger.toFixed(1)} V`;
  $('output').setAttribute('aria-checked',state.output);
  $('output').querySelector('span').textContent=state.output?'輸出開啟':'輸出關閉';
  $('connect').setAttribute('aria-pressed',state.connected);
  $('connect').innerHTML=icon('link')+(state.connected?'拔除訊號線':'接上訊號線');
  for(const button of all('[data-wave], [data-mode], [data-run], [data-preset]')){
    const data=button.dataset;
    const setting=presets[data.preset];
    const selected=state.wave===data.wave || state.mode===data.mode || String(state.run)===data.run ||
      (setting && state.mode==='xy' && state.wave==='sine' && state.amp===state.amp2 && state.ratio===setting.ratio && state.phase===setting.phase);
    button.setAttribute('aria-pressed',Boolean(selected));
  }

  const available=signalAvailable(acquisition);
  const hasTrigger=triggered(acquisition);
  const status=!state.run?'STOP':!available?'無訊號':acquisition.mode==='xy'?'RUN':hasTrigger?"TRIG’D":'AUTO';
  $('screen-status').innerHTML=`<i class="${!state.run||!available||(!hasTrigger&&state.mode==='time')?'off':''}"></i> ${status}`;
  $('screen-mode').textContent=acquisition.mode==='xy'?'X–Y · 雙通道':'Y–T · 時域';
  $('hud-time').textContent=acquisition.mode==='xy'?'X = CH1 · Y = CH2':`${acquisition.timebase} ms/div`;
  $('hud-v1').textContent=$('hud-v2').textContent=`${acquisition.volts} V/div`;
  $('measure-freq').innerHTML=available?toFrequency(acquisition.freq):'—';
  $('measure-vpp').innerHTML=available?`${acquisition.amp.toFixed(1)} <em>V</em>`:'—';
  $('measure-period').innerHTML=available?`${(1000/acquisition.freq).toFixed(2)} <em>ms</em>`:'—';
  monitor.setAttribute('aria-label',available?`${acquisition.mode==='xy'?'X–Y 李賽氏圖形':'雙通道時域波形'}，CH1 ${waveNames[acquisition.wave]}，${acquisition.freq} 赫茲`:'波形圖，目前無訊號');
  drawMonitor();
  scene?.sync(state,acquisition);
  syncTone();
}
function change(patch) {
  Object.assign(state,patch);
  if(state.run) acquisition=capture(state,performance.now());
  reflect();
}
setInterval(()=>{
  if(!state.run || state.mode!=='time' || triggered(state) || !signalAvailable(state) || motion.matches || document.hidden) return;
  acquisition=capture(state,performance.now());
  drawMonitor();
  scene?.updateTrace(acquisition);
},110);

function autoset() {
  const closest=(values,target)=>values.reduce((best,value)=>Math.abs(value-target)<Math.abs(best-target)?value:best);
  change({run:true,trigger:0,timebase:closest(timeScales,300/state.freq),volts:closest(voltScales,Math.max(state.amp,state.amp2)/4)});
  say('已調整刻度與觸發電位');
}
function applyExample(name) {
  change({...presets[name],amp:2,amp2:2,volts:.5,wave:'sine',mode:'xy',run:true,connected:true,output:true});
}
function nextValue(values,value) {return values[(values.indexOf(value)+1)%values.length];}
function toggleCable(){change({connected:!state.connected});say(state.connected?'已接上 CH1／CH2 訊號線':'已拔除 CH1／CH2 訊號線');}
function toggleOutput(){change({output:!state.output});say(state.output?'已開啟產生器輸出':'已關閉產生器輸出');}
for(const id of ['freq','amp','amp2','phase','trigger','timebase','volts','ratio']) {
  $(id).addEventListener($(id).tagName==='SELECT'?'change':'input',event=>change({[id]:Number(event.target.value)}));
}
for(const button of all('[data-wave]')) button.onclick=()=>change({wave:button.dataset.wave});
for(const button of all('[data-mode]')) button.onclick=()=>change({mode:button.dataset.mode,run:true});
for(const button of all('[data-run]')) button.onclick=()=>change({run:button.dataset.run==='true'});
for(const button of all('[data-preset]')) button.onclick=()=>applyExample(button.dataset.preset);
$('output').onclick=toggleOutput;
$('connect').onclick=toggleCable;
$('autoset').onclick=autoset;
$('reset-instruments').onclick=()=>{change(defaults);say('已恢復儀器的初始設定');};

function handlePart(action) {
  const clicks={
    sine:()=>change({wave:'sine'}),square:()=>change({wave:'square'}),triangle:()=>change({wave:'triangle'}),
    output:toggleOutput,connect:toggleCable,
    frequency:()=>{change({freq:state.freq>=2000?100:state.freq+50});say(`頻率 ${state.freq} Hz`);},
    amplitude:()=>{change({amp:state.amp>=6?.2:Number((state.amp+.2).toFixed(1))});say(`峰對峰值 ${state.amp} Vpp`);},
    timebase:()=>{change({timebase:nextValue(timeScales,state.timebase)});say(`時基 ${state.timebase} ms/div`);},
    volts:()=>{change({volts:nextValue(voltScales,state.volts)});say(`垂直刻度 ${state.volts} V/div`);},
    mode:()=>{change({mode:state.mode==='time'?'xy':'time',run:true});say(state.mode==='xy'?'X–Y 雙通道':'Y–T 時域');},
    run:()=>{change({run:!state.run});say(state.run?'已恢復擷取':'已凍結畫面');},autoset,
  };
  if(clicks[action]) {clicks[action]();return;}
  scene?.focus(action);
  if(action==='instructor') showGuide();
}
try {scene=createLab($('world'),handlePart);}
catch(error) {
  console.error(error);
  $('hotspots').hidden=true;
  $('world-notice').textContent='目前無法顯示 WebGL 3D 場景。你仍可在下方的儀器控制台進行實驗。';
  $('world-notice').hidden=false;
  for(const id of ['reset-camera','zoom-in','zoom-out']) $(id).disabled=true;
}
for(const button of all('[data-focus]')) button.onclick=()=>handlePart(button.dataset.focus);
$('reset-camera').onclick=()=>scene?.reset();
$('zoom-in').onclick=()=>scene?.zoom(.81);
$('zoom-out').onclick=()=>scene?.zoom(1.24);

const player=new Audio();
player.preload='none';
let speaking=null, utterance=null, voiceRevision=0;
function setVoiceControls() {
  const active=speaking!==null;
  $('nav-audio').innerHTML=icon(active?'pause':'volume')+(active?'停止語音':'語音導覽');
  $('nav-audio').setAttribute('aria-pressed',active);
  $('lesson-audio').innerHTML=icon(speaking===lesson?'pause':'volume');
  $('lesson-audio').setAttribute('aria-label',speaking===lesson?'停止教學語音':'播放這一課的語音');
  if($('guide-play')) $('guide-play').innerHTML=icon(speaking===4?'pause':'volume')+(speaking===4?'停止語音':'聽林老師說明');
}
function stopVoice() {
  voiceRevision++;
  player.pause();
  if(utterance) window.speechSynthesis?.cancel();
  utterance=null;
  speaking=null;
  setVoiceControls();
}
function playVoice(index) {
  if(speaking===index) {stopVoice();return;}
  stopVoice();
  speaking=index;
  setVoiceControls();
  const revision=voiceRevision;
  player.src=`assets/guide-${index}.wav`;
  player.play().catch(()=>{
    if(revision!==voiceRevision) return;
    if(!window.speechSynthesis || !window.SpeechSynthesisUtterance) {stopVoice();say('語音無法播放，請參閱畫面上的文字步驟。');return;}
    utterance=new SpeechSynthesisUtterance(index===4?guideVoice:lessons[index].voice);
    utterance.lang='zh-TW';
    utterance.rate=.91;
    utterance.onend=()=>{if(revision===voiceRevision) stopVoice();};
    utterance.onerror=()=>{if(revision===voiceRevision){stopVoice();say('語音無法播放，請參閱畫面上的文字步驟。');}};
    speechSynthesis.speak(utterance);
  });
}
player.addEventListener('ended',stopVoice);
$('lesson-audio').onclick=()=>playVoice(lesson);
$('nav-audio').onclick=()=>speaking===null?playVoice(lesson):stopVoice();

let audioContext,oscillator,gain,tone=false;
function syncTone() {
  if(!gain) return;
  oscillator.type=state.wave;
  oscillator.frequency.setTargetAtTime(state.freq,audioContext.currentTime,.03);
  const level = tone && signalAvailable(state) ? .008 * state.amp : 0;
  gain.gain.setTargetAtTime(level,audioContext.currentTime,.03);
}
$('monitor-sound').onclick=async()=>{
  try {
    if(!audioContext) {
      const AudioEngine=window.AudioContext||window.webkitAudioContext;
      audioContext=new AudioEngine();
      oscillator=audioContext.createOscillator();
      gain=audioContext.createGain();
      gain.gain.value=0;
      oscillator.connect(gain).connect(audioContext.destination);
      oscillator.start();
    }
    await audioContext.resume();
    tone=!tone;
    $('monitor-sound').setAttribute('aria-pressed',tone);
    say(tone?'已開啟 CH1 音訊監聽':'已停止 CH1 音訊監聽');
    syncTone();
  } catch {say('這個瀏覽器目前無法播放訊號音。');}
};

function showLesson(index,reveal=false) {
  if(index!==lesson&&speaking!==null) stopVoice();
  lesson=index;
  const current=lessons[lesson];
  $('lessons').innerHTML=lessons.map((entry,i)=>`<button class="lesson-tab" data-lesson="${i}" ${i===lesson?'aria-current="step"':''}><span class="lesson-number">${String(i+1).padStart(2,'0')}</span><span><strong>${entry.title}</strong><small>${entry.short}</small></span>${completed.has(i)?icon('check'):''}</button>`).join('');
  if(reveal) $('lessons').querySelector(`[data-lesson="${lesson}"]`)?.focus({preventScroll:true});
  $('progress-text').textContent=`${completed.size} / ${lessons.length}`;
  $('progress').setAttribute('aria-valuenow',completed.size);
  $('progress').firstElementChild.style.width=`${100*completed.size/lessons.length}%`;
  $('lesson-index').textContent=`第 ${lesson+1} 課`;
  $('lesson-title').textContent=current.title;
  $('lesson-description').textContent=current.description;
  $('lesson-steps').innerHTML=current.steps.map((step,i)=>`<li><span aria-hidden="true">${i+1}</span>${step}</li>`).join('');
  $('lesson-action').textContent=current.action;
  $('lesson-next').innerHTML=icon('chevron')+(lesson===lessons.length-1?'完成並挑戰':'完成這一課');
  setVoiceControls();
}
$('lessons').onclick=event=>{
  const button=event.target.closest('[data-lesson]');
  if(button) showLesson(Number(button.dataset.lesson),true);
};
$('lesson-action').onclick=()=>{
  const current=lessons[lesson];
  scene?.focus(current.focus);
  if(lesson===3) applyExample('line');
  if(current.controls) scrollToPanel($(current.controls));
  else scrollToPanel($('viewer'));
};
$('lesson-next').onclick=()=>{
  completed.add(lesson);
  try {localStorage.setItem('waveform-lab-lessons-v1',JSON.stringify([...completed]));}catch{}
  if(lesson+1<lessons.length) {showLesson(lesson+1);say('已記錄課程進度');}
  else {showLesson(lesson);openChallenge();}
};

function openDialog(title,html) {
  $('overlay-title').textContent=title;
  $('overlay-content').innerHTML=html;
  if(!overlay.open) overlay.showModal();
}
function showGuide(){
  scene?.wave();
  openDialog('林老師 · 實驗室導覽',`<p>${guideVoice}</p><div class="dialog-actions"><button id="guide-play" class="primary"></button><button id="guide-close" class="outline">回到實驗桌</button></div>`);
  $('guide-play').onclick=()=>{scene?.wave();playVoice(4);};
  $('guide-close').onclick=()=>overlay.close();
  setVoiceControls();
}
function showManual(){
  openDialog('儀器操作手冊',`<dl>${manuals.map(([heading,copy])=>`<dt>${heading}</dt><dd>${copy}</dd>`).join('')}</dl><button id="manual-controls" class="primary">前往儀器控制台</button>`);
  $('manual-controls').onclick=()=>{overlay.close();scrollToPanel($('controls'));};
}
function openChallenge(){quizIndex=0;quizScore=0;showQuestion();}
function showQuestion(){
  if(quizIndex===quiz.length){
    openDialog('實驗挑戰完成',`<p>你答對了 ${quizScore} / ${quiz.length} 題。可回到實驗桌驗證每一題，也可以重新作答。</p><div class="dialog-actions"><button id="quiz-retry" class="primary">再做一次</button><button id="quiz-close" class="outline">回到實驗桌</button></div>`);
    $('quiz-retry').onclick=openChallenge;
    $('quiz-close').onclick=()=>overlay.close();
    return;
  }
  const question=quiz[quizIndex];
  openDialog(`實驗挑戰 · ${quizIndex+1} / ${quiz.length}`,`<p>${question.question}</p><div class="answers">${question.answers.map((answer,i)=>`<button class="outline" data-answer="${i}">${answer}</button>`).join('')}</div><p id="quiz-feedback" role="status" hidden></p><button id="quiz-next" class="primary" hidden>${quizIndex+1===quiz.length?'看結果':'下一題'}</button>`);
  for(const button of all('[data-answer]')) button.onclick=()=>{
    const correct=Number(button.dataset.answer)===question.correct;
    if(correct) quizScore++;
    for(const answer of all('[data-answer]')) {answer.disabled=true;if(Number(answer.dataset.answer)===question.correct) answer.classList.add('correct');}
    if(!correct) button.classList.add('incorrect');
    $('quiz-feedback').textContent=(correct?'答對了。':'再看一次計算。')+question.explanation;
    $('quiz-feedback').hidden=false;
    $('quiz-next').hidden=false;
    $('quiz-next').focus();
  };
  $('quiz-next').onclick=()=>{quizIndex++;showQuestion();};
}
$('guide').onclick=()=>handlePart('instructor');
$('close-overlay').onclick=()=>overlay.close();
overlay.addEventListener('click',event=>{if(event.target===overlay) overlay.close();});
for(const button of all('[data-view]')) button.onclick=()=>{
  const target=button.dataset.view;
  if(target==='manual') showManual();
  else if(target==='challenge') openChallenge();
  else {if(overlay.open) overlay.close();window.scrollTo({top:0,behavior:motion.matches?'instant':'smooth'});}
};

showLesson(0);
reflect();

