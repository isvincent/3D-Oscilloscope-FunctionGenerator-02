export const defaults = Object.freeze({wave:'sine', freq:1000, amp:2, amp2:2, timebase:.2, volts:.5, trigger:0, ratio:1, phase:90, mode:'time', run:true, connected:true, output:true});
export const waveNames = {sine:'正弦波',square:'方波',triangle:'三角波'};
export const presets = {
  line:{ratio:1,phase:0}, circle:{ratio:1,phase:90}, eight:{ratio:2,phase:0},
};
const tau = 2 * Math.PI;

export function signalAvailable(state) {
  return state.connected && state.output;
}

export function triggered(state) {
  return signalAvailable(state) && Math.abs(state.trigger) < state.amp / 2;
}

function waveform(type, radians) {
  if (type === 'square') return Math.sin(radians) >= 0 ? 1 : -1;
  if (type === 'triangle') return (2 / Math.PI) * Math.asin(Math.sin(radians));
  return Math.sin(radians);
}

function startPhase(state, time) {
  if (!triggered(state)) return (time / 720) % tau;
  const level = state.trigger / (state.amp / 2);
  if (state.wave === 'triangle') return level * Math.PI / 2;
  if (state.wave === 'square') return 0;
  return Math.asin(level);
}

export function capture(state, now) {
  return {...state, offset:startPhase(state, now)};
}

export function plot(canvas, state, compact = false) {
  const ctx = canvas.getContext('2d');
  const {width,height} = canvas;
  const xy = state.mode === 'xy';
  const centerX = width / 2, centerY = height / 2;
  const yStep = height / 8;
  const xStep = xy ? yStep : width / 10;
  ctx.fillStyle = '#10201d';
  ctx.fillRect(0,0,width,height);
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#30443c';
  ctx.beginPath();
  for (let x = centerX % xStep; x < width; x += xStep) { ctx.moveTo(x,0); ctx.lineTo(x,height); }
  for (let y = yStep; y < height; y += yStep) { ctx.moveTo(0,y); ctx.lineTo(width,y); }
  ctx.stroke();
  ctx.strokeStyle = '#597163';
  ctx.beginPath();
  ctx.moveTo(centerX,0); ctx.lineTo(centerX,height);
  ctx.moveTo(0,centerY); ctx.lineTo(width,centerY);
  ctx.stroke();

  const yScale = yStep / state.volts, xScale = xStep / state.volts;
  const phase2 = state.phase / 360 * tau;
  const available = signalAvailable(state);
  const xSignal = phase => available ? waveform(state.wave, phase) * state.amp / 2 : 0;
  const ySignal = phase => available ? Math.sin(phase * state.ratio + phase2) * state.amp2 / 2 : 0;

  function trace(color, pointAt, count) {
    ctx.beginPath();
    for (let n = 0; n <= count; n++) {
      const [x,y] = pointAt(n / count);
      if (n === 0) ctx.moveTo(x,y);
      else ctx.lineTo(x,y);
    }
    ctx.lineWidth = compact ? 2.4 : 2.7;
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = compact ? 4 : 8;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  if (xy && available) {
    const cycles = state.ratio === 1.5 ? 2 : state.ratio < 1 ? 3 : 1;
    trace('#93efc8', u => [centerX + xSignal(u * tau * cycles) * xScale,centerY - ySignal(u * tau * cycles) * yScale], 720);
    return;
  }
  if (xy) return;

  const length = (state.timebase * 10 / 1000) * state.freq * tau;
  if (available) trace('#72d9ee', u => [u * width, centerY - ySignal(u * length + state.offset) * yScale], 600);
  trace('#f2d56e', u => [u * width, centerY - xSignal(u * length + state.offset) * yScale], 600);
  const levelY = centerY - state.trigger * yScale;
  if (levelY >= 0 && levelY <= height) {
    ctx.beginPath(); ctx.moveTo(width,levelY - 6); ctx.lineTo(width - 9,levelY); ctx.lineTo(width,levelY + 6);
    ctx.fillStyle = '#ef9d70'; ctx.fill();
  }
}
