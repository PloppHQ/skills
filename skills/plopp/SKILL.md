---
name: plopp
license: Plopp licence (free), https://github.com/PloppHQ/skills/blob/main/LICENSE
description: Use when the user asks to make, build, change or fix a small app, tool, tracker, utility or dashboard for Plopp, a .plppx bundle, or an HTML app that should run on their Mac and keep its data there.
---

# Plopp apps

## Overview

Plopp is a Mac app that is the home for small HTML apps made by agents. An app is a folder `<Name>.plppx` with an `index.html`. Plopp serves it on its own local origin, injects the SDK `window.plopp`, keeps its `localStorage` on the Mac, gives it a file area, and shows it in a library and in tabs.

Your job: make the bundle, check it with the `plopp` CLI, test it, add it to Plopp, and tell the user where it is.

Two complete, tested apps to copy from: `references/examples/Tally.plppx` (state in `localStorage`, inline delete confirm, "time ago") and `references/examples/Journal.plppx` (`plopp.files`, export to a folder the user picks). Read the one closer to your task before you write code.

## Before you start

Run `plopp --version`. If `plopp` is not found, use the copy inside the app, `/Applications/Plopp.app/Contents/MacOS/plopp`, in place of `plopp` in every command below. If that is missing too, ask the user if you may install the command, then run one of these:

```sh
curl -fsSL https://plopp.app/install | sh   # to ~/.local/bin; if that is not on PATH, run ~/.local/bin/plopp
brew install plopphq/tap/plopp
```

`add`, `ls` and `open` also need the Plopp app (macOS 14 or later). If it is not installed (`open -Ra Plopp` fails), give the user the download page, https://plopp.app/download/. You can build, validate and test the bundle without the app; add it when the user has installed Plopp.

Docs as Markdown, for what this skill does not answer: https://plopp.app/llms.txt

## The work loop

Do every step. Use `--json` on every command and read the JSON.

1. `plopp ls --json` (shape under "Changing an app" below), then `plopp new "<Name>" --json` in the user's project folder (else the current folder), with a name whose `id` is not in that list yet. If `plopp ls` cannot reach Plopp, go on without it. Makes `<Name>.plppx/` with `index.html` (system font, light and dark, the guard) and `plopp.json` (`id` `local.<name as a slug>`, for example `local.habit-tracker`, `version` `1.0.0`). Templates: `--template blank` (default), `todo`, `notes`. Answer: `{"path","id","name"}`.
2. Build the app in that folder (rules below). Start from the template's `index.html`; keep its guard. Fill in `description` in `plopp.json` (one short line; `plopp new` leaves it empty).
3. `plopp validate <bundle> --json`. Answer: `{"ok","app":{"id","name","version"}|null,"errors":[{"code","file","message"}],"warnings":[…]}`. Exit 1 when `ok` is `false`. Fix every error and every warning, then validate again.
4. `plopp dev <bundle> --json > dev.log 2>&1 & echo $!` (it keeps running until it gets Ctrl-C or SIGTERM; note the PID and later `kill <PID>`; never `pkill -f`, which can match your own shell). First line in `dev.log`: `{"url","id","name","data_folder"}`. Open `url` in a browser you can drive, use the app (every button and form), reload, and check that the data is still there and the console has no script errors ("Failed to load resource: 404/403" lines from `plopp.files` calls that your code catches are expected). Storage is in a temp folder that is removed when `dev` ends. If your browser can switch to dark mode (`prefers-color-scheme: dark`), look at the app in both. Keep test scripts, logs and screenshots outside the bundle (they would ship with the app), for example in a folder from `mktemp -d`, and remove them when done.
5. `plopp add <bundle> --json`. Answer: `{"status","id"}`, `status` is one of `added`, `unchanged`, `replaced`, `kept_both`, `in_library`. A new app answers `added`. If it answers `unchanged` or fails with code `exists`, Plopp already has an app with this `id`: run `plopp ls --json`. If that app is not the one you are building, give your bundle another `id` and `name` in `plopp.json` (for example `local.habit-tracker-2`), validate it and add it again. Never use `--replace` for a new app: it copies over the other app. The CLI's own message suggests `--replace`; that is only for an update. If the app in Plopp is yours (you added it earlier), see "Changing an app" below.
6. `plopp open <id> --json` with the `id` from the `add` answer, once `add` answered `added`, `replaced`, `kept_both` or `in_library`, so the user sees the app. After `unchanged` for a new app, or after a failed `add`, do step 5 first: opening then would show the other app. Answer: `{"id","name"}`.
7. Report (see Reporting).

