import { el, txt, node, stage, ask, burst, button, wrapText, pulse, svgPoint, sceneButtons, W, H } from '../ui.js';
import { planet, pluto, PLANETS, booboHead, mailbox, homeHouse, tree, cloud, flower, shadow, heartPath, lin, C } from '../art.js';
import { guide } from './common.js';
import { sfx, unlockAudio } from '../audio.js';
import { say, hush } from '../speech.js';
import { state, save, shuffle } from '../state.js';
import { ease } from '../run.js';
import { loadLetters } from '../letters.js';

const drawWorld = (g, name, r) => name === 'Pluto' ? pluto(g, r) : planet(g, name, r);
const TRIP = {
  Mars: { from: 'Your dad sent you a message from Mars!', find: 'Can you find the red planet?', others: ['Neptune', 'Earth'], land: 'We made it to Mars, the red planet!' },
  Pluto: { from: 'Your dad sent you a message from Pluto!', find: 'Can you find the dwarf planet with a heart on it?', others: ['Mercury', 'Venus'], land: 'We made it to Pluto, the dwarf planet with a heart!' },
  Saturn: { from: 'Your dad sent you a message from Saturn!', find: 'Can you find the planet with the big bright rings?', others: ['Jupiter', 'Neptune'], land: 'We made it to Saturn! We have to float, because Saturn has no hard ground.' },
};
function vgrad(s, id, stops) {
  const g = el('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, el('defs', {}, s));
  stops.forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, g));
  return `url(#${id})`;
}
function stars(p, n = 90, maxY = H) {
  for (let i = 0; i < n; i++) el('circle', { cx: (i * 397) % W, cy: (i * 211) % maxY, r: 1 + (i % 3), fill: '#fff', opacity: .35 + (i % 5) * .13, class: i % 6 ? '' : 'twinkle' }, p);
}
function envelope(p, name, isNew) {
  el('rect', { x: -120, y: -80, width: 240, height: 160, rx: 14, fill: lin('#fff3d6'), stroke: '#e6c27a', 'stroke-width': 5 }, p);
  el('path', { d: 'M-116 -74 L0 18 L116 -74', fill: 'none', stroke: '#e6c27a', 'stroke-width': 5, 'stroke-linejoin': 'round' }, p);
  el('path', { d: heartPath(0, 14, 24), fill: lin('#ff4f81') }, p);
  const st = el('g', { transform: 'translate(78 44)' }, p);
  el('rect', { x: -33, y: -28, width: 66, height: 56, rx: 4, fill: '#1c2350', stroke: '#fff', 'stroke-width': 3 }, st);
  drawWorld(st, name, name === 'Saturn' ? 12 : 18);
  if (isNew) { el('circle', { cx: -112, cy: -74, r: 24, fill: '#ff4081', stroke: '#fff', 'stroke-width': 4 }, p); txt(p, -112, -72, '!', 32, { fill: '#fff', 'font-weight': 700 }); }
}

/** a full-screen clip over the game (the letter's own video, or a Booboo cartoon before it) */
function playVideo(run, src) {
  return new Promise(res => {
    hush();
    const box = document.createElement('div'); box.className = 'clip';
    const v = document.createElement('video'); v.src = src; v.playsInline = true; v.controls = true;
    const x = document.createElement('button'); x.textContent = '✕'; x.setAttribute('aria-label', 'Close video');
    box.append(v, x); document.body.append(box);
    const done = () => { clearInterval(t); v.pause(); box.remove(); res(); };
    const t = setInterval(() => { if (!run.alive) done(); }, 300);
    v.onended = v.onerror = x.onclick = done;
    v.play().catch(() => {}); // blocked autoplay: the controls are there to press
  }).then(() => run.check());
}
/** Dad's own recorded voice, if the letter has one */
function playAudio(run, src) {
  return new Promise(res => {
    hush();
    const a = new Audio(src);
    const done = () => { clearInterval(t); a.pause(); res(); };
    const t = setInterval(() => { if (!run.alive) done(); }, 200);
    a.onended = a.onerror = done; a.play().catch(done);
  }).then(() => run.check());
}

