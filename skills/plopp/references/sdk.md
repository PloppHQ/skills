# `window.plopp` and storage reference

Plopp injects one script as the first child of `<head>` of every HTML page of the bundle. It sets `window.plopp` and replaces `window.localStorage`. Do not bundle an SDK; do not overwrite `window.plopp`.

```ts
interface Plopp {
  app: { id: string; name: string; version: string | null; host: string; mode: 'app' };
  files: {
    list(path?: string): Promise<{ name: string; dir: boolean; size: number; modified: string }[]>;
    read(path: string, as?: 'text' | 'bytes' | 'json'): Promise<string | Uint8Array | unknown>;
    write(path: string, data: string | Uint8Array | object): Promise<void>;
    remove(path: string): Promise<void>;
    pick(folderId: string): Promise<{ granted: boolean; name?: string }>;
  };
  actions: { handle(id: string, fn: (arg?: string) => unknown): () => void };  // not yet used: never calls fn
  widget: null;                                                                 // not yet used: always null
  on(event: 'change', fn: (e: { keys: string[]; source: string }) => void): () => void;
}
```

## `plopp.app`

Frozen object. `host` is `"This Mac"`. `mode` is `"app"`. `version` is `null` when `plopp.json` has none.

## `localStorage`

- Works as in a browser: `getItem`, `setItem`, `removeItem`, `clear`, `key(i)`, `length`, and property access (`localStorage.habits`). Values are strings: store objects with `JSON.stringify`.
- Reads are synchronous: the whole store is in the page at load.
- Writes go to Plopp in the background and are sent before the page closes. Last write per key wins.
- No quota. One value that cannot fit into one 32 MB request makes `setItem` throw a `DOMException` named `QuotaExceededError`. Large stores make every page load slower: put big data (images, long texts) into `plopp.files`.
- All pages and frames of the same app share one store.
- Do not use IndexedDB, cookies, `sessionStorage` or the Cache API for data: each open of the app gets a new port, so the origin changes and IndexedDB, `sessionStorage` and the Cache API start empty; cookies are not kept per app.

## `plopp.on("change", fn)`

Called when another view of the same app, or Plopp, changed keys: `e.keys` lists the changed keys, `e.source` says who (`"tab"`, `"host"`, …). Not called for the page's own writes, and not for `plopp.files` changes (only `localStorage` keys). Returns a function that removes the listener. Any event name other than `"change"` throws a `TypeError`.

```js
const render = () => { /* read localStorage again and draw */ };
if (window.plopp) plopp.on("change", render);
render();
```

## `plopp.files`

Paths are relative and use `/`. `notes/a.md` is in the app's own file area (Plopp keeps it per app id, outside the bundle). `@<folder-id>/<path>` is in a folder the user granted for that `folders` entry. `..` and paths that leave the area are refused.

| Call | Result | Notes |
|---|---|---|
| `list(path = "")` | `[{ name, dir, size, modified }]` | `modified` is ISO 8601 UTC, e.g. `"2026-11-21T14:05:00Z"`. `list()` of the area is `[]` at first; a subfolder that does not exist throws. `list("@exports")` lists the granted folder |
| `read(path, as = "text")` | string, `Uint8Array` (`"bytes"`) or parsed JSON (`"json"`) | missing file throws |
| `write(path, data)` | — | string and `Uint8Array` are written as they are; any other value as JSON. Folders on the way are made. One write at most about 32 MB |
| `remove(path)` | — | a file or a folder |
| `pick(folderId)` | `{ granted: true, name }` or `{ granted: false }` | shows a sheet "<App> wants a folder to: <reason>", then the Mac folder dialog. The grant is saved: later opens can use `@<folder-id>/…` without `pick()`. `folderId` must be in `plopp.json` `folders` (else it throws) |

Every call throws an `Error` whose message starts with `plopp.files.<op>:` when Plopp refuses (missing file, not granted, outside path). Catch it:

```js
async function exportCsv(text) {
  const path = `@exports/habits-${new Date().toISOString().slice(0, 10)}.csv`;
  try {
    await plopp.files.write(path, text);
  } catch {
    const g = await plopp.files.pick("exports");   // asks the user
    if (!g.granted) return null;
    await plopp.files.write(path, text);
  }
  return path;
}
```

Under `plopp dev`, `pick()` grants a temp folder without a question, and the files area is in the temp folder that `dev` prints as `data_folder`.

## Pages and links

- More pages in the bundle work as normal links (`<a href="stats.html">`); every page gets the SDK.
- A link or `window.open` to another website opens in the user's browser (only `http:`, `https:`, `mailto:`; at most 10 links in 10 s). The app's frame never leaves the app.
- The app runs in a sandboxed frame: `alert`, `confirm`, `prompt`, downloads (`<a download>`) and top navigation do not work. Forms, scripts, popups and same-origin access work.