**Changing an app that is already in Plopp:** `plopp ls --json` shows what Plopp has: `{"apps":[{"id","name","version","path",…}],"problems":[{"folder","message"}]}`. If it lists the bundle's `id`, the change is an update. Keep the `id`. The new version must read data that the old version saved: treat a missing field as its default, and never rename a `localStorage` key or a file without moving the old data. `plopp dev` starts with empty storage, so test this by writing data in the old shape into `localStorage` first, then reloading. Validate, then `plopp add <bundle> --replace --json`: it copies the bundle over the app in Plopp, also when `version` is the same, and keeps the app's data (answer `replaced`). Without `--replace`, the same version answers `unchanged` and copies nothing, and another version fails with code `exists`. Raise `version` (for example `1.0.0` → `1.0.1`) when the change is worth a new number; Get Info shows it. If `--replace` answers `unchanged`, this Plopp is older than that rule: raise `version` and run it again. Then `plopp open <id> --json`. Never use `--keep-both` unless the user asks for a second copy.

**Adding an HTML page that exists already** (a report, a mock-up, an artifact): make a bundle for it with `plopp new "<Name>" --json`, replace the `index.html` with the page, copy the files that it links to into the bundle, and go on with step 3. The page works without the guard too; the warning `no_guard` is then fine. Do not run `plopp add page.html` for a page that you will update: Plopp makes the `id` from the page's `<title>`, so two pages with the same title get the same `id`, and `--replace` then copies over the other one.

Exit codes of every command: 0 success, 1 the command failed, 2 wrong usage, 3 Plopp could not be reached. Errors with `--json`: `{"error":{"code","message","details"?}}` on stdout. `add`, `ls`, `open`, `hosts` start Plopp when it does not run and wait up to 10 s for it. Then `ls`, `open`, `hosts` wait up to 15 s for the answer and `add` up to 120 s; after that they fail with code `no_answer` (exit 1).

**Exit 3 (code `not_running`), code `no_answer`, or no `plopp` command and the user does not want it:** do not retry in a loop. If the app is missing, give the download page (see Before you start). The bundle is still good: tell the user its path and that they can double-click it in Finder or copy it into `~/Plopp` (Plopp adds bundles that appear there).

## Bundle

```
Habits.plppx/
  index.html      required: the start page
  plopp.json      manifest (always write it, with an id)
  *.html, *.js, *.css, images, fonts   more files, linked by relative paths
  icon.png        optional; else the favicon of index.html, else the first letter
```

- Links are relative (`app.js`, `css/app.css`), never `/app.js` and never `../` out of the bundle. `validate` reports missing files.
- At most 50 MB. No data files in the bundle: Plopp never writes into it.
- Libraries from a CDN work (apps may use the internet), but the app then needs the network. Prefer plain JavaScript and CSS for small apps.

Manifest (all keys are optional; unknown keys are warnings):

```json
{
  "$schema": "https://plopp.app/schema/manifest.v1.json",
  "id": "local.habits",
  "name": "Habits",
  "description": "Daily habits with streaks",
  "version": "1.0.0",
  "icon": "icon.png",
  "folders": [{ "id": "exports", "reason": "Save CSV exports" }]
}
```

