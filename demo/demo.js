import { AuraGlow, colorAt, DEFAULTS, NIGHT, PALETTES } from '../dist/index.js';
import { ending } from './end.js';

const $ = (id) => document.getElementById(id);
const hold = (n, low, high) => Math.min(high, Math.max(low, n));
const phone = matchMedia('(max-width: 700px)');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const FRAMES = 90; // one turn of the colours: 3 seconds of the original, at 30 frames a second

/* ---- Fonts ---- */
const LAST_RESORT = '"Helvetica Neue", Arimo, Helvetica, "SF Arabic", "Geeza Pro", Arial, sans-serif';
const font = (family, weight, tracking = -20, style = 'normal') => ({ font: `"${family}", ${LAST_RESORT}`, weight, style, tracking });
const FONTS = {
  grotesk: ['Host Grotesk', font('Host Grotesk', 700, -50)],
  helvetica: ['Helvetica Neue', { font: LAST_RESORT, weight: 500, style: 'normal', tracking: -50 }],
  serif: ['Instrument Serif', font('Instrument Serif', 400, -20, 'italic')],
  lalezar: ['Lalezar', font('Lalezar', 400, 0)],
  unbounded: ['Unbounded', font('Unbounded', 700, -30)],
  rozha: ['Rozha One', font('Rozha One', 400, 0)],
  mono: ['JetBrains Mono', font('JetBrains Mono', 700, -40)],
  script: ['Pacifico', font('Pacifico', 400, 0)],
};

/* ---- Shapes, drawn for this page ---- */
/** A button cut into panels, like the one in the original video. */
function pill(pen, w, h) {
  const width = Math.min(w * 0.76, h * 1.9), height = width * 0.27, gap = width * 0.022;
  const [x, y, part] = [(w - width) / 2, (h - height) / 2, (width - gap * 4) / 5];
  pen.beginPath(); pen.roundRect(x, y, width, height, height / 2); pen.clip();
  for (let i = 0; i < 5; i++) pen.fillRect(x + i * (part + gap), y, part, height);
}
const petals = [0, 45, 90, 135, 180, 225, 270, 315].map((a) => { const r = (a * Math.PI) / 180, [x, y] = [50 + 27 * Math.cos(r), 50 + 27 * Math.sin(r)]; return `M${x + 15} ${y}A15 15 0 1 1 ${x - 15} ${y}A15 15 0 1 1 ${x + 15} ${y}Z`; });
const flower = { path: [...petals, 'M76 50A26 26 0 1 1 24 50A26 26 0 1 1 76 50Z'].join(''), box: [8, 8, 84, 84] };
const bolt = { path: 'M60 4 16 56a3 3 0 0 0 2.3 5H44l-7 33a3 3 0 0 0 5.3 2.4L86 44a3 3 0 0 0-2.3-5H57l8.6-32A3 3 0 0 0 60 4Z', box: [12, 2, 78, 97] };

/* ---- The stops on the ruler. `day` is false for a dark picture ---- */
const words = (text, id) => ({ text, ...FONTS[id][1] });
const scenes = [
  { id: 'word', name: 'Word', short: 'Aa', say: 'Aura', text: 'Aura', font: 'grotesk', fit: 0.8 },
  { id: 'mark', name: 'Mark', short: '✱', say: 'A flower', shape: flower, fit: 0.78 },
  { id: 'button', name: 'Button', short: '▬', say: 'A button cut into five panels', shape: pill },
  { id: 'curtain', name: 'Curtain', short: '⫴', say: 'A curtain of flames', shape: { stripes: 7 } },
  { id: 'arabic', name: 'Arabic', short: 'ن', lang: 'ar', say: 'نور', text: 'نور', font: 'lalezar', fit: 0.76, look: { palette: PALETTES.sea } },
  { id: 'night', name: 'Night', short: '☾', say: 'A bolt of lightning with a glow around it', shape: bolt, day: false, look: { ...NIGHT, fit: 0.6 } },
  { id: 'number', name: 'Number', short: '5', say: '5', text: '5', font: 'grotesk', fit: 0.78, look: { palette: PALETTES.rose } },
  { id: 'yours', name: 'Yours', short: '+', say: 'You', text: 'You', font: 'unbounded', fit: 0.78, look: { palette: PALETTES.violet } },
];
const YOURS = scenes.length - 1;
/** The look of a stop before anybody changes it. */
const plain = (one) => ({ ...DEFAULTS, ...one.look, fit: one.fit ?? one.look?.fit ?? DEFAULTS.fit });
const tracking = (one) => one.tracking ?? FONTS[one.font][1].tracking;

