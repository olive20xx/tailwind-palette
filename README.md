# Download and Install

1. Download the compiled VSIX file [here](https://github.com/craig20XX/tailwind-palette/releases/download/beta/tailwind-palette-0.2.0.vsix).

2. Open VS Code.
3. Navigate to the Extensions tab.
4. Click the `...` in the top-right of the sidebar.
5. Go to `Install from VSIX...` and select the file you downloaded.

((The rest of the README is AI-generated and needs a re-write))

# Tailwind Palette

Opens the Tailwind CSS (v4.2+, 26 colors) color palette beside your editor.

- **Open:** `Tailwind Palette: Open` from the Command Palette, or `Ctrl+Alt+C` (`Cmd+Alt+C` on macOS) in an editor.
- **Filter:** type a color. `blue` or `cyan` both show teal, cyan, sky, blue and indigo, with the color you typed highlighted; `gray`/`grey` shows the neutrals.
- **Switch shade:** press `1`–`9` to show every color at 100–900 (`tilde` = 50, `0` = 950).
- **Pick:** arrow keys to choose a color, then `Enter` to insert it at the displayed shade at your cursor(s) and close the palette.
- **Copy:** `Shift+Enter` copies the color instead and closes the palette, for when your caret isn't where you want it yet.
- **Compare shades:** `Tab` (or click a color) opens its shade row (50–950) side by side, starting on the displayed shade. `←`/`→` move, `Enter` inserts, `Shift+Enter` copies, click inserts, `Shift`+click copies. `Tab` goes back to the grid.
- **Close:** `Esc` closes the palette and returns you to your editor.

## Project colors

If your project is on Tailwind v4, colors you define in CSS with `@theme` appear in a **Project** section above Tailwind's:

```css
@import "tailwindcss";

@theme {
  --color-brand-100: #e0f2ff;
  --color-brand-500: oklch(0.62 0.19 255);
  --color-mint: #3ab09e;          /* no shade: inserts `mint` */
  --color-red-*: initial;         /* hides Tailwind's red */
}
```

- Every `.css` file in the workspace outside `node_modules` is read (set `tailwindPalette.themeFiles` to narrow that down). Saving one updates an open palette.
- Overriding a Tailwind shade (`--color-blue-500: …`) changes it in place. `--color-*: initial` hides all of Tailwind's colors.
- `var(--color-…)` references are followed. Values the palette can't show, like `color-mix()`, are skipped and listed in the **Tailwind Palette** output channel.
- A color without the shade on display shows its nearest shade, with a badge saying which.
- A number at the end of a name is a shade when it's a Tailwind shade (`brand-500`) or the name has several numbered colors (`step-1` … `step-12`). A lone `team-2` stays a color of its own. Either way, what's inserted is the variable's name.
- Typing a color the theme hides still shows its family: with red hidden, `red` shows rose, orange and the rest.
- Tailwind v3 `tailwind.config.js` colors aren't read.

## Families

Typing a color also shows its relatives: these are its **family**. Project colors join the families of the Tailwind color nearest in hue, so a blue `brand` shows up for `blue` or `cyan`. A grayish color joins the neutrals, and also the family of the tinted neutral nearest in hue: a dark olive-green shows up for both `gray` and `green`. Turn that off with `tailwindPalette.autoFamilies`.

To put a color in a family yourself, add a list to `tailwindPalette.families` in your settings. Searching any name in a list shows the whole list. The lists are added to the built-in families, and project colors you list aren't auto-assigned anywhere else:

```json
"tailwindPalette.families": [
  ["green", "lcd-dark"],
  ["brand", "blue", "violet"]
]
```

The built-in families, for reference:

```json
[
  ["slate", "gray", "zinc", "neutral", "stone", "taupe", "mauve", "mist", "olive"],
  ["red", "rose", "pink", "orange"],
  ["orange", "amber", "yellow", "red"],
  ["lime", "green", "emerald", "teal", "olive", "mist"],
  ["cyan", "sky", "blue", "indigo", "teal"],
  ["indigo", "violet", "purple", "fuchsia", "mauve"],
  ["fuchsia", "pink", "rose"]
]
```

## Settings

| Setting | Default | |
| --- | --- | --- |
| `tailwindPalette.insertFormat` | `name` | `name` inserts `blue-500`; `hex` inserts `#3b82f6` |
| `tailwindPalette.defaultShade` | `500` | Shade shown on the grid at open, and preselected in the shade row |
| `tailwindPalette.closeOnInsert` | `true` | Close the palette after inserting (copying always closes it) |
| `tailwindPalette.themeFiles` | `[]` | Globs for the CSS files to read `@theme` colors from. Empty = all `.css` outside `node_modules` |
| `tailwindPalette.autoFamilies` | `true` | Add project colors to the family nearest in hue |
| `tailwindPalette.families` | `[]` | Extra families, added to the built-in ones (see [Families](#families)) |

The built-in families live in `FAMILIES` in `media/palette.js`.

## Develop

```
npm install
npm run compile
npm test
```

Press `F5` in VS Code to launch an Extension Development Host. `npm run package` builds a `.vsix`.