`id`: lowercase reverse-domain, at least two parts of `a-z 0-9 -` (`local.habits`, `com.example.todo`). The app's data is keyed by the `id`: never change it for an app the user already uses. Keep the `id` that `plopp new` wrote. Full schema and fallbacks: `references/manifest.md`.

## Data and the SDK

Plopp injects `window.plopp` before your scripts run. Do not include or bundle an SDK. Full reference: `references/sdk.md`.

| Need | Use |
|---|---|
| Keep state | `localStorage` (synchronous, kept by Plopp; no quota, one value at most about 32 MB) |
| Keep files | `await plopp.files.write("notes/a.md", text)`, `read(path, "text"\|"json"\|"bytes")`, `list(path)`, `remove(path)` |
| Files from the user (attach, drop, paste) | a file button, `drop` and `paste` give `File` objects; save `new Uint8Array(await file.arrayBuffer())` with `plopp.files.write`. Copy the example in `references/sdk.md` |
| A user folder (exports) | declare it in `plopp.json` `folders`, then `await plopp.files.pick("exports")` → `{granted, name?}`; paths `@exports/report.csv` |
| React to changes from other tabs or Plopp | `plopp.on("change", ({keys, source}) => render())` |
| App info | `plopp.app` → `{id, name, version, host, mode}` |

Rules:

- Keep all state in `localStorage` or `plopp.files`. Do not use IndexedDB, cookies, `sessionStorage` or the Cache API: the app gets a new port (origin) each time it opens, so IndexedDB, `sessionStorage` and the Cache API start empty, and cookies are not kept per app.
- Read state again in the `change` handler; never keep a copy that is not re-read.
- Plopp slows the app's scripts while its window is hidden or covered, so `setInterval` ticks come late. Keep time as timestamps (`Date.now()`, an end time in `localStorage`) and compute what is left from them; never count ticks. This also lets a test move the time by changing the stored timestamp.
- Load state with a default: `JSON.parse(localStorage.getItem("habits") || "[]")`.
- `plopp.files.*` returns promises and throws an `Error` (`plopp.files.read: …`) for a missing file or a folder that is not granted. Catch it.
- `localStorage` writes are sent at once in the background, and what is left is sent when the page closes; `plopp.files` writes are not sent on close. Write files right away (or after a short pause in typing), not only on close.
- A granted folder stays granted. Try the call first; call `pick()` when it throws, or when the user clicks a button to choose another folder (each `pick()` asks the user again). `pick()` returns the folder's `name` only then: keep it in `localStorage` if the app shows it later.

## Things that do not work in Plopp

The app runs in a sandboxed frame. They work under `plopp dev` (a normal browser tab), so testing there does not catch them:

| Do not use | Use instead |
|---|---|
| `alert()`, `confirm()`, `prompt()` (do nothing; `confirm` returns `false`, `prompt` returns `null`) | your own inline confirm (a second "Delete?" button, an undo), an inline text field |
| `target="_top"`, `window.top.location` | links inside the app |

Downloads (`<a download>`, blob and data URLs) work from Plopp 0.10.0 on: Plopp shows the save dialog, and nothing is saved without it. Use them for a file the user takes away (an export, a PDF). For data the app keeps or reads again, use `plopp.files.write()` to the app's area or a picked folder.

Links to other websites open in the user's browser (`http:`, `https:`, `mailto:` only; at most 10 in 10 s). A plain `<a href="https://…">` is enough; `target="_blank"` is not needed.

## Guard

`index.html` must say where it runs when it is opened without Plopp. Keep this from the template (`validate` warns `no_guard` without it):

```html
<script>
  // Guard: without Plopp (the file opened in a browser) say where the app runs.
  if (!window.plopp) {
    document.addEventListener("DOMContentLoaded", () => {
      document.body.innerHTML = '<p class="guard">This app runs in <a href="https://plopp.app">Plopp</a>.</p>';
    });
  }
</script>
```

