// Reads Tailwind v4 `@theme` color variables out of CSS text. No `vscode` import, so tests can load it under node.

/* eslint-disable @typescript-eslint/no-var-requires */
const Color: { toHex(value: string): string | undefined } = require('../media/color.js');
const Palette: { NAMES: string[]; SHADES: number[]; PALETTE: Record<string, string[]> } = require('../media/palette.js');

/** Shade key -> CSS value, or null where the theme removed that shade with `initial`. */
export type Shades = Record<string, string | null>;

export interface Theme {
  /** Colors the project defines or changes, in the order first declared. Shade keys are numbers or 'DEFAULT'. */
  colors: Record<string, Shades>;
  /** `--color-*: initial` was used: no Tailwind defaults. */
  resetAll: boolean;
  /** Tailwind colors removed with `--color-<name>-*: initial`. */
  resetNames: string[];
}

export function emptyTheme(): Theme {
  return { colors: {}, resetAll: false, resetNames: [] };
}

/** Top-level text of every `@theme { ... }` block; nested blocks (e.g. @keyframes) are left out. */
function themeBlocks(css: string): string[] {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const blocks: string[] = [];
  const start = /@theme\b[^{;]*\{/g;
  let m: RegExpExecArray | null;
  while ((m = start.exec(text))) {
    let depth = 1;
    let body = '';
    let i = start.lastIndex;
    for (; i < text.length && depth > 0; i++) {
      const ch = text[i];
      if (ch === '{') {
        depth++;
        body += ';';
      } else if (ch === '}') {
        depth--;
      } else if (depth === 1) {
        body += ch;
      }
    }
    blocks.push(body);
    start.lastIndex = i;
  }
  return blocks;
}

/** Splits `brand-500` into ['brand', '500'] and `mint` into ['mint', 'DEFAULT']. */
function splitName(v: string): [string, string] {
  const m = /^(.+)-(\d+)$/.exec(v);
  return m ? [m[1], String(Number(m[2]))] : [v, 'DEFAULT'];
}

/** Adds the color variables in `css` to `theme`, in order, so later declarations and resets win. */
export function parseCss(css: string, theme: Theme = emptyTheme()): Theme {
  for (const body of themeBlocks(css)) {
    for (const decl of body.split(';')) {
      const m = /^\s*--(color-[^\s:]+|\*)\s*:\s*([\s\S]*?)\s*$/.exec(decl);
      if (!m) continue;
      const [prop, value] = [m[1], m[2]];
      const initial = value.toLowerCase() === 'initial';

      if (prop === '*' || prop === 'color-*') {
        if (initial) Object.assign(theme, { colors: {}, resetAll: true, resetNames: [] });
        continue;
      }
      const v = prop.slice('color-'.length);
      if (v.endsWith('-*')) {
        if (initial) {
          const name = v.slice(0, -2);
          delete theme.colors[name];
          if (!theme.resetNames.includes(name)) theme.resetNames.push(name);
        }
        continue;
      }
      const [name, shade] = splitName(v);
      (theme.colors[name] ??= {})[shade] = initial ? null : value;
    }
  }
  return theme;
}

/**
 * Resolves `var(--color-...)` references (to the project's colors or Tailwind's) and drops values that
 * aren't a color the palette can show, such as `color-mix(...)` or `currentColor`.
 */
export function resolveTheme(theme: Theme): { theme: Theme; warnings: string[] } {
  const warnings: string[] = [];

  function lookup(name: string, shade: string, depth: number): string | undefined {
    const own = theme.colors[name]?.[shade];
    if (own !== undefined) return own === null ? undefined : resolve(own, depth + 1);
    if (theme.resetAll || theme.resetNames.includes(name) || !Palette.PALETTE[name]) return undefined;
    const i = Palette.SHADES.indexOf(Number(shade));
    return i < 0 ? undefined : '#' + Palette.PALETTE[name][i];
  }

  function resolve(value: string, depth: number): string | undefined {
    if (depth > 10) return undefined;
    const ref = /^var\(\s*--color-([a-z0-9-]+?)(?:-(\d+))?\s*(?:,\s*([\s\S]+))?\)$/i.exec(value.trim());
    if (ref) {
      const found = lookup(ref[1], ref[2] ? String(Number(ref[2])) : 'DEFAULT', depth);
      return found ?? (ref[3] !== undefined ? resolve(ref[3], depth + 1) : undefined);
    }
    return Color.toHex(value) ? value.trim() : undefined;
  }

  const colors: Record<string, Shades> = {};
  for (const [name, shades] of Object.entries(theme.colors)) {
    const out: Shades = {};
    for (const [shade, value] of Object.entries(shades)) {
      if (value === null) {
        out[shade] = null;
        continue;
      }
      const resolved = resolve(value, 0);
      if (resolved === undefined) {
        const prop = shade === 'DEFAULT' ? name : `${name}-${shade}`;
        warnings.push(`Skipped --color-${prop}: ${value} (not a color the palette can show)`);
      } else {
        out[shade] = resolved;
      }
    }
    if (Object.keys(out).length) colors[name] = out;
  }
  return { theme: { colors, resetAll: theme.resetAll, resetNames: theme.resetNames.slice() }, warnings };
}
