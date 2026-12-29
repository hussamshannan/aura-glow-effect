# aura-glow-effect

Flowing colour that follows the edges of any shape.

![The word Aura, a flower, a curtain of flames and a bolt of lightning, filled with flowing fire colours](demo/preview.webp)

Give it a word, a logo, an icon or a set of stripes. Bands of colour run through the shape, and near the edges they run ahead of the middle, so every shape gets its own aura. It is a rebuild for the web of an After Effects effect by [@editbymmh](https://www.instagram.com/editbymmh), in plain JavaScript, React and Next.js.

- No runtime dependencies: just WebGL 2 and about 11 kB of JavaScript, gzipped
- Any shape: text in any font and language, SVG paths, pictures of logos, stripes, or your own drawing
- See-through around the shape, so it sits on top of your page
- Loops without a seam, and rests while it is out of sight
- Colours, speed, softness and glow are settings you can change at any time

Using an AI assistant? Point it at [`prompt.md`](prompt.md).

## Demo

**[Try it live](https://hussamshannan.github.io/aura-glow-effect/)**, or run it yourself:

```bash
git clone https://github.com/hussamshannan/aura-glow-effect
cd aura-glow-effect
npm install
npm run demo      # http://localhost:4321
```

Scroll or drag the ruler to move through the colours frame by frame. **Use your logo** takes an SVG or PNG, which stays in your browser, and **Tweak** changes every setting. *Copy settings* gives you the numbers for your own project. The code is in [`demo/`](demo). [`examples/basic`](examples/basic) is the smallest version, one HTML file.

## Install

```bash
npm install github:hussamshannan/aura-glow-effect
```

## Quick start

```html
<canvas id="aura" role="img" aria-label="Hello"></canvas>
```

```css
#aura { display: block; width: 100%; height: 320px; }
```

```ts
import { AuraGlow } from 'aura-glow-effect';

const aura = new AuraGlow(document.querySelector<HTMLCanvasElement>('#aura')!, { shape: 'Hello' });
aura.play();
```

The shape fits itself into the canvas, so its size in CSS is the size of the shape.

## React and Next.js

```tsx
import { Aura } from 'aura-glow-effect/react';

export default function Page() {
  return <Aura shape="Hello" label="Hello" style={{ height: 320 }} />;
}
```

It takes every option below, and also:

| Prop | What it does |
| --- | --- |
| `label` | What it shows, for people who cannot see it. Leave it out for decoration |
| `playing` | `false` holds it still. Default `true` |
| `from` | The moment to start with, in seconds |
| `className`, `style` | For the element around the canvas. Give it a height |
| `ref` | The `AuraGlow` engine: `ref.current?.set({ … })` |

With "reduce motion" on, it shows one still moment. Without WebGL 2, words show as normal text. The file starts with `"use client"`, so you can use it directly in a Next.js server component.

## Shapes

```ts
aura.set({ shape: 'مرحبا' });                                                      // words
aura.set({ shape: { text: 'Hello', font: 'Pacifico', weight: 400, tracking: 0 } }); // words in a web font you load
aura.set({ shape: { path: 'M12 2 22 22H2Z', box: [0, 0, 24, 24] } });               // an SVG path and its viewBox
aura.set({ shape: { image: logo } });                                              // a loaded picture, canvas or video frame
aura.set({ shape: { stripes: 7 } });                                               // the curtain. gap: 0.1 opens it
aura.set({ shape: (pen, w, h) => pen.fillRect(w * 0.2, h * 0.4, w * 0.6, h * 0.2) }); // draw it yourself
```

A picture with see-through parts uses what is not see-through. Any other picture uses what is dark, or what is light with `invert: true`. Bold shapes show the colours best: thin lines have no room between their edges.

## Settings

Pass these to the constructor, to `aura.set({ … })` at any time, or as props in React.

| Setting | Default | What it does |
| --- | --- | --- |
| `palette` | `PALETTES.flame` | The wheel of colours. Also: `rose`, `sea`, `aurora`, `violet`, `gold`, `mono` |
| `turn` | `3` | Seconds until the colours are back where they started. Less than 0 turns the other way |
| `reach` | `1.4` | How far the edges run ahead of the middle, in seconds of the original. `0` is a plain gradient |
| `inner` | `1` | Width of the glow from the edges inward. It already fits the thickness of the shape |
| `outer` | `0` | Glow around the shape, 0 to 1. Best on black |
| `edge` | `1.5` | Softness of the thin line on the edge. The original has `4` |
| `warp` | `1` | How much the bands of colour are bent |
| `wave` | `1` | How much of the wheel you see at once |
| `blur` | `40` | Softness between the colours |
| `light` | `0` | A wide light on top of the bright colours, 0 to 1 |
| `grain` | `0.37` | Film grain, 0 to 1. `0` is clean |
| `fit` | `0.84` | Part of the canvas that the shape fills |

`maxRatio` (default 2) is the most device pixels per CSS pixel. It is for the constructor only.

**On black.** The After Effects project has another look than the video: yellow and blue, with a glow around the shape, a wide light and grain. `NIGHT` has those settings:

```ts
import { AuraGlow, NIGHT } from 'aura-glow-effect';
new AuraGlow(canvas, { ...NIGHT, shape: 'Hello' }).play();
```

**Your own colours.** A palette is a list of places on a wheel, from 0 to 1. The last colour runs into the first:

```ts
aura.set({ palette: [[0, '#12002b'], [0.25, '#ff2d78'], [0.5, '#ffd9a0'], [0.6, '#ffffff'], [0.8, '#3c49ff']] });
```

One dark and one very bright colour give the depth of the original.

## API

| | |
| --- | --- |
| `play({ speed })` | Start the colours. `speed: 0.2` is slow motion |
| `stop()` | Hold still |
| `render(seconds)` | Draw one moment. For scroll or a slider. One turn is `get().turn` seconds |
| `set(options)`, `get()` | Change or read the settings and the shape. The same moment is drawn again |
| `resize()` | Fit the canvas again. It already happens by itself when the element changes size |
| `time`, `running`, `canvas` | The moment on screen, whether it is playing, and the canvas |
| `dispose()` | Free everything. The canvas cannot be used again after this |

`turn`, `reach` and `palette` can change on every frame. The other settings draw the shape again, which is fine for a slider but not for an animation.

**Tied to scroll:**

```ts
addEventListener('scroll', () => aura.render((scrollY / innerHeight) * 3), { passive: true });
```

## How it works

The numbers in [`src/reference.ts`](src/reference.ts) come from two places. `PROJECT` was read from the After Effects project. `FILM` was measured on the finished video, which has other colours than the project.

1. **A ramp from top to bottom** goes once round a wheel of colours, bent by slow noise and blurred. The noise is one direction in every corner of a grid, and that grid was solved from the video.
2. **The shape becomes a map of brightness**: grey, with a soft white glow from its edges inward.
3. **Brightness becomes time.** Bright places show the colours up to 1.4 seconds ahead. This is what makes the bands bend along the edges.
4. **On the edge itself** all the colours pass within a pixel or two. The eye sees their average there: the thin dark line.
5. **On `NIGHT`** a glow around the shape, a wide light and grain are added.

Doing step 1 for every pixel at its own moment would mean hundreds of blurred pictures per frame. Instead the wheel is split into eight waves. A blur only makes a wave weaker, and moving in time only turns it, so the blur is done once and each frame is a single light pass.

### How close is it?

Compared with six frames of the original video, half of the colour values inside the logo are at most 7 of 255 off. Most of the rest is a small difference in where a band runs: the warp is about 13 pixels off in a picture 1080 high. The video also has a lens blur in two corners, which is not part of this effect.

## Browsers

Needs WebGL 2 with half-float textures: Chrome and Edge 56, Firefox 51, Safari 15 or later. The constructor throws without it, so catch that and show something else. The React component does this for you.

Tested in Chromium, Firefox and WebKit, the engine behind Safari, but not yet on a real phone.

## Good to know

- **Nothing to see?** Give the canvas, or the element around `Aura`, a height in CSS.
- **Screen readers** cannot read a canvas. Put `role="img"` and an `aria-label` on it.
- **Reduced motion.** The plain class plays when you tell it to. Check `prefers-reduced-motion` first and call `aura.render(1)` for a still moment.
- **Many at once.** Browsers allow about 16 WebGL canvases on a page. Call `dispose()` on those you no longer need.
- **Pictures from another domain** need CORS headers, or the browser refuses to read them.

## Work on it

```bash
npm install
npm test          # builds, then checks the colours and the waves
npm run demo      # builds, then serves the demo on http://localhost:4321
```

`dist` is committed, so installing from GitHub needs no build step. Run `npm run build` before you commit a change in `src`.

## Credits

- The original After Effects effect is by the editor [@editbymmh](https://www.instagram.com/editbymmh) on Instagram.
- The web version is by [Hussam Shannan](https://hussam-shannan.dev).
- The demo loads its fonts from Google Fonts.

The code is under the [MIT licence](LICENSE). See also [text-glow-effect](https://github.com/hussamshannan/text-glow-effect), a wave of light that writes your words, and [depth-map-transition](https://github.com/hussamshannan/depth-map-transition), page transitions that move through depth.
