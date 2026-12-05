const assert = require('assert');
const { matchColors, bestMatch, PALETTE, SHADES, NAMES } = require('../media/palette.js');

// Every color has all 11 shades, each a 6-digit hex.
for (const name of NAMES) {
  assert.strictEqual(PALETTE[name].length, SHADES.length, name);
  PALETTE[name].forEach((h) => assert.match(h, /^[0-9a-f]{6}$/, name));
}
assert.strictEqual(NAMES.length, 26);

assert.deepStrictEqual(matchColors(''), NAMES);

const blues = ['teal', 'cyan', 'sky', 'blue', 'indigo'];
assert.deepStrictEqual(matchColors('blue'), blues);
assert.deepStrictEqual(matchColors('cyan'), blues); // cyan shows teal, sky, blue and indigo too
assert.deepStrictEqual(matchColors('SKY '), blues); // case/space-insensitive

assert.deepStrictEqual(matchColors('grey'), ['slate', 'gray', 'zinc', 'neutral', 'stone', 'taupe', 'mauve', 'mist', 'olive']);
assert.deepStrictEqual(matchColors('zzz'), []);
assert.ok(matchColors('gre').includes('green')); // partial match
assert.ok(matchColors('gre').includes('teal')); // via the green family

assert.strictEqual(PALETTE.blue[SHADES.indexOf(500)], '2b7fff');
console.log('search tests passed');

// The highlighted color is the one typed, not the first in its family.
assert.strictEqual(bestMatch('cyan', matchColors('cyan')), 'cyan');
assert.strictEqual(bestMatch('grey', matchColors('grey')), 'gray');
assert.strictEqual(bestMatch('ind', matchColors('ind')), 'indigo');
assert.strictEqual(bestMatch('zzz', matchColors('zzz')), undefined);
