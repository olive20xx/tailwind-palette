(function () {
  const vscode = acquireVsCodeApi();
  const { SHADES, createPalette, bestMatch } = window.TWPalette;
  let cfg = Object.assign({ insertFormat: 'name', defaultShade: 500 }, window.__CFG);

  const search = document.getElementById('search');
  const grid = document.getElementById('grid');
  const shadesEl = document.getElementById('shades');

  // Shade shown on the grid cards and preselected in the shade picker.
  let displayShade = SHADES.indexOf(cfg.defaultShade) >= 0 ? cfg.defaultShade : 500;
  const shadeLabel = document.getElementById('shade-label');
  // Number keys: 1-9 -> 100-900, ` -> 50, 0 -> 950
  const KEY_SHADES = { '`': 50, '1': 100, '2': 200, '3': 300, '4': 400, '5': 500, '6': 600, '7': 700, '8': 800, '9': 900, '0': 950 };

  let pal = createPalette(cfg);
  let visible = pal.matchColors('');
  let sel = 0; // selected color index in `visible`
  let cards = []; // card elements, parallel to `visible`
  let mode = 'grid'; // 'grid' | 'shades'
  let shadeIdx = 0; // index into pal.shadesOf(visible[sel]) while the shade row is open

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function textFor(name, shade) {
    if (cfg.insertFormat === 'hex') return pal.hex(name, shade);
    return shade === 'DEFAULT' ? name : name + '-' + shade;
  }

  const shadeText = (shade) => (shade === 'DEFAULT' ? 'default' : String(shade));

  /** Enter inserts, Shift+Enter copies; both close the palette. */
  function pick(name, shade, asCopy) {
    if (!name || shade === undefined) return;
    vscode.postMessage({ type: asCopy ? 'copy' : 'insert', text: textFor(name, shade) });
  }

  /** Index in `name`'s shade list of the shade the grid shows for it. */
  function shadeIndexFor(name) {
    return Math.max(0, pal.shadesOf(name).indexOf(pal.shadeFor(name, displayShade)));
  }

  function setDisplayShade(shade) {
    displayShade = shade;
    if (mode === 'shades') shadeIdx = shadeIndexFor(visible[sel]);
    renderGrid();
    renderShades();
  }

  function renderGrid() {
    if (shadeLabel) shadeLabel.textContent = 'Showing ' + displayShade;
    grid.replaceChildren();
    cards = [];
    if (visible.length === 0) {
      grid.appendChild(el('div', 'empty', 'No colors match “' + search.value + '”'));
      return;
    }
    const hasProject = visible.some((n) => pal.source(n) === 'project');
    let section;
    visible.forEach((name, i) => {
      const source = pal.source(name);
      if (hasProject && source !== section) {
        section = source;
        grid.appendChild(el('h3', 'section', source === 'project' ? 'Project' : 'Tailwind'));
      }
      const shade = pal.shadeFor(name, displayShade);
      const card = el('div', 'card' + (i === sel ? ' selected' : ''));
      card.setAttribute('role', 'option');
      card.title = textFor(name, shade);
      const swatch = el('div', 'swatch');
      swatch.style.background = pal.value(name, shade);
      // A color without the displayed shade shows its nearest one, labelled.
      if (shade !== displayShade && shade !== 'DEFAULT') swatch.append(el('span', 'badge', shadeText(shade)));
      const label = el('div', 'label');
      label.append(el('span', 'name', name), el('span', 'hex', pal.hex(name, shade)));
      card.append(swatch, label);
      card.addEventListener('click', () => {
        sel = i;
        openShades();
      });
      grid.appendChild(card);
      cards.push(card);
    });
    const selected = cards[sel];
    if (selected && selected.scrollIntoView) selected.scrollIntoView({ block: 'nearest' });
  }

  function renderShades() {
    shadesEl.replaceChildren();
    if (mode !== 'shades') {
      shadesEl.hidden = true;
      return;
    }
    const name = visible[sel];
    const shades = pal.shadesOf(name);
    shadesEl.hidden = false;

    const title = el('h2', '', name);
    title.append(el('span', '', '←/→ move · Enter insert · Shift+Enter copy · Tab back · Esc close'));
    const row = el('div', 'shade-row');
    row.style.gridTemplateColumns = 'repeat(' + Math.max(shades.length, 6) + ', minmax(0, 1fr))';
    shades.forEach((shade, i) => {
      const item = el('div', 'shade' + (i === shadeIdx ? ' selected' : ''));
      const chip = el('div', 'chip');
      chip.style.background = pal.value(name, shade);
      item.append(chip, el('div', '', shadeText(shade)));
      item.title = textFor(name, shade);
      item.addEventListener('click', (e) => pick(name, shade, e.shiftKey));
      row.appendChild(item);
    });
    shadesEl.append(title, row);
  }

  function openShades() {
    if (!visible.length) return;
    mode = 'shades';
    shadeIdx = shadeIndexFor(visible[sel]);
    renderGrid();
    renderShades();
  }

  function closeShades() {
    mode = 'grid';
    renderShades();
    search.focus();
  }

  /** Re-runs the search. `keepName` keeps that color selected (and its shade row open) if it is still shown. */
  function applyFilter(keepName) {
    visible = pal.matchColors(search.value);
    const kept = keepName ? visible.indexOf(keepName) : -1;
    sel = kept >= 0 ? kept : Math.max(0, visible.indexOf(bestMatch(search.value, visible)));
    if (kept < 0) mode = 'grid';
    else if (mode === 'shades') shadeIdx = Math.min(shadeIdx, pal.shadesOf(keepName).length - 1);
    renderGrid();
    renderShades();
  }

  function moveSel(delta) {
    if (!visible.length) return;
    sel = Math.min(visible.length - 1, Math.max(0, sel + delta));
    renderGrid();
  }

  /** Up/down: the card in the next row above or below, nearest horizontally. Works across section headers. */
  function moveRow(dir) {
    const from = cards[sel] && cards[sel].getBoundingClientRect();
    if (!from) return;
    let best = -1;
    let bestScore = Infinity;
    cards.forEach((card, i) => {
      const r = card.getBoundingClientRect();
      const dy = (r.top - from.top) * dir;
      if (dy <= 1) return;
      const score = dy * 1e4 + Math.abs(r.left - from.left);
      if (score < bestScore) [best, bestScore] = [i, score];
    });
    if (best >= 0) moveSel(best - sel);
  }

  search.addEventListener('input', () => applyFilter());

  document.addEventListener('keydown', (e) => {
    // Digits switch the displayed shade instead of typing into the search box.
    const shadeKey = e.code === 'Backquote' ? 50 : KEY_SHADES[e.key];
    if (shadeKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      setDisplayShade(shadeKey);
      return;
    }
    if (mode === 'shades') {
      const last = pal.shadesOf(visible[sel]).length - 1;
      switch (e.key) {
        case 'ArrowRight':
          shadeIdx = Math.min(last, shadeIdx + 1);
          break;
        case 'ArrowLeft':
          shadeIdx = Math.max(0, shadeIdx - 1);
          break;
        case 'Home':
          shadeIdx = 0;
          break;
        case 'End':
          shadeIdx = last;
          break;
        case 'Enter':
          pick(visible[sel], pal.shadesOf(visible[sel])[shadeIdx], e.shiftKey);
          break;
        case 'Tab':
          closeShades();
          break;
        case 'Escape':
          vscode.postMessage({ type: 'close' });
          break;
        default:
          return; // typing falls through to the search box, whose input handler resets to grid mode
      }
      e.preventDefault();
      renderShades();
      return;
    }

    switch (e.key) {
      case 'ArrowRight': moveSel(1); break;
      case 'ArrowLeft': moveSel(-1); break;
      case 'ArrowDown': moveRow(1); break;
      case 'ArrowUp': moveRow(-1); break;
      case 'Enter': pick(visible[sel], pal.shadeFor(visible[sel], displayShade), e.shiftKey); break;
      case 'Tab': openShades(); break;
      case 'Escape': vscode.postMessage({ type: 'close' }); break;
      default:
        search.focus();
        return;
    }
    e.preventDefault();
  });

  window.addEventListener('message', (event) => {
    const msg = event.data || {};
    if (msg.type === 'focus') search.focus();
    if (msg.type === 'palette') {
      // The project's theme or the settings changed: rebuild, keeping the search and selection.
      cfg = Object.assign(cfg, msg.cfg);
      pal = createPalette(cfg);
      applyFilter(visible[sel]);
    }
  });

  renderGrid();
  search.focus();
})();
