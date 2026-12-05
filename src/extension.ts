import * as vscode from 'vscode';
import { randomBytes } from 'crypto';

let panel: vscode.WebviewPanel | undefined;
// The editor that was focused when the palette was opened; colors get inserted here.
let target: vscode.TextEditor | undefined;

export function activate(context: vscode.ExtensionContext) {
  context.subscriptions.push(
    vscode.commands.registerCommand('tailwindPalette.open', () => openPalette(context))
  );
}

export function deactivate() {
  panel?.dispose();
}

function openPalette(context: vscode.ExtensionContext) {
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

  panel.webview.html = renderHtml(panel.webview, mediaRoot);

  panel.webview.onDidReceiveMessage(
    async (msg: { type: string; text?: string }) => {
      if (typeof msg.text !== 'string') return;
      if (msg.type === 'insert') await insertText(msg.text);
      else if (msg.type === 'copy') await copyText(msg.text);
    },
    undefined,
    context.subscriptions
  );

  panel.onDidDispose(() => {
    panel = undefined;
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
  if (target && !target.document.isClosed) {
    await vscode.window.showTextDocument(target.document, {
      viewColumn: target.viewColumn,
      selection: target.selection,
    });
  }
}

function renderHtml(webview: vscode.Webview, mediaRoot: vscode.Uri): string {
  const nonce = randomBytes(16).toString('base64');
  const uri = (file: string) => webview.asWebviewUri(vscode.Uri.joinPath(mediaRoot, file));
  const config = vscode.workspace.getConfiguration('tailwindPalette');
  const insertFormat = config.get<string>('insertFormat', 'name');
  const defaultShade = config.get<number>('defaultShade', 500);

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
    <div id="hint"><span id="shade-label"></span> · 1–9 / 0 switch shade · ↑↓←→ move · Enter insert · Shift+Enter copy · Tab shades · Esc clear</div>
  </header>
  <main id="grid" role="listbox" aria-label="Tailwind colors"></main>
  <section id="shades" hidden></section>
  <script nonce="${nonce}">window.__CFG = ${JSON.stringify({ insertFormat, defaultShade })};</script>
  <script nonce="${nonce}" src="${uri('palette.js')}"></script>
  <script nonce="${nonce}" src="${uri('main.js')}"></script>
</body>
</html>`;
}
