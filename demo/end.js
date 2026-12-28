/*
 * The last page of the demo: the name of the maker, filled with the effect. The colours run by themselves, and the
 * pointer pushes them.
 */
import { AuraGlow } from '../dist/index.js';

const $ = (id) => document.getElementById(id);
const LOOK = { font: '"Host Grotesk", "Helvetica Neue", Helvetica, Arial, sans-serif', weight: 700, tracking: -60 };
const WIDE = [{ text: 'Hussam Shannan', fit: 0.974 }];
const NARROW = [{ text: 'Hussam', fit: 0.91 }, { text: 'Shannan', fit: 0.91 }]; // two lines on a phone

/** `start` goes back to the first stop. `closed` is called when the page goes away. */
export function ending({ start, closed }) {
  const section = $('end');
  const name = $('name');
  const phone = matchMedia('(max-width: 700px)');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let lines = [];
  let open = false;
  let loop = 0;
  let before = 0;
  let time = 0.9;
  let push = 0;

  /** One canvas for every line. */
  function build() {
    for (const one of lines) { one.aura.dispose(); one.canvas.remove(); }
    lines = (phone.matches ? NARROW : WIDE).map(({ text, fit }, i, all) => {
      const canvas = document.createElement('canvas');
      canvas.style.setProperty('--line', i - (all.length - 1));
      name.append(canvas);
      return { canvas, aura: new AuraGlow(canvas, { shape: { ...LOOK, text }, fit, maxRatio: 1.75 }) };
    });
  }
  function step(now) {
    loop = 0;
    if (!open || document.hidden) { before = 0; return; }
    const seconds = before ? Math.min(0.1, (now - before) / 1000) : 0;
    before = now;
    time += seconds * 0.6 + push * 0.12;
    push *= 0.88;
    lines.forEach((one, i) => one.aura.render(time - i * 0.5));
    loop = requestAnimationFrame(step);
  }
  const wake = () => { if (open && !loop && !calm.matches) loop = requestAnimationFrame(step); };
  document.addEventListener('visibilitychange', wake);
  let from = null;
  $('touch').addEventListener('pointermove', (event) => { if (from !== null && !calm.matches) push = Math.min(0.9, Math.max(-0.9, push + ((event.clientX - from) / innerWidth) * 1.6)); from = event.clientX; });
  for (const event of ['pointerleave', 'pointercancel', 'pointerup']) $('touch').addEventListener(event, () => { from = null; });

  function show(on) {
    if (on === open) return;
    open = on;
    document.body.classList.toggle('ended', on);
    section.inert = !on;
    document.querySelectorAll('header, footer, #ruler, #film, #panel').forEach((part) => { part.inert = on; });
    $('code').setAttribute('aria-expanded', on);
    if (!on) { cancelAnimationFrame(loop); loop = 0; closed(); return; }
    if (!lines.length) build();
    before = 0;
    lines.forEach((one, i) => one.aura.render(time - i * 0.5));
    wake();
  }
  phone.addEventListener('change', () => { if (!lines.length) return; build(); if (open) lines.forEach((one) => one.aura.render(time)); });

  $('copy-command').onclick = async () => {
    try { await navigator.clipboard.writeText($('command').textContent); $('copy-command').textContent = 'Copied'; } catch {
      getSelection().selectAllChildren($('command')); // the browser said no: at least it is selected now
      $('copy-command').textContent = 'Selected';
    }
    setTimeout(() => { $('copy-command').textContent = 'Copy'; }, 1600);
  };
  $('end-start').onclick = () => { show(false); start(); };

  let down = null; // a swipe down goes back
  section.addEventListener('touchstart', (event) => { down = $('touch').contains(event.target) ? null : event.touches[0].clientY; }, { passive: true });
  section.addEventListener('touchmove', (event) => { if (down !== null && event.touches[0].clientY - down > 60) { down = null; show(false); } }, { passive: true });
  section.inert = true;
  return { show, get open() { return open; }, get lines() { return lines; } };
}