Your own code that calls `plopp.*` must not run without Plopp: guard it with `if (window.plopp)`, or stop after the guard.

## Mac look for small apps

The app is shown in a Plopp tab, next to Mac apps. Make it look like a Mac utility, not a web page.

- System font: `font: 13px -apple-system, BlinkMacSystemFont, sans-serif`; headings 15–20 px, weight 600. No web fonts.
- Light and dark: `color-scheme: light dark` and system colours (`Canvas`, `CanvasText`, `GrayText`, `AccentColor`, `Field`, `ButtonFace`). Test both.
- Hairlines and fills separate elements: `1px solid color-mix(in srgb, CanvasText 12%, transparent)`. No drop shadows inside the app, no gradients, no hero banners, no centred card on a grey page; the content fills the tab with 16–20 px padding.
- Compact: rows 24–32 px, controls 22–28 px high, corner radius 6–8 px.
- Plain text labels. No emoji or decorated glyphs as icons. Plain text symbols that carry meaning (★ for a rating, − and + on steppers) are fine.
- Dates as "time ago" with the full date in brackets: "2 hours ago (2026-11-21 14:05)".
- Buttons and titles in title case ("Add Habit"), short.
- Keyboard: Return submits, Escape cancels. Note: ⌘← and ⌘→ switch Plopp tabs, so the app does not get them.

## Narrow windows and touch

A tab can be narrow, and the same app can run on a touch screen. Every app must work at a width of 375 px.

- No fixed widths that need more than 340 px. Side by side parts go below each other: `@media (max-width: 560px) { .cols { grid-template-columns: minmax(0, 1fr); } }`. A side bar goes above the content.
- Forms in one row get `flex-wrap: wrap` or two columns, with the button in its own row.
- Wide tables: fewer columns, or a wrapper with `overflow-x: auto`; the page itself never scrolls sideways.
- Nothing only on hover: buttons that show on `:hover` must always show with `@media (pointer: coarse)`.
- With a finger, controls need more height: `@media (pointer: coarse) { button, input, select { min-height: 34px; } }`.
- Test: set the browser to 375 × 700 and check that `document.documentElement.scrollWidth <= innerWidth`.

## Actions and widgets (not yet in Plopp)

The manifest keys `actions` and `widgets` and the SDK parts `plopp.actions.handle(id, fn)` and `plopp.widget` exist so apps do not break, but Plopp does nothing with them yet: `handle` never calls `fn`, and `plopp.widget` is always `null`. Do not add them unless the user asks. If asked, declare them (`references/manifest.md`), call `plopp.actions.handle` at start-up before any `await`, make every widget `page` exist (`validate` checks it), and tell the user they work in a later Plopp version.

## Reporting

After `plopp add` and `plopp open`, tell the user in a few lines:

- the app's name and that it is in Plopp's library (All Apps); `status` from `add` (added / replaced);
- the bundle path you built, and the `id`;
- how you tested it (`validate` result, what you did under `plopp dev`);
- that it is open in Plopp now, and how to open it later: "double-click it in Plopp, or run `plopp open <id>`".

If `add` failed, give the error `message` and the bundle path, and what the user can do.

## Common mistakes

| Mistake | Fix |
|---|---|
| `confirm()` / `prompt()` for delete or rename | inline controls (they silently fail in Plopp) |
| Edited an app that `plopp ls` lists with the same `id`, ran `plopp add`, got `unchanged` | `plopp add --replace` |
| Data in IndexedDB or a variable only | `localStorage` or `plopp.files` |
| Absolute links `/style.css` | relative `style.css` |
| `plopp.files.pick("x")` with no `folders` entry | declare it (`validate` error `undeclared_folder`) |
| Changed `id` on an update | keep the `id`; the data is keyed by it |
| Stopped after `validate` | run it under `plopp dev` in a browser, then `add` |
| A re-render from `change` or a timer removes the input the user is typing in | keep the draft in a variable, and do not re-render while an input of the list has focus |