/* ---- What a visitor changes is kept in this browser ---- */
const KEY = 'aura-glow-demo-2';
const NUMBERS = Object.keys(DEFAULTS).filter((k) => k !== 'palette');
let saved = {};
try {
  const old = JSON.parse(localStorage.getItem('aura-glow-demo-1')); // from before the film grain: everything but the grain still counts
  for (const look of Object.values(old?.looks ?? {})) delete look.grain;
  saved = JSON.parse(localStorage.getItem(KEY)) ?? old ?? {};
} catch { /* private window */ }
for (const one of scenes) {
  one.first = one.font;
  one.now = plain(one);
  const kept = saved.looks?.[one.id] ?? {};
  for (const k of NUMBERS) if (Number.isFinite(kept[k])) one.now[k] = kept[k];
  if (Array.isArray(kept.palette) && kept.palette.every((s) => Array.isArray(s) && Number.isFinite(s[0]) && /^#[0-9a-f]{6}$/i.test(s[1])) && kept.palette.length > 1) one.now.palette = kept.palette;
  if (one.font && kept.font in FONTS) { one.font = kept.font; one.tracking = kept.tracking; }
}
if (typeof saved.text === 'string' && saved.text) scenes[YOURS].text = saved.text;
const save = () => {
  const looks = Object.fromEntries(scenes.map((one) => [one.id, { ...one.now, font: one.font === 'own' ? one.first : one.font, tracking: one.tracking }]));
  try { localStorage.setItem(KEY, JSON.stringify({ looks, text: scenes[YOURS].text })); } catch { /* private window */ }
};
const shapeOf = (one) => one.picture ?? one.shape ?? { ...words(one.text, one.font), tracking: tracking(one) };
const fitting = (one) => (phone.matches ? Math.min(0.88, one.now.fit * 1.1) : one.now.fit);

let aura;
try { aura = new AuraGlow($('stage'), { ...scenes[0].now, fit: fitting(scenes[0]), shape: shapeOf(scenes[0]) }); } catch (error) {
  document.body.classList.remove('loading');
  $('note').textContent = 'This effect needs WebGL2, and this browser does not have it.';
  throw error;
}

/* ---- Where we are: every stop is one turn of the colours. 0 is its start, 1 the start of the next stop ---- */
let head = 0;
let scene = 0;
let slow = false;
let paused = calm.matches;

function choose(i) {
  if (i === scene) return;
  scene = i;
  wear();
  marks();
  sync();
}
/** Dress the stage for the stop we are at. */
function wear() {
  const one = scenes[scene];
  document.body.classList.toggle('day', one.day !== false);
  aura.set({ ...one.now, fit: fitting(one), shape: shapeOf(one) });
  $('stage').setAttribute('aria-label', one.text ?? one.say);
  if (one.lang) $('stage').setAttribute('lang', one.lang); else $('stage').removeAttribute('lang');
}
const credit = () => { $('note').textContent = phone.matches ? '@editbymmh' : 'Original effect: @editbymmh'; };
function marks() { [...$('nav').children].forEach((b, j) => (j === scene ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))); }
/** Everything around the picture follows it: the ruler, the counter and the light in the room. */
function place() {
  const frame = Math.floor((head - scene) * FRAMES + 1e-6) + 1;
  $('scrub').value = head * FRAMES;
  $('scrub').setAttribute('aria-valuetext', `${scenes[scene].name}, frame ${frame} of ${FRAMES}`);
  $('frame').textContent = `Frame ${frame} of ${FRAMES}`;
  drawRuler();
  light();
}
/** Draw any place on the ruler. */
function move(to) {
  head = hold(to, 0, scenes.length - 1e-6);
  choose(Math.floor(head));
  aura.render((head - scene) * Math.abs(scenes[scene].now.turn || 3));
  place();
}

/* ---- On your site aura.play() is all you need. Here one clock moves the picture and the ruler together ---- */
let clock = 0;
let before = 0;
let aim = null; // where scrolling wants to go
function tick(now) {
  clock = 0;
  if (document.hidden || end.open) { before = 0; return; }
  const seconds = before ? Math.min(0.1, (now - before) / 1000) : 0;
  before = now;
  if (aim !== null) {
    move(Math.abs(aim - head) < 5e-4 ? aim : head + (aim - head) * 0.18);
  } else if (!paused) {
    const turn = Math.abs(scenes[scene].now.turn || 3);
    const at = head - scene + (seconds / turn) * (slow ? 0.2 : 1);
    move(scene + (at % 1)); // round and round in the same stop
  }
  if (aim !== null || !paused) wake();
}
function wake() { if (!clock) clock = requestAnimationFrame(tick); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
function hush(on) { paused = on; $('pause').textContent = on ? 'Play' : 'Pause'; $('pause').setAttribute('aria-pressed', on); before = 0; if (!on) wake(); }
function go(i) { aim = null; clearTimeout(idle); $('hover').classList.remove('on'); move(i); before = 0; wake(); }
const next = () => go((scene + 1) % scenes.length);

/* ---- Scrolling and swiping move along the ruler. Let go, and the colours run on by themselves ---- */
let idle = 0;
function pull(to) {
  const goal = hold(to, 0, scenes.length - 1e-6);
  if (calm.matches) { if (Math.abs(goal - head) > 0.15) move(hold(scene + Math.sign(goal - head), 0, scenes.length - 1)); return; }
  aim = goal;
  wake();
}
const release = () => { aim = null; before = 0; wake(); };
addEventListener('wheel', (e) => {
  if (e.target.closest?.('#panel') || e.ctrlKey) return;
  e.preventDefault();
  if (past(e.deltaY)) return;
  const size = (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 600 : 1);
  pull((aim ?? head) + hold(size, -240, 240) / 1100);
  clearTimeout(idle);
  if (!calm.matches) idle = setTimeout(release, 200);
}, { passive: false });

/* ---- After the last stop comes the last page, with the name of the maker ---- */
const end = ending({ start: () => { hush(calm.matches); go(0); }, closed: () => { before = 0; wake(); } });
$('code').onclick = () => { aim = null; end.show(true); };
let over = 0; // how far a new scroll has gone past the last stop, or back from the end
let lastWheel = 0;
function past(delta) {
  const now = performance.now();
  const pause = now - lastWheel;
  lastWheel = now;
  const last = end.open || (delta > 0 && (aim ?? head) >= scenes.length - 2e-3);
  if (!last) { over = 0; return false; }
  if (over === 0 && pause < 180 && end.open) return true;
  if (over === 0 || pause > 1500) over = 1e-6;
  over += end.open ? -delta : delta;
  if (over > 200) { over = 0; end.show(!end.open); }
  return true;
}

let touch = null;
let swiped = false;
$('stage').onpointerdown = (e) => {
  swiped = false;
  if (e.pointerType === 'mouse') return;
  touch = { x: e.clientX, y: e.clientY, head };
  $('stage').setPointerCapture(e.pointerId);
};
$('stage').onpointermove = (e) => {
  if (!touch) return;
  const [dx, dy] = [touch.x - e.clientX, touch.y - e.clientY];
  if (!swiped && Math.hypot(dx, dy) < 10) return;
  if (!swiped) touch.head = head;
  swiped = true;
  if (touch.head >= scenes.length - 1 && Math.max(dy, dx) > 150) { touch = null; aim = null; end.show(true); return; }
  pull(touch.head + (Math.abs(dy) > Math.abs(dx) ? dy / innerHeight : dx / innerWidth) * 1.6);
};
$('stage').onpointerup = $('stage').onpointercancel = () => { if (touch && swiped && !calm.matches) release(); touch = null; };
$('scrub').oninput = (e) => { hush(true); aim = null; move(+e.target.value / FRAMES); };
$('scrub').onkeydown = (e) => { // the arrow keys go one frame at a time
  const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
  if (!step) return;
  e.preventDefault();
  hush(true);
  aim = null;
  move((Math.round(head * FRAMES) + step) / FRAMES);
};

/* ---- The ruler: a long tick at every stop ---- */
const pen = $('ticks').getContext('2d');
function drawRuler() {
  const { clientWidth: w, clientHeight: h } = $('ticks');
  const ratio = Math.min(3, devicePixelRatio || 1);
  if ($('ticks').width !== Math.round(w * ratio) || $('ticks').height !== Math.round(h * ratio)) { $('ticks').width = Math.round(w * ratio); $('ticks').height = Math.round(h * ratio); }
  pen.setTransform(ratio, 0, 0, ratio, 0, 0);
  pen.clearRect(0, 0, w, h);
  pen.fillStyle = getComputedStyle($('ruler')).color;
  const total = scenes.length * FRAMES;
  const every = Math.max(1, Math.ceil((5 * total) / w)); // never closer than 5 px
  const at = head * FRAMES;
  const near = (frame) => Math.exp(-((((frame - at) / total) * w / 26) ** 2));
  const tick = (frame, tall, alpha) => { pen.globalAlpha = alpha; pen.fillRect(Math.round((frame / total) * (w - 1) * ratio) / ratio, 6, 1, tall); };
  for (let f = 0; f <= total; f++) {
    if (f % FRAMES === 0) tick(f, 14 + 8 * near(f), 0.55 + 0.45 * near(f));
    else if ((f % FRAMES) % every === 0 && FRAMES - (f % FRAMES) > every / 2) tick(f, 6 + 12 * near(f), 0.32 + 0.6 * near(f));
  }
  pen.globalAlpha = 1;
  pen.fillRect(hold((at / total) * (w - 1) - 0.5, 0, w - 2), 0, 2, 28);
}
function links() {
  $('nav').replaceChildren(...scenes.map((one, i) => {
    const button = Object.assign(document.createElement('button'), { textContent: phone.matches ? one.short : one.name, ariaLabel: one.name, onclick: () => go(i) });
    button.style.setProperty('--at', 0);
    button.style.left = `calc(${i / scenes.length} * 100%)`;
    return button;
  }));
  $('scrub').max = scenes.length * FRAMES;
  marks();
}

/* ---- The light in the room: the colours of the picture fall on the page around it ---- */
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const PAPER = [239, 241, 242];
const css = (color, alpha = 1) => `rgb(${color.join(' ')} / ${alpha})`;
const at255 = (palette, at) => colorAt(palette, at).map((v) => v * 255);
function light() {
  const { palette, turn } = scenes[scene].now;
  const now = (head - scene) * (turn < 0 ? -1 : 1);
  const [low, high] = [at255(palette, now + 0.1), at255(palette, now + 0.75)]; // what stands at the bottom and at the top
  const x = full ? 50 : ((box.x + box.width / 2) / innerWidth) * 100;
  const y = full ? 50 : ((box.y + box.height * 0.72) / innerHeight) * 100;
  const day = scenes[scene].day !== false;
  $('room').style.background = `radial-gradient(56vmax 40vmax at ${(x + 14).toFixed(1)}% ${y.toFixed(1)}%, ${css(mix(PAPER, low, day ? 0.42 : 0.34), 0.9)}, ${css(PAPER, 0)}), radial-gradient(52vmax 38vmax at ${(x - 22).toFixed(1)}% ${(y - 16).toFixed(1)}%, ${css(mix(PAPER, high, day ? 0.34 : 0.3), 0.8)}, ${css(PAPER, 0)}), ${css(PAPER)}`;
}

/* ---- Layout: the picture is framed on the page, or fills the screen ---- */
let box = { x: 0, y: 0, width: innerWidth, height: innerHeight };
let full = false;
function layout() {
  const [w, h, tall] = [innerWidth, innerHeight, $('film').offsetHeight]; // on a phone the framed picture is not as tall as the screen
  const small = phone.matches;
  const panel = !$('panel').hidden;
  const right = panel && !small ? 320 : 0;
  const top = document.querySelector('header').offsetHeight + (small || h < 520 ? 4 : 30);
  const foot = panel && small ? $('panel').offsetHeight : document.querySelector('footer').offsetHeight;
  const room = h - top - foot - 72 - (small || h < 520 ? 8 : 26); // 72 is the ruler with its names
  const k = Math.max(0.1, Math.min(w > h ? (h < 520 ? 0.7 : 0.6) : small ? 0.92 : 0.76, room / tall, (w - right - 32) / w));
  const [fw, fh] = [w * k, tall * k];
  const x = (w - right - fw) / 2;
  const y = top + Math.max(0, (room - fh) / 2);
  box = { x, y, width: fw, height: fh };
  const s = document.documentElement.style;
  s.setProperty('--x', full ? '0px' : `${x}px`);
  s.setProperty('--y', full ? '0px' : `${y}px`);
  s.setProperty('--k', full ? 1 : k);
  const rw = full || fw < 420 ? w - right - 32 : fw; // on a narrow frame the ruler keeps the width of the page
  s.setProperty('--rw', `${rw}px`);
  s.setProperty('--rx', `${(w - right - rw) / 2}px`);
  s.setProperty('--ry', `${full ? h - foot - 74 : y + fh + 12}px`);
  light();
}
function screen(on) {
  full = on;
  $('hover').classList.remove('on');
  document.body.classList.toggle('full', full);
  $('full').textContent = full ? 'Smaller' : 'Full screen';
  if (phone.matches) aura.resize();
  layout();
}
$('full').onclick = () => screen(!full);
$('stage').onclick = () => { if (swiped) return; if (full) next(); else screen(true); };
$('pause').onclick = () => hush(!paused);
$('slow').onclick = (e) => { slow = !slow; e.currentTarget.setAttribute('aria-pressed', slow); if (slow && paused) hush(false); };
addEventListener('pointermove', (e) => {
  const on = e.pointerType === 'mouse' && e.target === $('stage') && aim === null;
  $('hover').classList.toggle('on', on);
  if (!on) return;
  $('hover').textContent = full ? 'Next' : 'Full screen';
  $('hover').style.transform = `translate(${Math.min(e.clientX, innerWidth - 100)}px, ${e.clientY}px)`;
});
addEventListener('keydown', (e) => {
  if (end.open) { if (e.key === 'Escape') { end.show(false); $('code').focus(); } return; }
  if (e.key === 'Escape') { if (!$('panel').hidden) toggle(false); else if (full) screen(false); return; }
  if (/^(INPUT|SELECT|BUTTON|A)$/.test(e.target.tagName) && e.key === ' ') return;
  if (/^(INPUT|SELECT)$/.test(e.target.tagName)) return;
  if (e.key === ' ') { e.preventDefault(); hush(!paused); }
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next();
  if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') go((scene + scenes.length - 1) % scenes.length);
});

/* ---- Tweak panel. Every stop has its own look ---- */
const times = (v) => `${v.toFixed(2)}×`;
const percent = (v) => `${Math.round(v * 100)}%`;
const whole = (v) => String(Math.round(v));
const GROUPS = [
  ['Shape', []],
  ['Colour', []],
  ['Movement', [['turn', 'One turn', 0.6, 12, 0.1, (v) => `${v.toFixed(1)} s`], ['reach', 'Edges run ahead', 0, 3, 0.05, (v) => `${v.toFixed(2)} s`], ['warp', 'Bend', 0, 3, 0.05, times], ['wave', 'Colours at once', 0.1, 3, 0.05, times]]],
  ['Light', [['inner', 'Glow inside', 0.2, 3, 0.05, times], ['outer', 'Glow around', 0, 1, 0.01, percent], ['light', 'Wide light', 0, 1, 0.01, percent], ['blur', 'Softness', 5, 140, 1, whole], ['edge', 'Edge line', 0, 14, 0.5, (v) => v.toFixed(1)], ['grain', 'Film grain', 0, 1, 0.01, percent]]],
];
const ROWS = GROUPS.flatMap(([, rows]) => rows);
const NAMES = Object.keys(PALETTES);
const title = (name) => name[0].toUpperCase() + name.slice(1);
const MAIN = ['turn', 'reach']; // phones get the settings that change the look most
const choice = (id, label, list) => `<div class="pick"><label for="${id}">${label}</label><select id="${id}">${list.map(([value, name, off]) => `<option value="${value}"${off ? ' disabled hidden' : ''}>${name}</option>`).join('')}</select></div>`;
const before_ = {
  Shape: `<label class="words">Your word, in any language<input id="words" type="text" dir="auto" maxlength="24" autocomplete="off" spellcheck="false"></label>
    <label class="file">Use your logo (SVG or PNG)<input type="file" id="ownLogo" accept="image/*"></label>
    <div id="fonts">${choice('font', 'Font', [...Object.entries(FONTS).map(([id, [name]]) => [id, name]), ['own', 'Your font', true]])}
    <label class="file wide">Use your font file<input type="file" id="ownFont" accept=".ttf,.otf,.woff,.woff2"></label></div>`,
  Colour: `${choice('palette', 'Colours', [...NAMES.map((n) => [n, title(n)]), ['custom', 'Custom', true]])}
    <div class="sw wide" id="stops"></div>`,
};
$('rows').innerHTML = GROUPS.map(([group, rows]) => `<h2>${group}</h2>${before_[group] ?? ''}${rows.map(([k, label, min, max, step]) =>
  `<div class="row${MAIN.includes(k) ? '' : ' wide'}"><label for="s-${k}">${label}</label><output id="o-${k}"></output><input type="range" id="s-${k}" min="${min}" max="${max}" step="${step}"></div>`).join('')}`).join('');

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function sync() {
  const one = scenes[scene];
  const first = plain(one);
  for (const [k, , , , step, show] of ROWS) {
    $('s-' + k).value = one.now[k];
    $('o-' + k).textContent = show(one.now[k]);
    $('s-' + k).parentElement.classList.toggle('on', Math.abs(one.now[k] - first[k]) > step * 0.6);
  }
  $('fonts').hidden = !one.font || !!one.picture;
  if (one.font) $('font').value = one.font;
  const { palette } = one.now;
  $('palette').value = NAMES.find((n) => same(PALETTES[n], palette)) ?? 'custom';
  if ($('stops').children.length !== palette.length) {
    $('stops').replaceChildren(...palette.map((_, i) => {
      const input = Object.assign(document.createElement('input'), { type: 'color', ariaLabel: `Colour ${i + 1} of ${palette.length}` });
      input.oninput = () => changed({ palette: scenes[scene].now.palette.map(([at, c], j) => [at, j === i ? input.value : c]) });
      return input;
    }));
  }
  [...$('stops').children].forEach((input, i) => { input.value = palette[i][1]; });
}
/** Change the look of this stop. */
function changed(settings) {
  Object.assign(scenes[scene].now, settings);
  const { shape, ...rest } = { ...settings, ...('fit' in settings ? { fit: fitting(scenes[scene]) } : {}) };
  aura.set(rest);
  sync();
  save();
  move(head);
}
for (const [k] of ROWS) $('s-' + k).oninput = (e) => changed({ [k]: +e.target.value });
$('palette').onchange = (e) => changed({ palette: PALETTES[e.target.value] });
/** A new shape for this stop. */
function reshape() { wear(); sync(); save(); move(head); }
$('font').onchange = async (e) => {
  const one = scenes[scene], id = e.target.value;
  await arrive(FONTS[id][1], one.text);
  one.font = id; one.tracking = undefined;
  reshape();
};
$('ownFont').onchange = async (e) => {
  const file = e.target.files[0], one = scenes[scene];
  e.target.value = '';
  if (!file || !one.font) return;
  try {
    const name = `Own ${Date.now()}`;
    document.fonts.add(await new FontFace(name, await file.arrayBuffer()).load());
    FONTS.own = ['Your font', font(name, 400, 0)];
    Object.assign($('font').querySelector('[value=own]'), { disabled: false, hidden: false, textContent: file.name.replace(/\.[^.]+$/, '').slice(0, 24) });
    one.font = 'own'; one.tracking = undefined;
    reshape();
  } catch { $('note').textContent = 'That file is not a font this browser can read.'; }
};
$('words').value = saved.text ?? '';
$('words').placeholder = 'Type here';
$('words').oninput = (e) => {
  const one = scenes[YOURS];
  one.text = e.target.value.trim() || 'You';
  one.picture = undefined;
  if (scene !== YOURS) go(YOURS); else reshape();
  save();
};
/** The logo stays in this browser: it is only read, never sent. */
async function logo(file) {
  const one = scenes[YOURS], url = URL.createObjectURL(file), image = new Image();
  try {
    image.src = url;
    await image.decode();
    if (!image.naturalWidth) throw new Error('no size');
    const k = Math.min(1600 / Math.max(image.naturalWidth, image.naturalHeight), /svg/.test(file.type) ? 99 : 1), copy = document.createElement('canvas');
    copy.width = Math.round(image.naturalWidth * k); copy.height = Math.round(image.naturalHeight * k);
    copy.getContext('2d').drawImage(image, 0, 0, copy.width, copy.height);
    one.picture = { image: copy };
    one.say = 'Your logo';
    if (scene !== YOURS) go(YOURS); else reshape();
  } catch { $('note').textContent = 'This browser cannot read that picture.'; setTimeout(credit, 4000); } finally { URL.revokeObjectURL(url); }
}
$('ownLogo').onchange = (e) => { const file = e.target.files[0]; e.target.value = ''; if (file) void logo(file); };
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', (e) => { e.preventDefault(); const file = e.dataTransfer?.files[0]; if (file?.type.startsWith('image/')) void logo(file); });
$('reset').onclick = () => {
  const one = scenes[scene];
  one.now = plain(one); one.font = one.first; one.tracking = undefined;
  if (scene === YOURS) { one.picture = undefined; one.text = 'You'; $('words').value = ''; }
  reshape();
};
$('copy').onclick = async (e) => {
  const button = e.currentTarget;
  const { shape, fit, ...settings } = aura.get();
  try { await navigator.clipboard.writeText(`const settings = ${JSON.stringify(settings, null, 2)};`); button.textContent = 'Copied'; } catch { button.textContent = 'Copy was blocked'; }
  setTimeout(() => { button.textContent = 'Copy settings'; }, 1600);
};
let back = false; // the panel makes the picture smaller, so all of it stays in sight
function toggle(show) {
  $('panel').hidden = !show;
  document.body.classList.toggle('tweaking', show);
  $('tweak').setAttribute('aria-expanded', show);
  if (show && full) { back = true; screen(false); } else if (!show && back) { back = false; screen(true); } else layout();
  if (!show) $('tweak').focus({ preventScroll: true });
}
$('tweak').onclick = () => toggle($('panel').hidden);
$('close').onclick = () => toggle(false);
$('type').onclick = () => { toggle(true); go(YOURS); $('words').focus({ preventScroll: true }); };

/* ---- Start ---- */
/** Wait for a font, but never long. */
const arrive = ({ font, weight, style }, text) => Promise.race([document.fonts.load(`${style} ${weight} 40px ${font}`, text).catch(() => {}), new Promise((done) => setTimeout(done, 2500))]);
let sized = [innerWidth, innerHeight];
addEventListener('resize', () => {
  if (sized[0] === innerWidth && Math.abs(sized[1] - innerHeight) < 1) return;
  sized = [innerWidth, innerHeight];
  layout();
  drawRuler();
});
phone.addEventListener('change', () => { links(); wear(); credit(); layout(); });
new ResizeObserver(() => drawRuler()).observe($('ticks'));
links();
sync();
layout();
move(0);
await Promise.race([arrive(FONTS[scenes[0].font][1], scenes[0].text), new Promise((done) => setTimeout(done, 1500))]);
credit();
wear();
hush(paused);
move(0);
layout();
document.body.classList.remove('loading');
window.aura = aura; // to try things in the console: aura.set({ warp: 2 })
// The other fonts get ready while the first stop plays
for (const one of scenes.slice(1)) if (one.font) await arrive(FONTS[one.font][1], one.text);
