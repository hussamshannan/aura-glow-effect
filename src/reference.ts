/*
 * The numbers of the original. Those of `PROJECT` were read from the After Effects project, those of `FILM` were
 * measured on the finished video. Lengths are pixels of a 1920 x 1080 picture.
 */
export const PROJECT = {
  /** Seconds for one turn of the wheel of colours: the project adds 120 degrees every second. */
  turn: 3,
  /** Time Displacement: white is this many seconds ahead, black as many behind. */
  reach: 1.4,
  /** Grey of the shape itself, and the strength of the white glows on it. */
  fill: 0.6118, strength: 0.75,
  inner: 70, outer: 150,
  /** The soft edge of the shape. */
  edge: 4,
  /** Turbulent Displace and Fast Box Blur on the moving colours. */
  warp: 191, warpSize: 230, blur: 40,
  /** The wide light on top: how bright a colour must be to shine, and how far it reaches. */
  threshold: 0.698, radius: 192,
} as const;

export const FILM = {
  /** Height of the logo in the video, on a picture 1080 high. The colours turn once in 1080. */
  height: 909, wave: 1080,
  /** Bell curves as soft as the glows of the project, which stands 1.45 times larger in the video. For a shape as thick as the logo. */
  thickness: 215, inner: 41.4, outer: 88.7,
  /** The warp of the colours is smooth noise: one direction in every corner of a grid. These were solved from the video, 13 px off in 1080. Corners that the video does not show are free. */
  cell: 400, shift: [0.25, 0] as const, size: 8,
  grid: [
    -106, -106, 120, -90, 24, -148, 23, 148, -47, 143, 105, -107, 150, 5, 65, -135,
    44, -143, -147, 30, -49, 142, -27, 148, -5, 150, -141, 51, -150, -4, -142, -49,
    150, -4, 40, -145, -108, -104, 150, -10, 32, 146, 80, 127, -114, -97, 144, 41,
    146, 33, -149, -14, -10, -5, 34, -62, -169, 21, 212, -168, 103, 62, -147, 32,
    130, -75, -103, -109, -73, -51, 207, -81, -60, 44, -76, 91, 95, -158, 10, 120,
    -149, -13, -150, 3, -48, 50, 84, -22, 106, -192, 19, -47, -54, 73, 38, -114,
    2, 150, 150, 11, 53, 140, -53, -140, -104, -59, 100, 67, 46, 143, -102, 110,
    150, 4, 72, -131, 85, 124, -17, 149, 110, -102, -150, -9, 86, -123, -96, -115,
  ] as const,
} as const;

/** A colour, and its place on the wheel from 0 to 1. The end joins the start. */
export type Stop = readonly [at: number, color: string];
const AT = [0.048, 0.062, 0.181, 0.387, 0.495, 0.604, 0.64, 0.821, 0.943] as const;
/** A dark start, two colours that warm up, a bright one, white, white, two that cool down, almost black. */
const make = (...colors: string[]): Stop[] => AT.map((at, i) => [at, colors[i] ?? '#ffffff'] as const);
/** The colours saved in the project file. Only NIGHT uses them. */
export const PROJECT_COLORS: readonly Stop[] = [[0.051, '#ffff54'], [0.27, '#ffc600'], [0.413, '#dfe6ff'], [0.658, '#233b92'], [0.839, '#000000']];
export const PALETTES = {
  /** The colours of the video. */
  flame: make('#721600', '#ff2701', '#fe6709', '#fbff17', '#fffaff', '#faffff', '#788bff', '#1a276b', '#200711'),
  rose: make('#4a0626', '#f5125f', '#ff6a8d', '#ffd0c2', '#fff6f4', '#fbf6ff', '#b69cf7', '#4b2f9c', '#170a2c'),
  sea: make('#04284a', '#0060ff', '#00a6ff', '#4dfff0', '#f2fffb', '#f3fdff', '#7fc4e8', '#125a7c', '#04141f'),
  aurora: make('#032b2a', '#00a878', '#3ddc84', '#d8ff5c', '#fbfff0', '#f6fbff', '#a08cf5', '#3b2a94', '#0b0a24'),
  violet: make('#22064f', '#6a1cff', '#b04dff', '#ff9df0', '#fff4fd', '#f7f6ff', '#8fa6ff', '#2b3aa8', '#0b0a26'),
  gold: make('#3a1a02', '#b85a00', '#f09a12', '#ffe27a', '#fffaf0', '#fdfaf6', '#cdb59a', '#6d4a2b', '#170d06'),
  mono: make('#1b1d20', '#4c5157', '#8b9197', '#d3d7db', '#ffffff', '#fbfcfd', '#aeb4ba', '#4a5057', '#0b0c0e'),
} satisfies Record<string, Stop[]>;

const parts = (hex: string): number[] => { const n = parseInt(hex.slice(1), 16) || 0; return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
/** The colour at one place of the wheel, each channel from 0 to 1. */
export function colorAt(stops: readonly Stop[], at: number): number[] {
  const list = [...stops].sort((a, b) => a[0] - b[0]);
  const first = list[0], end = list.at(-1);
  if (!first || !end) return [0, 0, 0];
  let u = ((at % 1) + 1) % 1;
  if (u < first[0]) u += 1;
  const ring: Stop[] = [...list, [first[0] + 1, first[1]]];
  for (let i = 1; i < ring.length; i++) {
    const [a, from] = ring[i - 1]!, [b, to] = ring[i]!;
    if (u <= b) { const m = b > a ? (u - a) / (b - a) : 1; const [x, y] = [parts(from), parts(to)]; return x.map((v, k) => v + (y[k]! - v) * m); }
  }
  return parts(end[1]);
}
export const WAVES = 8;
/**
 * The wheel as a sum of eight waves. A blur makes every wave weaker and does not mix them, so the slow part of the
 * effect, blurring the moving colours, is done once for each wave and never again while it moves.
 */
export function waves(stops: readonly Stop[], steps = 512): { mean: number[]; cos: number[]; sin: number[] } {
  const mean = [0, 0, 0], cos: number[] = Array(WAVES * 3).fill(0), sin: number[] = Array(WAVES * 3).fill(0);
  for (let i = 0; i < steps; i++) {
    const at = (i + 0.5) / steps;
    colorAt(stops, at).forEach((v, c) => {
      mean[c]! += v / steps;
      for (let k = 0; k < WAVES; k++) { const a = 2 * Math.PI * (k + 1) * at; cos[k * 3 + c]! += (2 * v * Math.cos(a)) / steps; sin[k * 3 + c]! += (2 * v * Math.sin(a)) / steps; }
    });
  }
  return { mean, cos, sin };
}
