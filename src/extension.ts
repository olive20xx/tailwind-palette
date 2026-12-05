import * as vscode from 'vscode';
import { randomBytes } from 'crypto';
import { emptyTheme, parseCss, resolveTheme, Theme } from './themeParser';

let panel: vscode.WebviewPanel | undefined;
// The editor that was focused when the palette was opened; colors get inserted here.
let target: vscode.TextEditor | undefined;
// File watchers and config listener that keep the open palette in step with the project's theme.
let watching: vscode.Disposable[] = [];
let output: vscode.OutputChannel | undefined;

const MAX_THEME_FILE_BYTES = 1024 * 1024;

export function activate(context: vscode.ExtensionContext) {
  context.subscriptions.push(
    vscode.commands.registerCommand('tailwindPalette.open', () => openPalette(context))
  );
}

export function deactivate() {
  panel?.dispose();
}

async function openPalette(context: vscode.ExtensionContext) {
  // While the webview has focus activeTextEditor is undefined, so only overwrite when we have one.
  target = vscode.window.activeTextEditor ?? target;

  if (panel) {
    panel.reveal(vscode.ViewColumn.Beside);
    panel.webview.postMessage({ type: 'focus' });
    return;
  }

  const mediaRoot = vscode.Uri.joinPath(context.extensionUri, 'media');
  panel = vscode.window.createWebviewPanel(
    'tailwindPalette',
    'Tailwind Palette',
    { viewColumn: vscode.ViewColumn.Beside, preserveFocus: false },
    {
      enableScripts: true,
      retainContextWhenHidden: true,
      localResourceRoots: [mediaRoot],
    }
  );

  const created = panel;
  const cfg = await paletteConfig();
  if (panel !== created) return; // closed while the theme was loading
  panel.webview.html = renderHtml(panel.webview, mediaRoot, cfg);
  watchTheme();

  panel.webview.onDidReceiveMessage(
    async (msg: { type: string; text?: string }) => {
      if (msg.type === 'close') {
        panel?.dispose();
        await returnToEditor();
        return;
      }
      if (typeof msg.text !== 'string') return;
      if (msg.type === 'insert') await insertText(msg.text);
      else if (msg.type === 'copy') await copyText(msg.text);
    },
    undefined,
    context.subscriptions
  );

  panel.onDidDispose(() => {
    panel = undefined;
    stopWatching();
  });
}

async function insertText(text: string) {
  const config = vscode.workspace.getConfiguration('tailwindPalette');

  if (!target || target.document.isClosed) {
    await vscode.env.clipboard.writeText(text);
    vscode.window.showInformationMessage(
      `No editor to insert into. Copied "${text}" to the clipboard instead.`
    );
    return;
  }

  const editor = await vscode.window.showTextDocument(target.document, {
    viewColumn: target.viewColumn,
    selection: target.selection,
  });
  await editor.edit((builder) => {
    for (const selection of editor.selections) {
      builder.replace(selection, text);
    }
  });

  if (config.get<boolean>('closeOnInsert', true)) {
    panel?.dispose();
  }
}

/** Copy to the clipboard, close the palette and return to the editor so you can place the caret. */
async function copyText(text: string) {
  await vscode.env.clipboard.writeText(text);
  vscode.window.setStatusBarMessage(`Copied "${text}"`, 3000);
  panel?.dispose();
  await returnToEditor();
}

/** Focus the editor the palette was opened from, with its cursor where it was. */
async function returnToEditor() {
  if (target && !target.document.isClosed) {
    await vscode.window.showTextDocument(target.document, {
      viewColumn: target.viewColumn,
      selection: target.selection,
    });
  }
}

function themePatterns(): string[] {
  const globs = vscode.workspace.getConfiguration('tailwindPalette').get<string[]>('themeFiles', []);
  return globs.length ? globs : ['**/*.css'];
}

