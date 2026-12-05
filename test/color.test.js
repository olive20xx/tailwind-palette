const assert = require('assert');
const { toHex, toOklch } = require('../media/color.js');

// Tailwind's own oklch sources convert to the hex values in PALETTE.
assert.strictEqual(toHex('oklch(62.3% 0.214 259.815)'), '#2b7fff'); // blue-500
assert.strictEqual(toHex('oklch(0.623 0.214 259.815deg / 50%)'), '#2b7fff'); // alpha is ignored

assert.strictEqual(toHex('#2B7FFF'), '#2b7fff');
assert.strictEqual(toHex('#fff'), '#ffffff');
assert.strictEqual(toHex('#2b7fff80'), '#2b7fff');
assert.strictEqual(toHex('rgb(43 127 255)'), '#2b7fff');
assert.strictEqual(toHex('rgba(43, 127, 255, 0.5)'), '#2b7fff');
assert.strictEqual(toHex('rgb(100% 0% 0%)'), '#ff0000');
assert.strictEqual(toHex('hsl(0 100% 50%)'), '#ff0000');
assert.strictEqual(toHex('hsl(120, 100%, 25%)'), '#008000');
assert.strictEqual(toHex('white'), '#ffffff');
assert.strictEqual(toHex('oklab(0.628 0.225 0.126)'), '#ff0000');

// Out-of-gamut oklch clamps rather than failing.
assert.match(toHex('oklch(0.7 0.4 150)'), /^#[0-9a-f]{6}$/);

for (const bad of ['color-mix(in srgb, red, blue)', 'var(--x)', 'currentColor', 'transparent', '#12', 'rgb(a b c)', '']) {
  assert.strictEqual(toHex(bad), undefined, bad);
}

const blue = toOklch('#2b7fff');
assert.ok(Math.abs(blue.h - 259.8) < 1.5 && blue.c > 0.2, JSON.stringify(blue));
assert.ok(toOklch('#808080').c < 0.001);
assert.deepStrictEqual(toOklch('oklch(50% 0.1 -30)'), { l: 0.5, c: 0.1, h: 330 });

console.log('color tests passed');
