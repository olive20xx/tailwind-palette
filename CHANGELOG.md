# Changelog

## 0.2.0

- Your project's Tailwind v4 `@theme` colors appear in a **Project** section above Tailwind's, and update when you save the CSS. Overrides and `initial` resets apply to Tailwind's colors too.
- Project colors join the family of the Tailwind color nearest in hue, so searching `blue` finds a blue `brand`.
- New settings: `themeFiles` (which CSS to read), `autoFamilies` and `families` (add your own families).
- Grayish project colors also join the family of the nearest tinted neutral, so a dark olive-green shows up under `green`.
- Typing a color the theme hides still shows its family.
- `Esc` closes the palette instead of clearing the search.

## 0.1.0

First release.

- Open the Tailwind CSS v4.2+ palette (26 colors, shades 50–950) beside your editor with `Tailwind Palette: Open` or `Ctrl+Alt+C` (`Cmd+Alt+C` on macOS).
- Type to filter by color. Related hues show together (`cyan` also shows teal, sky, blue and indigo), and the color you typed is highlighted. `grey` works as well as `gray`.
- Press `1`–`9`, `` ` `` or `0` to show every color at a different shade.
- `Enter` inserts the highlighted color at your cursor(s) and closes the palette.
- `Shift+Enter` copies the color instead and returns you to your editor.
- `Tab` (or a click) opens a color's shades side by side to compare them.
- Settings: `insertFormat` (`blue-500` or hex), `defaultShade` and `closeOnInsert`.