export async function mailboxScene(run) {
  const s = stage(), pack = await loadLetters();
  run.check();
  el('rect', { width: W, height: H, fill: vgrad(s, 'mbSky', [[0, '#7cc8ff'], [.6, '#ffe3f0'], [1, '#fff3d9']]) }, s);
  cloud(s, { x: 420, y: 130, s: .8 }); cloud(s, { x: 1180, y: 100, s: .6 });
  el('path', { d: 'M0 610 Q420 500 860 590 T1600 560 V900 H0Z', fill: lin('#93cf72') }, s);
  el('path', { d: 'M0 700 Q500 640 960 700 T1600 670 V900 H0Z', fill: lin('#7fc25c') }, s);
  tree(s, 95, 690, 2.1); tree(s, 1500, 640, 1.8);
  const h = el('g', { transform: 'translate(330 700) scale(1.9)' }, s); shadow(h, 105); homeHouse(h);
  [[560, 790], [250, 830], [1130, 830], [1330, 780]].forEach(([x, y], i) => flower(s, x, y, ['#ff80ab', '#ffd54f', '#ce93d8', '#ff8a65'][i]));
  const mb = node(s, 640, 770); shadow(mb, 110); let box = mailbox(mb.inner, { s: 1.5 });
  mb.inner.classList.add('tap'); pulse(mb.inner);
  guide(s); sceneButtons(run);
  let more = false;
  const opened = run.tap(mb.inner);
  run.say("You've got mail! Tap the mailbox to open it!").catch(() => {});
  await opened;
  unlockAudio(); sfx.chime(); pulse(mb.inner, false); box.remove(); mailbox(mb.inner, { s: 1.5, flag: false, open: true });
  const L = el('g', {}, s), list = pack.letters;
  const cols = Math.min(list.length, 4);
  const env = list.map((l, i) => {
    const n = node(L, 600, 640, 'tap'), row = Math.floor(i / 4);
    envelope(n.inner, l.planet, !(state.read || []).includes(l.id));
    n.to = [800 + (i % 4 - (cols - 1) / 2) * 290, 250 + row * 190];
    return n;
  });
  const picked = run.tapAny(env.map(n => n.inner));
  run.anim(800, t => env.forEach(n => n.moveTo(600 + (n.to[0] - 600) * t, 640 + (n.to[1] - 640) * t, .3 + .7 * t)), ease.back).catch(() => {});
  run.say(list.length > 1 ? 'Letters for you! Which one shall we open?' : 'A letter for you! Tap it to open it!').catch(() => {});
  const letter = list[await picked];
  sfx.whoosh(); L.remove(); more = list.length > 1;
  await openLetter(run, pack, letter, more);
}

async function openLetter(run, pack, letter, more) {
  const trip = TRIP[letter.planet];
  // her name is only in the family's own pack, so the device's voice says it
  if (pack.child) await run.say(`Hi ${pack.child}!`, { device: true });
  await run.say(trip.from);
  if (letter.intro) await playVideo(run, letter.intro);
  await run.say("Let's fly there in our rocket!");
  await fly(run, letter.planet, trip);
  await arrive(run, pack, letter, trip, more);
}

async function fly(run, name, trip) {
  const s = stage(); s.innerHTML = '';
  el('rect', { width: W, height: H, fill: vgrad(s, 'flySky', [[0, '#0b1038'], [1, '#2a1a5e']]) }, s);
  const sky = el('g', {}, s); stars(sky);
  const world = el('g', {}, s);
  sceneButtons(run);
  await ask(run, {
    prompt: trip.find, y: 320, tileW: 330, tileH: 300, gap: 50,
    options: shuffle([name, ...trip.others]).map(n => ({
      correct: n === name, bg: '#1c2350', stroke: '#7986cb', why: `That one is ${n}. Look again!`,
      draw: g => drawWorld(g, n, n === 'Saturn' ? 66 : 100),
    })),
  });
  const big = node(world, 1250, 380); drawWorld(big.inner, name, 100); big.moveTo(1250, 380, .2);
  const r = node(s, 260, 640), g = el('g', { transform: 'rotate(62) scale(.8)' }, r.inner);
  const flame = el('path', { d: 'M-24 96 Q0 200 24 96Z', fill: '#ff9800', class: 'flicker' }, g);
  el('path', { d: 'M0 -170 C48 -120 48 0 40 90 L-40 90 C-48 0 -48 -120 0 -170Z', fill: lin('#f4f7ff'), stroke: '#b0bec5', 'stroke-width': 5 }, g);
  el('path', { d: 'M0 -170 C24 -145 36 -120 40 -100 L-40 -100 C-36 -120 -24 -145 0 -170Z M-40 30 L-80 110 L-40 86Z M40 30 L80 110 L40 86Z', fill: lin(C.car) }, g);
  el('circle', { cx: 0, cy: -34, r: 36, fill: '#81d4fa', stroke: '#b0bec5', 'stroke-width': 5 }, g);
  booboHead(g, { y: -32, s: .5 });
  sfx.launch(); run.say('Hold on tight! Here we go!').catch(() => {});
  await run.anim(3600, t => {
    sky.setAttribute('transform', `translate(${-t * 260} 0) scale(${1 + t * .25})`);
    big.moveTo(1250 - 200 * t, 380 + 30 * t, .2 + 3.2 * t * t);
    r.moveTo(260 + 720 * t, 640 - 230 * t + Math.sin(t * 40) * 5, 1 - .75 * t);
  });
}

