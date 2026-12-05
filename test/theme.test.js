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

  // Hidden colors still find their family: red is hidden, but `red` shows rose, orange and the rest.
  const reds = pal.matchColors('red');
  assert.ok(!reds.includes('red') && reds.includes('rose') && reds.includes('orange'), reds.join());

  // Extra families are added to the built-in ones, and listed colors are not auto-assigned.
  const extra = createPalette({ theme, families: [['green', 'brand']] });
  assert.ok(extra.matchColors('green').includes('brand'));
  assert.ok(extra.matchColors('green').includes('lime')); // built-in family still there
  assert.ok(!extra.matchColors('cyan').includes('brand')); // brand is listed, so not auto-assigned to blue
  assert.deepStrictEqual(extra.matchColors('brand'), ['brand', 'green']);
  assert.ok(extra.matchColors('cyan').includes('mint')); // mint isn't listed: still auto-assigned
  // Words in a family that aren't colors work as search terms.
  assert.deepStrictEqual(createPalette({ families: [['forest', 'green']] }).matchColors('forest'), ['green']);
}

// Near-gray colors: a tinted one joins the families of the nearest tinted neutral, a true gray only the neutrals.
{
  const { theme } = resolved('@theme { --color-lcd-dark: #1f2a10; --color-lead: #777777; }');
  const pal = createPalette({ theme });
  assert.ok(pal.matchColors('green').includes('lcd-dark'));
  assert.ok(pal.matchColors('gray').includes('lcd-dark'));
  assert.ok(pal.matchColors('gray').includes('lead'));
  for (const q of ['green', 'blue', 'red', 'violet']) assert.ok(!pal.matchColors(q).includes('lead'), q);
}

// Numbers in names: a shade only when it's a Tailwind shade or the name has several numbered variables.
{
  const { theme } = resolved(`@theme {
    --color-team-2: #f00;
    --color-step-1: #111; --color-step-2: #222; --color-step-12: #ccc;
    --color-solo-500: #333;
    --color-h1: #444;
  }`);
  assert.deepStrictEqual(theme.colors, {
    'team-2': { DEFAULT: '#f00' },
    step: { 1: '#111', 2: '#222', 12: '#ccc' },
    solo: { 500: '#333' },
    h1: { DEFAULT: '#444' },
  });
  // A reset clears every variable under that name, including ones like `brand-dark`.
  const reset = resolved('@theme { --color-brand-500: #111; --color-brand-dark: #222; --color-brand-*: initial; }');
  assert.deepStrictEqual(reset.theme.colors, {});
}

// No theme: identical to the plain palette.
{
  const { matchColors, NAMES } = require('../media/palette.js');
  const pal = createPalette({ theme: resolveTheme(emptyTheme()).theme });
  assert.deepStrictEqual(pal.names, NAMES);
  for (const q of ['blue', 'grey', 'gre', 'zzz']) assert.deepStrictEqual(pal.matchColors(q), matchColors(q), q);
}

console.log('theme tests passed');
