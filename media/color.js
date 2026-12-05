// CSS color parsing for project theme colors: hex, rgb(), hsl(), oklch(), oklab(), white/black.
// Plain script so it runs in the webview, in the extension host and under node (for tests).
(function (root) {
  const KEYWORDS = { white: [1, 1, 1], black: [0, 0, 0] };

  /** Parses a CSS number token; percentages are scaled so that 100% = `pctOf`. */
  function num(token, pctOf) {
    if (token === undefined || token === 'none') return 0;
    const m = /^(-?[\d.]+(?:e-?\d+)?)(%|deg)?$/i.exec(token);
    if (!m) return NaN;
    const n = parseFloat(m[1]);
    return m[2] === '%' ? (n / 100) * pctOf : n;
  }

  /** "fn(a b c / d)" or "fn(a, b, c, d)" -> ['a', 'b', 'c'] (alpha dropped). */
  function args(body) {
    return body.split('/')[0].trim().split(/[\s,]+/).filter(Boolean).slice(0, 3);
  }

  function linearToSrgb(x) {
    return x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055;
  }
  function srgbToLinear(x) {
    return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  }

  function oklabToSrgb(L, a, b) {
    const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
    const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
    const s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
    return [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ].map(linearToSrgb);
  }

  function srgbToOklab(rgb) {
    const [r, g, b] = rgb.map(srgbToLinear);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ];
  }

  function hslToSrgb(h, s, l) {
    const f = (n) => {
      const k = (n + h / 30) % 12;
      return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    };
    return [f(0), f(8), f(4)];
  }

  /** Parses a color into { rgb: [r, g, b] in 0..1 (unclamped), oklch?: [l, c, h] } or undefined. */
  function parse(value) {
    const v = String(value || '').trim().toLowerCase();
    if (KEYWORDS[v]) return { rgb: KEYWORDS[v].slice() };

    let m = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(v);
    if (m) {
      let h = m[1];
      if (h.length <= 4) h = h.split('').map((c) => c + c).join('');
      return { rgb: [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) };
    }

    m = /^([a-z]+)\((.*)\)$/.exec(v);
    if (!m) return undefined;
    const [fn, body] = [m[1], m[2]];
    const a = args(body);
    if (a.length < 3) return undefined;
    let out;
    if (fn === 'rgb' || fn === 'rgba') {
      out = { rgb: a.map((t) => num(t, 255) / 255) };
    } else if (fn === 'hsl' || fn === 'hsla') {
      out = { rgb: hslToSrgb(num(a[0], 360), num(a[1], 1), num(a[2], 1)) };
    } else if (fn === 'oklch') {
      const [L, C, H] = [num(a[0], 1), num(a[1], 0.4), num(a[2], 360)];
      const rad = (H * Math.PI) / 180;
      out = { rgb: oklabToSrgb(L, C * Math.cos(rad), C * Math.sin(rad)), oklch: [L, C, H] };
    } else if (fn === 'oklab') {
      out = { rgb: oklabToSrgb(num(a[0], 1), num(a[1], 0.4), num(a[2], 0.4)) };
    } else {
      return undefined;
    }
    return out.rgb.some(isNaN) || (out.oklch && out.oklch.some(isNaN)) ? undefined : out;
  }

  /** '#rrggbb' for any supported color (clamped to sRGB), else undefined. */
  function toHex(value) {
    const p = parse(value);
    if (!p) return undefined;
    return '#' + p.rgb.map((x) => Math.round(Math.min(1, Math.max(0, x)) * 255).toString(16).padStart(2, '0')).join('');
  }

  /** { l, c, h } in OKLCH for any supported color, else undefined. */
  function toOklch(value) {
    const p = parse(value);
    if (!p) return undefined;
    if (p.oklch) return { l: p.oklch[0], c: p.oklch[1], h: ((p.oklch[2] % 360) + 360) % 360 };
    const [L, a, b] = srgbToOklab(p.rgb.map((x) => Math.min(1, Math.max(0, x))));
    const h = (Math.atan2(b, a) * 180) / Math.PI;
    return { l: L, c: Math.sqrt(a * a + b * b), h: (h + 360) % 360 };
  }

  const api = { toHex, toOklch };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TWColor = api;
})(typeof window !== 'undefined' ? window : globalThis);
