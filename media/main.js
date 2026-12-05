(function () {
  const vscode = acquireVsCodeApi();
  const { SHADES, matchColors, bestMatch, hex } = window.TWPalette;
  const cfg = Object.assign({ insertFormat: 'name', defaultShade: 500 }, window.__CFG);

  const search = document.getElementById('search');
  const grid = document.getElementById('grid');
  const shadesEl = document.getElementById('shades');

  // Shade shown on the grid cards and preselected in the shade picker.
  let displayShade = SHADES.indexOf(cfg.defaultShade) >= 0 ? cfg.defaultShade : 500;
  const shadeLabel = document.getElementById('shade-label');
  // Number keys: 1-9 -> 100-900, ` -> 50, 0 -> 950
  const KEY_SHADES = { '`': 50, '1': 100, '2': 200, '3': 300, '4': 400, '5': 500, '6': 600, '7': 700, '8': 800, '9': 900, '0': 950 };

  let visible = matchColors('');
  let sel = 0; // selected color index in `visible`
  let mode = 'grid'; // 'grid' | 'shades'
  let shadeIdx = SHADES.indexOf(displayShade);

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function textFor(name, shade) {
    return cfg.insertFormat === 'hex' ? hex(name, shade) : name + '-' + shade;
  }

  function insert(name, shade) {
    vscode.postMessage({ type: 'insert', text: textFor(name, shade) });
  }

  function copy(name, shade) {
    vscode.postMessage({ type: 'copy', text: textFor(name, shade) });
  }

  /** Enter inserts, Shift+Enter copies; both close the palette. */
  function pick(name, shade, asCopy) {
    if (!name) return;
    (asCopy ? copy : insert)(name, shade);
  }

  function setDisplayShade(shade) {
    displayShade = shade;
    shadeIdx = SHADES.indexOf(shade);
    renderGrid();
    renderShades();
  }

  function renderGrid() {
    if (shadeLabel) shadeLabel.textContent = 'Showing ' + displayShade;
    grid.replaceChildren();
    if (visible.length === 0) {
      grid.appendChild(el('div', 'empty', 'No colors match “' + search.value + '”'));
      return;
    }
    visible.forEach((name, i) => {
      const card = el('div', 'card' + (i === sel ? ' selected' : ''));
      card.setAttribute('role', 'option');
      const swatch = el('div', 'swatch');
      swatch.style.background = hex(name, displayShade);
      const label = el('div', 'label');
      label.append(el('span', 'name', name), el('span', 'hex', hex(name, displayShade)));
      card.append(swatch, label);
      card.addEventListener('click', () => {
        sel = i;
        openShades();
      });
      grid.appendChild(card);
    });
    const selected = grid.children[sel];
    if (selected && selected.scrollIntoView) selected.scrollIntoView({ block: 'nearest' });
  }

  function renderShades() {
    shadesEl.replaceChildren();
    if (mode !== 'shades') {
      shadesEl.hidden = true;
      return;
    }
    const name = visible[sel];
    shadesEl.hidden = false;

    const title = el('h2', '', name);
    title.append(el('span', '', '←/→ move · Enter insert · Shift+Enter copy · Tab/Esc back'));
    const row = el('div', 'shade-row');
    SHADES.forEach((shade, i) => {
      const item = el('div', 'shade' + (i === shadeIdx ? ' selected' : ''));
      const chip = el('div', 'chip');
      chip.style.background = hex(name, shade);
      item.append(chip, el('div', '', String(shade)));
      item.title = textFor(name, shade);
      item.addEventListener('click', (e) => pick(name, shade, e.shiftKey));
      row.appendChild(item);
    });
    shadesEl.append(title, row);
  }

  function openShades() {
    if (!visible.length) return;
    mode = 'shades';
    shadeIdx = SHADES.indexOf(displayShade);
    renderGrid();
    renderShades();
  }

  function closeShades() {
    mode = 'grid';
    renderShades();
    search.focus();
  }

  function applyFilter() {
    visible = matchColors(search.value);
    sel = Math.max(0, visible.indexOf(bestMatch(search.value, visible)));
    mode = 'grid';
    renderGrid();
    renderShades();
  }

  function columns() {
    const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    return Math.max(1, cols);
  }

  function moveSel(delta) {
    if (!visible.length) return;
    sel = Math.min(visible.length - 1, Math.max(0, sel + delta));
    renderGrid();
  }

  search.addEventListener('input', applyFilter);

  document.addEventListener('keydown', (e) => {
    // Digits switch the displayed shade instead of typing into the search box.
    const shadeKey = e.code === 'Backquote' ? 50 : KEY_SHADES[e.key]
    if (shadeKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      setDisplayShade(shadeKey);
      return;
    }
    if (mode === 'shades') {
      switch (e.key) {
        case 'ArrowRight':
          shadeIdx = Math.min(SHADES.length - 1, shadeIdx + 1);
          break;
        case 'ArrowLeft':
          shadeIdx = Math.max(0, shadeIdx - 1);
          break;
        case 'Home':
          shadeIdx = 0;
          break;
        case 'End':
          shadeIdx = SHADES.length - 1;
          break;
        case 'Enter':
          pick(visible[sel], SHADES[shadeIdx], e.shiftKey);
          break;
        case 'Tab':
        case 'Escape':
          closeShades();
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
      case 'ArrowDown': moveSel(columns()); break;
      case 'ArrowUp': moveSel(-columns()); break;
      case 'Enter': pick(visible[sel], displayShade, e.shiftKey); break;
      case 'Tab': openShades(); break;
      case 'Escape':
        if (!search.value) return;
        search.value = '';
        applyFilter();
        break;
      default:
        search.focus();
        return;
    }
    e.preventDefault();
  });

  window.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'focus') search.focus();
  });

  renderGrid();
  search.focus();
})();