/** Colors from every `@theme` block in the workspace's CSS, merged in path order. */
async function loadTheme(): Promise<Theme> {
  const found = await Promise.all(
    themePatterns().map((p) => vscode.workspace.findFiles(p, '**/node_modules/**', 500))
  );
  const uris = [...new Map(found.flat().map((u) => [u.toString(), u])).values()].sort((a, b) =>
    a.fsPath.localeCompare(b.fsPath)
  );

  let theme = emptyTheme();
  const read: string[] = [];
  for (const uri of uris) {
    try {
      if ((await vscode.workspace.fs.stat(uri)).size > MAX_THEME_FILE_BYTES) continue;
      const text = new TextDecoder().decode(await vscode.workspace.fs.readFile(uri));
      if (!text.includes('@theme')) continue;
      theme = parseCss(text, theme);
      read.push(vscode.workspace.asRelativePath(uri));
    } catch {
      // Deleted or unreadable between findFiles and now: skip it.
    }
  }
  const resolved = resolveTheme(theme);

  output ??= vscode.window.createOutputChannel('Tailwind Palette');
  output.clear();
  output.appendLine(read.length ? `Theme colors read from: ${read.join(', ')}` : 'No @theme blocks found.');
  resolved.warnings.forEach((w) => output!.appendLine(w));
  return resolved.theme;
}

/** Everything the webview needs; sent at load and again whenever the theme or settings change. */
async function paletteConfig() {
  const config = vscode.workspace.getConfiguration('tailwindPalette');
  return {
    insertFormat: config.get<string>('insertFormat', 'name'),
    defaultShade: config.get<number>('defaultShade', 500),
    families: config.get<string[][]>('families', []),
    autoFamilies: config.get<boolean>('autoFamilies', true),
    theme: await loadTheme(),
  };
}

function watchTheme() {
  stopWatching();
  let timer: NodeJS.Timeout | undefined;
  const refresh = () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const cfg = await paletteConfig();
      panel?.webview.postMessage({ type: 'palette', cfg });
    }, 200);
  };
  const onCss = (uri: vscode.Uri) => {
    if (!uri.path.includes('/node_modules/')) refresh();
  };
  for (const pattern of themePatterns()) {
    const watcher = vscode.workspace.createFileSystemWatcher(pattern);
    watching.push(watcher, watcher.onDidChange(onCss), watcher.onDidCreate(onCss), watcher.onDidDelete(onCss));
  }
  watching.push(
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (!e.affectsConfiguration('tailwindPalette')) return;
      if (e.affectsConfiguration('tailwindPalette.themeFiles')) watchTheme();
      refresh();
    }),
    { dispose: () => clearTimeout(timer) }
  );
}

function stopWatching() {
  watching.forEach((d) => d.dispose());
  watching = [];
}

function renderHtml(
  webview: vscode.Webview,
  mediaRoot: vscode.Uri,
  cfg: Awaited<ReturnType<typeof paletteConfig>>
): string {
  const nonce = randomBytes(16).toString('base64');
  const uri = (file: string) => webview.asWebviewUri(vscode.Uri.joinPath(mediaRoot, file));
  // Theme values come from project files: escape '<' so none can close the <script> tag.
  const cfgJson = JSON.stringify(cfg).replace(/</g, '\\u003c');

  return /* html */ `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource}; script-src 'nonce-${nonce}';">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="stylesheet" href="${uri('main.css')}">
  <title>Tailwind Palette</title>
</head>
<body>
  <header>
    <input id="search" type="text" placeholder="Type a color: blue, cyan, gray…" autocomplete="off" spellcheck="false" autofocus>
    <div id="hint"><span id="shade-label"></span> · 1–9 / 0 switch shade · ↑↓←→ move · Enter insert · Shift+Enter copy · Tab shades · Esc close</div>
  </header>
  <main id="grid" role="listbox" aria-label="Colors"></main>
  <section id="shades" hidden></section>
  <script nonce="${nonce}">window.__CFG = ${cfgJson};</script>
  <script nonce="${nonce}" src="${uri('color.js')}"></script>
  <script nonce="${nonce}" src="${uri('palette.js')}"></script>
  <script nonce="${nonce}" src="${uri('main.js')}"></script>
</body>
</html>`;
}
