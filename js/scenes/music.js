import { el, txt, node, stage, button, burst, sceneButtons, pulse, W, H } from '../ui.js';
import { planet, pluto, booboFull, shadow, lin } from '../art.js';
import { attachGuide } from '../ui.js';
import { instrument, unlockAudio, sfx } from '../audio.js';
import { say } from '../speech.js';
import { state, save } from '../state.js';

// Planet drums: the bigger the planet, the deeper the sound. [name, sound, x, y, radius]
const KIT = [
  ['Jupiter', 'kick', 800, 370, 128], ['Saturn', 'crash', 1130, 250, 84], ['Uranus', 'ride', 470, 250, 72],
  ['Neptune', 'tomLow', 550, 465, 70], ['Earth', 'snare', 1050, 470, 60], ['Venus', 'clap', 300, 420, 57],
  ['Mars', 'tomHigh', 1250, 440, 47], ['Mercury', 'hat', 1410, 330, 38], ['Pluto', 'bell', 1500, 470, 30],
];
const KEYS = ['#ef5350', '#ff8a3d', '#ffca28', '#66bb6a', '#26c6da', '#42a5f5', '#7e57c2', '#ef5350', '#ff8a3d', '#ffca28'];
const WHITE = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16], BLACK = [[0, 1], [1, 3], [3, 6], [4, 8], [5, 10], [7, 13], [8, 15]];

export async function musicScene(run) {
  const s = stage(), defs = el('defs', {}, s);
  const g = el('linearGradient', { id: 'muSky', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  [[0, '#140f3d'], [.6, '#3b2277'], [1, '#7a3b8f']].forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, g));
  el('rect', { width: W, height: H, fill: 'url(#muSky)' }, s);
  for (let i = 0; i < 80; i++) el('circle', { cx: (i * 397) % W, cy: (i * 211) % 580, r: 1 + (i % 3), fill: '#fff', opacity: .3 + (i % 5) * .13, class: i % 7 ? '' : 'twinkle' }, s);
  const pads = {}, fx = el('g', { 'pointer-events': 'none' }, s);
  let rec = null, playing = false;

  const hit = id => { // sound first, then the picture
    const p = pads[id]; unlockAudio(); instrument(p.sound, p.note);
    p.g.classList.remove('hit'); void p.g.getBoundingClientRect(); p.g.classList.add('hit');
    const ring = el('circle', { cx: p.x, cy: p.y, r: p.r, fill: 'none', stroke: p.color, 'stroke-width': 9 }, fx);
    run.anim(450, t => { ring.setAttribute('r', p.r * (1 + t * .7)); ring.setAttribute('opacity', 1 - t); }).then(() => ring.remove()).catch(() => {});
    buddy.inner.classList.remove('hop'); void buddy.inner.getBoundingClientRect(); buddy.inner.classList.add('hop');
  };
  const press = id => { hit(id); if (rec && rec.notes.length < 400) rec.notes.push([id, Math.round(performance.now() - rec.t0)]); };
  const wire = (id, n, p) => {
    pads[id] = { g: n, ...p }; n.classList.add('tap'); n.dataset.pad = id;
    n.addEventListener('pointerdown', e => { e.stopPropagation(); if (!playing) press(id); }); // one listener each: several fingers at once
  };
  KIT.forEach(([name, sound, x, y, r]) => {
    const n = node(s, x, y);
    el('circle', { r: Math.max(r + 14, 62), fill: 'rgba(255,255,255,.07)', stroke: 'rgba(255,255,255,.3)', 'stroke-width': 3 }, n.inner);
    (name === 'Pluto' ? pluto(n.inner, r) : planet(n.inner, name, r));
    wire(name, n.inner, { sound, x, y, r: Math.max(r, 50), color: '#ffe082' });
  });
  const kw = 126, x0 = 240, y0 = 600;
  el('rect', { x: x0 - 18, y: y0 - 22, width: kw * 10 + 36, height: 320, rx: 26, fill: lin('#4a2a6b') }, s);
  WHITE.forEach((semi, i) => {
    const k = el('g', {}, s);
    el('rect', { x: x0 + i * kw + 3, y: y0, width: kw - 6, height: 282, rx: 14, fill: lin('#fdfbff') }, k);
    el('circle', { cx: x0 + (i + .5) * kw, cy: y0 + 226, r: 28, fill: KEYS[i] }, k);
    txt(k, x0 + (i + .5) * kw, y0 + 229, 'CDEFGABCDE'[i], 30, { fill: '#fff', 'font-weight': 700 });
    wire('w' + i, k, { sound: 'piano', note: semi, x: x0 + (i + .5) * kw, y: y0 + 226, r: 34, color: KEYS[i] });
  });
  BLACK.forEach(([i, semi]) => {
    const k = el('g', {}, s), x = x0 + (i + 1) * kw;
    el('rect', { x: x - 37, y: y0 - 4, width: 74, height: 160, rx: 10, fill: lin('#332a44') }, k);
    wire('b' + i, k, { sound: 'piano', note: semi, x, y: y0 + 110, r: 30, color: '#e1bee7' });
  });
  const buddy = node(s, 118, 640); shadow(buddy, 75, 12, { y: 148 }); booboFull(buddy.inner, { s: 1.25 }); attachGuide(buddy.inner);
  sceneButtons(run);

  /* record a song, then play it back */
  const bar = el('g', {}, s);
  const draw = () => {
    bar.innerHTML = '';
    const r = button(bar, 1338, 74, 240, 84, rec ? 'Stop' : 'Record', { icon: rec ? '⏹' : '🔴', size: 32, fill: rec ? '#ffcdd2' : '#fff' });
    r.inner.dataset.rec = 1; if (rec) pulse(r.inner);
    r.inner.addEventListener('pointerdown', e => {
      e.stopPropagation(); if (playing) return; unlockAudio();
      if (!rec) { rec = { t0: performance.now(), notes: [] }; draw(); return; }
      const notes = rec.notes; rec = null;
      if (notes.length) { const t = notes[0][1]; state.song = notes.map(([id, at]) => [id, at - t]); save(); say('What a beautiful song! Press play to hear it!'); }
      draw();
    });
    if (state.song?.length && !rec) {
      const p = button(bar, 1530, 74, 120, 84, '▶', { size: 40, fill: '#c8e6c9', stroke: '#43a047' });
      p.inner.dataset.play = 1;
      p.inner.addEventListener('pointerdown', e => { e.stopPropagation(); if (!playing) replay().catch(() => {}); });
    }
  };
  async function replay() {
    playing = true; unlockAudio();
    try {
      let at = 0;
      for (const [id, t] of state.song) { if (t > at) await run.wait(t - at); at = t; if (pads[id]) hit(id); }
      await run.wait(500); burst(s, 800, 300, 30); sfx.star();
    } finally { playing = false; }
  }
  draw();
  await run.say('Welcome to the Music Room! The planets are drums. The biggest planet makes the deepest sound! Can you find it?');
}
