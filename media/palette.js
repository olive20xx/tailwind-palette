// Tailwind CSS v4 default palette (v4.2+: includes taupe, mauve, mist, olive; hex converted from the oklch source values) + hue-family search.
// Plain script so it runs in the webview and under node (for tests).
(function (root) {
  const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

  // Hex values (no '#') per shade, in SHADES order.
  const PALETTE = {
    red: ['fef2f2', 'ffe2e2', 'ffc9c9', 'ffa2a2', 'ff6467', 'fb2c36', 'e7000b', 'c10007', '9f0712', '82181a', '460809'],
    orange: ['fff7ed', 'ffedd4', 'ffd6a7', 'ffb86a', 'ff8904', 'ff6900', 'f54900', 'ca3500', '9f2d00', '7e2a0c', '441306'],
    amber: ['fffbeb', 'fef3c6', 'fee685', 'ffd230', 'ffb900', 'fe9a00', 'e17100', 'bb4d00', '973c00', '7b3306', '461901'],
    yellow: ['fefce8', 'fef9c2', 'fff085', 'ffdf20', 'fdc700', 'f0b100', 'd08700', 'a65f00', '894b00', '733e0a', '432004'],
    lime: ['f7fee7', 'ecfcca', 'd8f999', 'bbf451', '9ae600', '7ccf00', '5ea500', '497d00', '3c6300', '35530e', '192e03'],
    green: ['f0fdf4', 'dcfce7', 'b9f8cf', '7bf1a8', '05df72', '00c950', '00a63e', '008236', '016630', '0d542b', '032e15'],
    emerald: ['ecfdf5', 'd0fae5', 'a4f4cf', '5ee9b5', '00d492', '00bc7d', '009966', '007a55', '006045', '004f3b', '002c22'],
    teal: ['f0fdfa', 'cbfbf1', '96f7e4', '46ecd5', '00d5be', '00bba7', '009689', '00786f', '005f5a', '0b4f4a', '022f2e'],
    cyan: ['ecfeff', 'cefafe', 'a2f4fd', '53eafd', '00d3f2', '00b8db', '0092b8', '007595', '005f78', '104e64', '053345'],
    sky: ['f0f9ff', 'dff2fe', 'b8e6fe', '74d4ff', '00bcff', '00a6f4', '0084d1', '0069a8', '00598a', '024a70', '052f4a'],
    blue: ['eff6ff', 'dbeafe', 'bedbff', '8ec5ff', '51a2ff', '2b7fff', '155dfc', '1447e6', '193cb8', '1c398e', '162456'],
    indigo: ['eef2ff', 'e0e7ff', 'c6d2ff', 'a3b3ff', '7c86ff', '615fff', '4f39f6', '432dd7', '372aac', '312c85', '1e1a4d'],
    violet: ['f5f3ff', 'ede9fe', 'ddd6ff', 'c4b4ff', 'a684ff', '8e51ff', '7f22fe', '7008e7', '5d0ec0', '4d179a', '2f0d68'],
    purple: ['faf5ff', 'f3e8ff', 'e9d4ff', 'dab2ff', 'c27aff', 'ad46ff', '9810fa', '8200db', '6e11b0', '59168b', '3c0366'],
    fuchsia: ['fdf4ff', 'fae8ff', 'f6cfff', 'f4a8ff', 'ed6aff', 'e12afb', 'c800de', 'a800b7', '8a0194', '721378', '4b004f'],
    pink: ['fdf2f8', 'fce7f3', 'fccee8', 'fda5d5', 'fb64b6', 'f6339a', 'e60076', 'c6005c', 'a3004c', '861043', '510424'],
    rose: ['fff1f2', 'ffe4e6', 'ffccd3', 'ffa1ad', 'ff637e', 'ff2056', 'ec003f', 'c70036', 'a50036', '8b0836', '4d0218'],
    slate: ['f8fafc', 'f1f5f9', 'e2e8f0', 'cad5e2', '90a1b9', '62748e', '45556c', '314158', '1d293d', '0f172b', '020618'],
    gray: ['f9fafb', 'f3f4f6', 'e5e7eb', 'd1d5dc', '99a1af', '6a7282', '4a5565', '364153', '1e2939', '101828', '030712'],
    zinc: ['fafafa', 'f4f4f5', 'e4e4e7', 'd4d4d8', '9f9fa9', '71717b', '52525c', '3f3f46', '27272a', '18181b', '09090b'],
    neutral: ['fafafa', 'f5f5f5', 'e5e5e5', 'd4d4d4', 'a1a1a1', '737373', '525252', '404040', '262626', '171717', '0a0a0a'],
    stone: ['fafaf9', 'f5f5f4', 'e7e5e4', 'd6d3d1', 'a6a09b', '79716b', '57534d', '44403b', '292524', '1c1917', '0c0a09'],
    taupe: ['fbfaf9', 'f3f1f1', 'e8e4e3', 'd8d2d0', 'aba09c', '7c6d67', '5b4f4b', '473c39', '2b2422', '1d1816', '0c0a09'],
    mauve: ['fafafa', 'f3f1f3', 'e7e4e7', 'd7d0d7', 'a89ea9', '79697b', '594c5b', '463947', '2a212c', '1d161e', '0c090c'],
    mist: ['f9fbfb', 'f1f3f3', 'e3e7e8', 'd0d6d8', '9ca8ab', '67787c', '4b585b', '394447', '22292b', '161b1d', '090b0c'],
    olive: ['fbfbf9', 'f4f4f0', 'e8e8e3', 'd8d8d0', 'abab9c', '7c7c67', '5b5b4b', '474739', '2b2b22', '1d1d16', '0c0c09'],
  };

  const NAMES = Object.keys(PALETTE);

  // Hue families. Searching any member shows every color in every family it belongs to,
  // so "blue" -> teal/cyan/sky/blue/indigo and "cyan" -> the same. Edit freely.
  // Users can add their own with the tailwindPalette.families setting.
  const FAMILIES = [
    ['slate', 'gray', 'zinc', 'neutral', 'stone', 'taupe', 'mauve', 'mist', 'olive'],
    ['red', 'rose', 'pink', 'orange'],
    ['orange', 'amber', 'yellow', 'red'],
    ['lime', 'green', 'emerald', 'teal', 'olive', 'mist'],
    ['cyan', 'sky', 'blue', 'indigo', 'teal'],
    ['indigo', 'violet', 'purple', 'fuchsia', 'mauve'],
    ['fuchsia', 'pink', 'rose'],
  ];

  const ALIASES = { grey: 'gray' };

  // Auto-assigning families: a project color joins the families of a Tailwind color, picked by OKLCH chroma:
  // below GRAY_CHROMA -> gray; below NEUTRAL_CHROMA -> the tinted neutral nearest in hue (a dark olive-green
  // -> olive, which is in both the neutral and green families); otherwise the colorful one nearest in hue.
  const NEUTRALS = ['slate', 'gray', 'zinc', 'neutral', 'stone', 'taupe', 'mauve', 'mist', 'olive'];
  const GRAY_CHROMA = 0.01;
  const NEUTRAL_CHROMA = 0.05;

  const Color = typeof module !== 'undefined' && module.exports ? require('./color.js') : root.TWColor;

  // OKLCH hue of each Tailwind color at 500, for auto-assigning families.
  const hueRef = (name) => ({ name, h: Color.toOklch('#' + PALETTE[name][SHADES.indexOf(500)]).h });
  const HUE_REFS = NAMES.filter((n) => !NEUTRALS.includes(n)).map(hueRef);
  const NEUTRAL_REFS = NEUTRALS.filter((n) => n !== 'neutral').map(hueRef); // `neutral` has no hue

  function nearestHue(refs, h) {
    return refs.reduce((a, b) => (hueDistance(b.h, h) < hueDistance(a.h, h) ? b : a)).name;
  }

  function hueDistance(a, b) {
    const d = Math.abs(a - b) % 360;
    return d > 180 ? 360 - d : d;
  }

  /** Shade keys of a shades object: 'DEFAULT' first, then numbers ascending. */
  function sortShades(shades) {
    return Object.keys(shades)
      .map((k) => (k === 'DEFAULT' ? k : Number(k)))
      .sort((a, b) => (a === 'DEFAULT' ? -1 : b === 'DEFAULT' ? 1 : a - b));
  }

  /** The shade of `shades` to show when `wanted` is on display: itself, else the nearest number, else DEFAULT. */
  function nearestShade(shades, wanted) {
    const keys = sortShades(shades);
    if (keys.includes(wanted)) return wanted;
    const nums = keys.filter((k) => k !== 'DEFAULT');
    if (!nums.length) return keys[0];
    return nums.reduce((best, k) => (Math.abs(k - wanted) < Math.abs(best - wanted) ? k : best));
  }

  /**
   * Families with project colors added: each project color not already listed in one joins every family of
   * the Tailwind color it is closest to (see NEUTRALS above).
   */
  function assignFamilies(colors, families) {
    const listed = new Set(families.flat());
    const out = families.map((f) => f.slice());
    for (const color of colors) {
      if (color.source !== 'project' || listed.has(color.name)) continue;
      const lch = Color.toOklch(color.shades[nearestShade(color.shades, 500)]);
      if (!lch) continue;
      const ref =
        lch.c < GRAY_CHROMA ? 'gray' : nearestHue(lch.c < NEUTRAL_CHROMA ? NEUTRAL_REFS : HUE_REFS, lch.h);
      out.forEach((family) => family.includes(ref) && family.push(color.name));
    }
    return out;
  }

  /** The name in `names` the query most directly refers to: exact, then prefix, then substring. */
  function bestMatch(query, names) {
    let q = String(query || '').trim().toLowerCase();
    if (!q) return undefined;
    q = ALIASES[q] || q;
    return (
      names.find((n) => n === q) ||
      names.find((n) => n.startsWith(q)) ||
      names.find((n) => n.includes(q))
    );
  }

  /**
   * The colors to offer: Tailwind's, adjusted by the project's theme, plus the project's own.
   * @param opts.theme        { colors: {name: {shade|'DEFAULT': cssValue|null}}, resetAll, resetNames } (see src/themeParser.ts)
   * @param opts.families     extra families, added to FAMILIES
   * @param opts.autoFamilies add project colors to families by hue (default true)
   */
  function createPalette(opts) {
    const o = opts || {};
    const theme = o.theme || {};
    const resetNames = theme.resetNames || [];
    const colors = new Map();

    for (const name of NAMES) {
      if (theme.resetAll || resetNames.includes(name)) continue;
      const shades = {};
      SHADES.forEach((shade, i) => (shades[shade] = '#' + PALETTE[name][i]));
      colors.set(name, { name, source: 'tailwind', shades });
    }

    const project = [];
    for (const [name, defined] of Object.entries(theme.colors || {})) {
      const existing = colors.get(name);
      const color = existing || { name, source: 'project', shades: {} };
      for (const [shade, value] of Object.entries(defined)) {
        if (value == null) delete color.shades[shade];
        else color.shades[shade] = value;
      }
      if (!Object.keys(color.shades).length) colors.delete(name);
      else if (!existing) project.push(color);
    }

    const list = project.concat([...colors.values()]);
    const names = list.map((c) => c.name);
    const byName = new Map(list.map((c) => [c.name, c]));

    const baseFamilies = FAMILIES.concat(Array.isArray(o.families) ? o.families : []);
    const families = o.autoFamilies === false ? baseFamilies : assignFamilies(list, baseFamilies);
    // Search also matches names that aren't shown (Tailwind colors the theme hid, words in families),
    // so `red` still finds red's family when red itself is hidden.
    const searchable = [...new Set(names.concat(NAMES, families.flat()))];

    /** Names of colors to show for a query, project colors first. Empty query = everything. */
    function matchColors(query) {
      let q = String(query || '').trim().toLowerCase();
      if (!q) return names.slice();
      q = ALIASES[q] || q;
      const direct = searchable.filter((n) => n.includes(q));
      const result = new Set(direct);
      for (const family of families) {
        if (family.some((n) => direct.includes(n))) family.forEach((n) => result.add(n));
      }
      return names.filter((n) => result.has(n));
    }

    const value = (name, shade) => byName.has(name) ? byName.get(name).shades[shade] : undefined;

    return {
      names,
      families,
      matchColors,
      source: (name) => byName.get(name) && byName.get(name).source,
      shadesOf: (name) => (byName.has(name) ? sortShades(byName.get(name).shades) : []),
      shadeFor: (name, wanted) => (byName.has(name) ? nearestShade(byName.get(name).shades, wanted) : undefined),
      value,
      hex: (name, shade) => Color.toHex(value(name, shade)),
    };
  }

  // The plain Tailwind palette, for callers that don't have a project theme.
  const DEFAULTS = createPalette({ autoFamilies: false });
  const matchColors = DEFAULTS.matchColors;
  const hex = DEFAULTS.hex;

  const api = { SHADES, PALETTE, NAMES, FAMILIES, createPalette, assignFamilies, matchColors, bestMatch, hex };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TWPalette = api;
})(typeof window !== 'undefined' ? window : globalThis);
