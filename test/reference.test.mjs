import assert from 'node:assert/strict';
import { test } from 'node:test';
import { colorAt, FILM, PALETTES, PROJECT, PROJECT_COLORS, WAVES, waves } from '../dist/reference.js';

const near = (a, b, by) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) <= by, `${a} is not ${b}`));

test('every palette is a wheel: places in order, colours that can be read', () => {
  for (const [name, stops] of Object.entries({ ...PALETTES, night: PROJECT_COLORS })) {
    stops.forEach(([at, color], i) => { assert.ok(at >= 0 && at < 1 && (i === 0 || at > stops[i - 1][0]), name); assert.match(color, /^#[0-9a-f]{6}$/); });
  }
});
test('the wheel joins at its ends and hits its stops', () => {
  for (const stops of Object.values(PALETTES)) {
    near(colorAt(stops, 0), colorAt(stops, 1), 1e-9);
    near(colorAt(stops, -0.25), colorAt(stops, 0.75), 1e-9);
  }
  near(colorAt([[0, '#000000'], [0.5, '#ffffff']], 0.25), [0.5, 0.5, 0.5], 1e-9);
  near(colorAt([[0, '#000000'], [0.5, '#ffffff']], 0.75), [0.5, 0.5, 0.5], 1e-9);
  near(colorAt(PROJECT_COLORS, 0.051), [1, 1, 84 / 255], 1e-9);
});
test('eight waves, blurred like the original, add up to the blurred wheel', () => {
  const soft = PROJECT.blur / FILM.wave; // as a part of a turn
  for (const [name, stops] of Object.entries({ ...PALETTES, night: PROJECT_COLORS })) {
    const { mean, cos, sin } = waves(stops);
    for (let at = 0; at < 1; at += 0.05) {
      const direct = [0, 0, 0];
      let weight = 0;
      for (let d = -0.2; d <= 0.2; d += 0.002) { const w = Math.exp(-0.5 * (d / soft) ** 2); weight += w; colorAt(stops, at + d).forEach((v, c) => { direct[c] += v * w; }); }
      const sum = mean.map((m, c) => { let v = m; for (let k = 1; k <= WAVES; k++) { const i = (k - 1) * 3 + c, a = 2 * Math.PI * k * at; v += Math.exp(-2 * (Math.PI * k * soft) ** 2) * (cos[i] * Math.cos(a) + sin[i] * Math.sin(a)); } return v; });
      sum.forEach((v, c) => assert.ok(Math.abs(v - direct[c] / weight) < 0.02, `${name} at ${at.toFixed(2)}: ${v} is not ${direct[c] / weight}`));
    }
  }
});
test('the grid of the warp has a direction for every corner', () => {
  assert.equal(FILM.grid.length, FILM.size ** 2 * 2);
  for (let i = 0; i < FILM.grid.length; i += 2) assert.ok(Math.hypot(FILM.grid[i], FILM.grid[i + 1]) > 0);
});
