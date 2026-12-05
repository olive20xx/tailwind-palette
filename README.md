# Tailwind Palette

Opens the Tailwind CSS (v4.2+, 26 colors) color palette beside your editor.

- **Open:** `Tailwind Palette: Open` from the Command Palette, or `Ctrl+Alt+C` (`Cmd+Alt+C` on macOS) in an editor.
- **Filter:** type a color. `blue` or `cyan` both show teal, cyan, sky, blue and indigo, with the color you typed highlighted; `gray`/`grey` shows the neutrals.
- **Switch shade:** press `1`–`9` to show every color at 100–900 (`tilde` = 50, `0` = 950).
- **Pick:** arrow keys to choose a color, then `Enter` to insert it at the displayed shade at your cursor(s) and close the palette.
- **Copy:** `Shift+Enter` copies the color instead and closes the palette, for when your caret isn't where you want it yet.
- **Compare shades:** `Tab` (or click a color) opens its shade row (50–950) side by side, starting on the displayed shade. `←`/`→` move, `Enter` inserts, `Shift+Enter` copies, click inserts, `Shift`+click copies. `Tab` or `Esc` goes back to the grid.

## Settings

| Setting | Default | |
| --- | --- | --- |
| `tailwindPalette.insertFormat` | `name` | `name` inserts `blue-500`; `hex` inserts `#3b82f6` |
| `tailwindPalette.defaultShade` | `500` | Shade shown on the grid at open, and preselected in the shade row |
| `tailwindPalette.closeOnInsert` | `true` | Close the palette after inserting (copying always closes it) |

Which colors count as "related" lives in `FAMILIES` in `media/palette.js`.

## Develop

```
npm install
npm run compile
npm test
```

Press `F5` in VS Code to launch an Extension Development Host. `npm run package` builds a `.vsix`.
