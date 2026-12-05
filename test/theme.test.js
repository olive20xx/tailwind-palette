const assert = require('assert');
const { parseCss, resolveTheme, emptyTheme } = require('../out/themeParser.js');
const { createPalette } = require('../media/palette.js');

const resolved = (css) => resolveTheme(parseCss(css));

// Shades, single colors, @theme modifiers, comments and nested blocks.
{
  const { theme, warnings } = resolved(`
    @import "tailwindcss";
    /* @theme { --color-commented: #000; } */
    .x { --color-outside: #000; }
    @theme inline {
      --color-brand-100: #e0f2ff;
      --color-brand-500: oklch(0.62 0.19 255);
      --color-brand-dark: #003;
      --color-mint: #3ab09e;
      --font-sans: Inter, sans-serif;
      @keyframes pulse { 50% { --color-nested: #000; } }
    }
    @theme { --color-mint-700: rgb(10 90 80); }
  `);
  assert.deepStrictEqual(theme.colors, {
    brand: { 100: '#e0f2ff', 500: 'oklch(0.62 0.19 255)' },
    'brand-dark': { DEFAULT: '#003' },
    mint: { DEFAULT: '#3ab09e', 700: 'rgb(10 90 80)' },
  });
  assert.strictEqual(theme.resetAll, false);
  assert.deepStrictEqual(warnings, []);
}

// Resets: everything, one color, one shade. Order matters.
{
  const { theme } = resolved(`@theme {
    --color-early: #111;
    --color-*: initial;
    --color-brand: #222;
    --color-red-*: initial;
    --color-pink-500: initial;
  }`);
  assert.strictEqual(theme.resetAll, true);
  assert.deepStrictEqual(theme.resetNames, ['red']);
  assert.deepStrictEqual(theme.colors, { brand: { DEFAULT: '#222' }, pink: { 500: null } });
  assert.strictEqual(resolved('@theme { --*: initial; }').theme.resetAll, true);
}

// var() references: to project colors, to Tailwind's, with fallbacks; unsupported values are skipped.
{
  const { theme, warnings } = resolved(`@theme {
    --color-brand-500: #3355ff;
    --color-primary: var(--color-brand-500);
    --color-chain: var(--color-primary);
    --color-sea: var(--color-blue-600);
    --color-fb: var(--color-missing, #123456);
    --color-mixed: color-mix(in oklab, red 50%, blue);
    --color-current: currentColor;
    --color-loop: var(--color-loop);
  }`);
  assert.strictEqual(theme.colors.primary.DEFAULT, '#3355ff');
  assert.strictEqual(theme.colors.chain.DEFAULT, '#3355ff');
  assert.strictEqual(theme.colors.sea.DEFAULT, '#155dfc');
  assert.strictEqual(theme.colors.fb.DEFAULT, '#123456');
  for (const gone of ['mixed', 'current', 'loop']) assert.strictEqual(theme.colors[gone], undefined, gone);
  assert.strictEqual(warnings.length, 3);
  // A reference to a Tailwind color that the theme removed doesn't resolve.
  assert.strictEqual(resolved('@theme { --color-blue-*: initial; --color-x: var(--color-blue-500); }').theme.colors.x, undefined);
}

// Several files merge in order, later ones winning.
{
  const theme = parseCss('@theme { --color-brand-500: #111; --color-a: #aaa; }', emptyTheme());
  parseCss('@theme { --color-brand-500: #222; }', theme);
  assert.deepStrictEqual(resolveTheme(theme).theme.colors, { brand: { 500: '#222' }, a: { DEFAULT: '#aaa' } });
}

// The palette built from a theme.
{
  const { theme } = resolved(`@theme {
    --color-brand-100: #e0f2ff;
    --color-brand-500: oklch(0.62 0.19 255);
    --color-mint: #3ab09e;
    --color-cream: #fdf6e3;
    --color-blue-500: #000000;
    --color-red-*: initial;
  }`);
  const pal = createPalette({ theme });
  assert.deepStrictEqual(pal.names.slice(0, 4), ['brand', 'mint', 'cream', 'orange']); // project first; red removed
  assert.strictEqual(pal.source('blue'), 'tailwind'); // an override changes the default, not a new color
  assert.strictEqual(pal.value('blue', 500), '#000000');
  assert.deepStrictEqual(pal.shadesOf('brand'), [100, 500]);
  assert.strictEqual(pal.shadeFor('brand', 300), 100); // nearest, lower on a tie
  assert.strictEqual(pal.shadeFor('brand', 400), 500);
  assert.strictEqual(pal.shadeFor('mint', 300), 'DEFAULT');

  // Auto families: brand (blue) and mint (teal) join hue families, cream (near-gray) joins the neutrals.
  assert.ok(pal.matchColors('cyan').includes('brand'));
  assert.ok(pal.matchColors('green').includes('mint') && pal.matchColors('cyan').includes('mint'));
  assert.ok(pal.matchColors('gray').includes('cream'));
  assert.ok(pal.matchColors('brand').includes('sky'));

  // Turned off: project colors only match by name.
  assert.deepStrictEqual(createPalette({ theme, autoFamilies: false }).matchColors('brand'), ['brand']);

  // Manual families replace the built-in ones, and listed colors are not auto-assigned.
  const manual = createPalette({ theme, families: [['brand', 'red', 'orange']] });
  assert.deepStrictEqual(manual.matchColors('orange'), ['brand', 'orange']); // red was removed by the theme
  assert.ok(!manual.matchColors('cyan').includes('brand'));
  assert.deepStrictEqual(manual.matchColors('mint'), ['mint']); // no family has teal in it, so mint joins none
  const extended = createPalette({ theme, families: [['teal', 'cyan']] });
  assert.ok(extended.matchColors('cyan').includes('mint')); // not listed, so still auto-assigned (next to teal)
}

// No theme: identical to the plain palette.
{
  const { matchColors, NAMES } = require('../media/palette.js');
  const pal = createPalette({ theme: resolveTheme(emptyTheme()).theme });
  assert.deepStrictEqual(pal.names, NAMES);
  for (const q of ['blue', 'grey', 'gre', 'zzz']) assert.deepStrictEqual(pal.matchColors(q), matchColors(q), q);
}

console.log('theme tests passed');