function ground(s, name) {
  if (name === 'Mars') {
    el('rect', { width: W, height: H, fill: vgrad(s, 'wSky', [[0, '#8f5a49'], [.55, '#d99b72'], [1, '#f2c79b']]) }, s);
    el('circle', { cx: 1330, cy: 150, r: 70, fill: '#dfeaff', opacity: .25 }, s); el('circle', { cx: 1330, cy: 150, r: 34, fill: '#f4f8ff' }, s);
    el('path', { d: 'M0 590 L190 470 L330 560 L520 430 L760 585 L1000 480 L1240 575 L1420 455 L1600 550 V900 H0Z', fill: lin('#a8553a') }, s);
    el('path', { d: 'M0 690 Q380 600 800 680 T1600 650 V900 H0Z', fill: lin('#c4633f') }, s);
    [[130, 760, 90], [1080, 835, 110], [560, 850, 70]].forEach(([x, y, r]) => { el('ellipse', { cx: x, cy: y, rx: r, ry: r * .26, fill: '#8d4029' }, s); el('ellipse', { cx: x, cy: y + 5, rx: r * .82, ry: r * .17, fill: '#a34e33' }, s); });
  } else if (name === 'Pluto') {
    el('rect', { width: W, height: H, fill: vgrad(s, 'wSky', [[0, '#05071c'], [.6, '#122456'], [.75, '#5d8fd0'], [1, '#bcd9f5']]) }, s); stars(s, 90, 520);
    el('circle', { cx: 1370, cy: 190, r: 74, fill: lin('#9a928c') }, s); el('ellipse', { cx: 1370, cy: 128, rx: 34, ry: 12, fill: '#8a5a4a', opacity: .7 }, s); // Charon, with its reddish cap
    el('path', { d: 'M0 610 L160 500 L300 600 L450 480 L640 610 L900 540 L1130 610 L1330 490 L1600 600 V900 H0Z', fill: lin('#a89a92') }, s);
    el('path', { d: 'M0 690 Q420 630 820 680 T1600 660 V900 H0Z', fill: lin('#f2e3d3') }, s);
  } else {
    el('rect', { width: W, height: H, fill: vgrad(s, 'wSky', [[0, '#1b1a45'], [.45, '#b98a55'], [1, '#f6dfa6']]) }, s); stars(s, 60, 300);
    ['#e9d3a0', '#c9a86d', '#f5e6bf', '#b8965c'].forEach((c, i) => el('path', { d: `M-60 ${430 - i * 26} Q800 ${-190 - i * 26} 1660 ${330 - i * 26}`, fill: 'none', stroke: c, 'stroke-width': 17, opacity: .8 }, s));
    ['#e2bd7a', '#edcf94', '#f7e3b5'].forEach((c, i) => el('path', { d: `M0 ${640 + i * 85} q200 -70 400 0 t400 0 t400 0 t400 0 V900 H0Z`, fill: lin(c) }, s));
  }
}

