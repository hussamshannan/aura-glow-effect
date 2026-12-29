# prompt.md: guide for AI assistants

You are helping someone add `aura-glow-effect` to their application. This file is the reference. Follow it instead of guessing the API: everything you need is listed here.

## What it is

One shape on one `<canvas>`, drawn with WebGL 2. Bands of colour flow through the shape in an endless loop and run ahead near its edges. Around the shape the canvas is see-through.

Use it for a logo, a short word, an icon, a loading mark or, with stripes, a full background. Do **not** use it for paragraphs, for thin lines or for text that people need to select.

## Ask or find out first

- Framework: React or Next.js (use `Aura`), or anything else (use `AuraGlow` with a canvas).
- The shape: words, an SVG path, a picture of a logo, or stripes.
- Light or dark page. On black, spread `NIGHT` into the options.

## Steps

1. Install: `npm install github:hussamshannan/aura-glow-effect`
2. Give the canvas, or the element around `Aura`, a height. The shape fits itself into that box.
3. Pass `shape`. Bold fonts and solid logos look best.
4. Start it with `aura.play()`. `Aura` in React starts by itself.
5. Check the list at the end of this file.

## Exports

```ts
// aura-glow-effect
class AuraGlow {
  constructor(canvas: HTMLCanvasElement, options?: Options);   // throws without WebGL 2
  play(o?: { speed?: number }): void;                          // loops, rests while out of sight
  stop(): void;
  render(seconds?: number): void;                              // one moment
  set(options: Omit<Options, 'maxRatio'>): void;
  get(): Settings & { shape: Shape };
  resize(): void;                                              // happens by itself
  dispose(): void;                                             // the canvas cannot be used again
  time: number; readonly running: boolean; readonly canvas: HTMLCanvasElement;
}
interface Options {
  shape?: Shape;        // default 'Aura'
  palette?: Stop[];     // default PALETTES.flame
  turn?: number;        // 3     seconds for one round
  reach?: number;       // 1.4   how far the edges run ahead
  inner?: number;       // 1     width of the glow inside
  outer?: number;       // 0     glow around, 0 to 1
  edge?: number;        // 1.5   softness of the edge line, the original has 4
  warp?: number;        // 1     how much the bands bend
  wave?: number;        // 1     how much of the wheel is seen at once
  blur?: number;        // 40    softness between colours
  light?: number;       // 0     wide light, 0 to 1
  grain?: number;       // 0.37  film grain, 0 to 1. 0 is clean
  fit?: number;         // 0.84  part of the canvas that is filled
  maxRatio?: number;    // 2     constructor only
}
type Shape =
  | string                                                                       // words
  | { text: string; font?: string; weight?: number; style?: 'normal' | 'italic'; tracking?: number }
  | { path: string | string[]; box: [x, y, width, height]; rule?: 'nonzero' | 'evenodd' } // SVG path + viewBox
  | { image: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement | ImageBitmap; invert?: boolean }
  | { stripes: number; gap?: number }                                            // always fills the canvas
  | ((pen: CanvasRenderingContext2D, width: number, height: number) => void);    // in canvas pixels
type Stop = [at: number, color: '#rrggbb'];                                      // at: 0 to 1, a wheel
const PALETTES: { flame; rose; sea; aurora; violet; gold; mono };
const NIGHT: Partial<Settings>;                                                  // the look for a black page
function colorAt(stops: Stop[], at: number): [r, g, b];                          // 0 to 1

// aura-glow-effect/react
const Aura: React component  // Options plus label, playing, from, className, style, ref
```

## Recipes

```tsx
// A logo from a path, in React
<Aura shape={{ path: LOGO_PATH, box: [0, 0, 24, 24] }} label="Acme" style={{ width: 160, height: 160 }} />
```

```ts
// A curtain behind a section. The section needs position: relative
canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
const curtain = new AuraGlow(canvas, { shape: { stripes: 7 }, turn: 8 });
curtain.play();
```

```ts
// A picture: wait until it is loaded
const logo = new Image(); logo.src = '/logo.svg'; await logo.decode();
aura.set({ shape: { image: logo } });
```

```css
/* Cut it into a pill, a circle or a card: plain CSS on the canvas */
canvas { border-radius: 999px; }
```

## Check before you finish

- [ ] The element has a height, and the shape is not cut off.
- [ ] `role="img"` and `aria-label`, or `label` in React. `aria-hidden="true"` if it is decoration.
- [ ] Without React: `prefers-reduced-motion` is checked before `play()`, and the constructor is in a `try`.
- [ ] `dispose()` when the element goes away. `Aura` does this itself.
- [ ] No more than a few canvases on one page.
- [ ] Settings other than `turn`, `reach` and `palette` are not animated on every frame.
