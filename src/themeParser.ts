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

/** What `parseCss` collects: variable names without `--color-` (e.g. `brand-500`), in declaration order. */
export interface ParsedTheme {
  /** CSS value, or null where the theme removed that variable with `initial`. */
  vars: Map<string, string | null>;
  resetAll: boolean;
  resetNames: string[];
}

export function emptyTheme(): ParsedTheme {
  return { vars: new Map(), resetAll: false, resetNames: [] };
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

const NUMBERED = /^(.+)-(\d+)$/;

/**
 * Splits each variable name into [color, shade]. `name-N` is a shade of `name` when N is a Tailwind shade
 * (`brand-500`) or `name` has several numbered variables (`gray-1` … `gray-12`). Otherwise the number is
 * part of the name (`team-2` on its own), and the shade is 'DEFAULT', as for `mint`.
 */
function groupShades(names: string[]): Map<string, [string, string]> {
  const numbered = new Map<string, number>();
  for (const n of names) {
    const m = NUMBERED.exec(n);
    if (m) numbered.set(m[1], (numbered.get(m[1]) ?? 0) + 1);
  }
  const out = new Map<string, [string, string]>();
  for (const n of names) {
    const m = NUMBERED.exec(n);
    const shade = m && Number(m[2]);
    if (m && (Palette.SHADES.includes(shade as number) || numbered.get(m[1])! >= 2)) {
      out.set(n, [m[1], String(shade)]);
    } else {
      out.set(n, [n, 'DEFAULT']);
    }
  }
  return out;
}

/** Adds the color variables in `css` to `theme`, in order, so later declarations and resets win. */
export function parseCss(css: string, theme: ParsedTheme = emptyTheme()): ParsedTheme {
  for (const body of themeBlocks(css)) {
    for (const decl of body.split(';')) {
      const m = /^\s*--(color-[^\s:]+|\*)\s*:\s*([\s\S]*?)\s*$/.exec(decl);
      if (!m) continue;
      const [prop, value] = [m[1], m[2]];
      const initial = value.toLowerCase() === 'initial';

      if (prop === '*' || prop === 'color-*') {
        if (initial) Object.assign(theme, { vars: new Map(), resetAll: true, resetNames: [] });
        continue;
      }
      const v = prop.slice('color-'.length);
      if (v.endsWith('-*')) {
        if (initial) {
          const name = v.slice(0, -2);
          for (const key of [...theme.vars.keys()]) {
            if (key === name || key.startsWith(name + '-')) theme.vars.delete(key);
          }
          if (!theme.resetNames.includes(name)) theme.resetNames.push(name);
        }
        continue;
      }
      theme.vars.delete(v); // re-declaring moves it to the end, as in CSS
      theme.vars.set(v, initial ? null : value);
    }
  }
  return theme;
}

/**
 * Resolves `var(--color-...)` references (to the project's colors or Tailwind's) and drops values that
 * aren't a color the palette can show, such as `color-mix(...)` or `currentColor`.
 */
export function resolveTheme(parsed: ParsedTheme): { theme: Theme; warnings: string[] } {
  const warnings: string[] = [];
  const hidden = (name: string) => parsed.resetAll || parsed.resetNames.includes(name);

  /** Value of `--color-<v>`: the project's own, else Tailwind's (unless the theme removed it). */
  function lookup(v: string, depth: number): string | undefined {
    const own = parsed.vars.get(v);
    if (own !== undefined) return own === null ? undefined : resolve(own, depth + 1);
    const m = NUMBERED.exec(v);
    if (!m || hidden(m[1]) || !Palette.PALETTE[m[1]]) return undefined;
    const i = Palette.SHADES.indexOf(Number(m[2]));
    return i < 0 ? undefined : '#' + Palette.PALETTE[m[1]][i];
  }

  function resolve(value: string, depth: number): string | undefined {
    if (depth > 10) return undefined;
    const ref = /^var\(\s*--color-([a-z0-9-]+)\s*(?:,\s*([\s\S]+))?\)$/i.exec(value.trim());
    if (ref) return lookup(ref[1], depth) ?? (ref[2] !== undefined ? resolve(ref[2], depth + 1) : undefined);
    return Color.toHex(value) ? value.trim() : undefined;
  }

  const groups = groupShades([...parsed.vars.keys()]);
  const colors: Record<string, Shades> = {};
  for (const [v, value] of parsed.vars) {
    const [name, shade] = groups.get(v)!;
    if (value === null) {
      (colors[name] ??= {})[shade] = null;
      continue;
    }
    const resolved = resolve(value, 0);
    if (resolved === undefined) {
      warnings.push(`Skipped --color-${v}: ${value} (not a color the palette can show)`);
    } else {
      (colors[name] ??= {})[shade] = resolved;
    }
  }
  return { theme: { colors, resetAll: parsed.resetAll, resetNames: parsed.resetNames.slice() }, warnings };
}