async function arrive(run, pack, letter, trip, more) {
  const s = stage(); s.innerHTML = '';
  ground(s, letter.planet);
  const sky = el('g', { 'pointer-events': 'none' }, s);
  guide(s);
  const flash = el('rect', { width: W, height: H, fill: '#fff', 'pointer-events': 'none' }, s);
  run.anim(700, t => flash.setAttribute('opacity', 1 - t)).then(() => flash.remove()).catch(() => {});
  sfx.star();
  sceneButtons(run);
  await run.say(trip.land);

  /* the letter: a photo beside big words, so a grown-up can read it aloud too */
  const card = node(s, 780, 440), g = card.inner; g.classList.add('pop-in');
  el('rect', { x: -620, y: -300, width: 1240, height: 600, rx: 40, fill: '#fffaf0', stroke: '#ff8fb0', 'stroke-width': 10 }, g);
  const pic = !!letter.photo, tx = pic ? 300 : 0;
  if (pic) {
    const cp = el('clipPath', { id: 'photoClip' }, el('defs', {}, g)); el('rect', { x: -580, y: -220, width: 550, height: 440, rx: 26 }, cp);
    el('image', { href: letter.photo, x: -580, y: -220, width: 550, height: 440, preserveAspectRatio: 'xMidYMid slice', 'clip-path': 'url(#photoClip)' }, g);
    el('rect', { x: -580, y: -220, width: 550, height: 440, rx: 26, fill: 'none', stroke: '#ffb3c8', 'stroke-width': 8 }, g);
  } else drawWorld(el('g', { transform: 'translate(0 -190)' }, g), letter.planet, letter.planet === 'Saturn' ? 38 : 56);
  const words = letter.text.join(' '), size = words.length > 230 ? 27 : words.length > 150 ? 32 : 40;
  wrapText(g, tx, pic ? -50 : 0, words, size, Math.floor((pic ? 560 : 1000) / (size * .52)), { fill: '#5d3a6a', 'font-weight': 600 });
  const again = button(g, tx - 145, 225, 250, 84, 'Again', { icon: '🔊', size: 32, fill: '#e1f5fe', stroke: '#81d4fa' });
  const next = button(g, tx + 145, 225, 250, 84, 'Hearts', { icon: '💗', size: 32, fill: '#ffe0ec', stroke: '#ff8fb0' });
  state.read = [...new Set([...(state.read || []), letter.id])]; save();
  let turn = 0;
  const read = async () => {
    const mine = ++turn;
    if (letter.video) await playVideo(run, letter.video);
    else if (letter.audio) await playAudio(run, letter.audio);
    else for (const line of letter.text) { if (mine !== turn) return; await run.say(line, { device: true }); }
    if (mine === turn) pulse(next.inner);
  };
  read().catch(() => {});
  for (;;) { const i = await run.tapAny([again.inner, next.inner]); sfx.tap(); if (i) break; read().catch(() => {}); }
  turn++; hush(); card.remove();
  await hearts(run, s, sky, more);
}

/** Every tap sends a heart up; each becomes a star, and twenty of them draw one giant heart in the sky. */
async function hearts(run, s, sky, more) {
  const N = 20, spots = Array.from({ length: N }, (_, i) => {
    const a = i / N * Math.PI * 2;
    return [800 + 16 * Math.sin(a) ** 3 * 17, 345 - (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 13];
  });
  let n = 0, landed = 0, full;
  const complete = new Promise(r => full = r);
  const count = txt(s, 800, 345, '', 130, { fill: '#fff', 'font-weight': 700, 'pointer-events': 'none', stroke: '#b03060', 'stroke-width': 6, 'paint-order': 'stroke' });
  const pad = el('rect', { width: W, height: H, fill: 'transparent', class: 'tap', 'data-hearts': 1 }, s);
  const colors = ['#ff4f81', '#ff80ab', '#ffd54f', '#ce93d8', '#80deea'];
  const send = (x, y) => {
    const i = n++, star = i < N, to = star ? spots[i] : [x + Math.sin(i * 2) * 200, -80];
    const h = node(s, x, y); h.setAttribute('pointer-events', 'none');
    el('path', { d: heartPath(0, 0, 40), fill: lin(colors[i % colors.length]), stroke: '#fff', 'stroke-width': 3 }, h.inner);
    sfx.pop(); count.textContent = String(n);
    if (n % 5 === 0 && n <= 100) say(`${n}!`);
    run.anim(1500, t => h.moveTo(x + (to[0] - x) * t + Math.sin(t * 9) * 26 * (1 - t), y + (to[1] - y) * t, 1.2 - (star ? .75 : .4) * t), ease.out).then(() => {
      h.remove();
      if (!star) return;
      el('path', { d: heartPath(to[0], to[1], 17), fill: '#fff6c9', stroke: '#ff80ab', 'stroke-width': 3, class: 'twinkle' }, sky);
      if (++landed === N) full();
    }).catch(() => {});
  };
  pad.addEventListener('pointerdown', e => { const p = svgPoint(e); send(p.x, p.y); });
  sceneButtons(run); // above the tapping area
  await run.say('Tap to send hearts up to the sky for Dad!');
  await complete; run.check();
  sfx.star(); burst(s, 800, 345, 40);
  await run.say('You made a giant heart in the sky! Dad loves you so much!');
  const b = [button(s, more ? 620 : 800, 640, 320, 110, 'Town', { icon: '🏠', fill: '#fce4ec', stroke: '#f48fb1' })];
  if (more) b.push(button(s, 980, 640, 320, 110, 'Letters', { icon: '💌', fill: '#fff3d6', stroke: '#ffca28' }));
  const { go } = await import('../nav.js');
  const i = await run.tapAny(b.map(x => x.inner)); sfx.tap(); go(i ? 'mailbox' : 'town');
}
