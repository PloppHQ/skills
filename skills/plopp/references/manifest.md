# `plopp.json` reference

The manifest of a bundle, in the bundle's top folder. Every key is optional, but always write `id`. JSON keys are snake_case. `plopp validate` reads it with the same code as Plopp.

## Keys

| Key | Type | Rule | When missing |
|---|---|---|---|
| `$schema` | string | `https://plopp.app/schema/manifest.v1.json` | — |
| `id` | string | lowercase reverse-domain: 2 or more parts split by `.`, each part `a-z`, `0-9`, `-`, not empty, not starting or ending with `-`; at most 128 characters. Wrong → error `bad_id` | `local.<bundle folder name as a slug>`; warning `no_id` (the data is lost when the folder is renamed) |
| `name` | string | shown in the library and on the tab | `<title>` of `index.html`, else the folder name |
| `description` | string | shown on the card and in Get Info | `<meta name="description">`, else empty |
| `version` | string | any text, e.g. `1.0.0`; `plopp add` compares it with the app in Plopp: same → `unchanged`, other → `exists`; `--replace` copies in both cases (data kept), `--keep-both` only for another version | no version |
| `icon` | string | path in the bundle (e.g. `icon.png`, `icon.svg`); must exist (`missing_file`) | `icon.png` if it exists, else `<link rel="icon">` of `index.html`, else the first letter |
| `folders` | array of `{ "id", "reason" }` | folders the app may ask for with `plopp.files.pick(id)`; `reason` is shown to the user ("Habits wants a folder to: Save CSV exports"; cut at 120 characters). Use a plain `id` (`exports`, no `/`) | the app can use only its own file area |
| `actions` | array of `{ "id", "title", "argument"?: { "label" } }` | not yet used by Plopp. Title ends with "…" when an argument is asked | — |
| `widgets` | array of `{ "id", "title", "size": "small"\|"medium", "page" }` | not yet used by Plopp; `page` must exist in the bundle (`missing_file`); `size` other than `small`/`medium` → `bad_manifest` | — |

Any other key gives the warning `unknown_key` (most often a typo). A value of the wrong type, or a missing `id`/`title`/`reason`/`size`/`page` inside `folders`, `actions` or `widgets`, gives the error `bad_manifest`.

## `plopp validate` codes

Errors (exit 1): `not_a_bundle` (not a folder named `*.plppx`), `no_index`, `too_large` (over 50 MB), `bad_manifest`, `bad_id`, `missing_file` (a relative `src`/`href` in an HTML file, the `icon`, or a widget `page` that is not in the bundle), `outside_link` (a link with `../` that leaves the bundle), `undeclared_folder` (`plopp.files.pick("x")` in an `.html`/`.js`/`.mjs` file without a `folders` entry `x`), `io`.

Warnings (exit 0, still fix them): `no_id`, `unknown_key`, `no_guard` (`index.html` does not contain `window.plopp`).

Links checked: `src=` and `href=` in HTML outside `<script>` text. Not checked: `http:`/`https:`/`data:` and other URLs with `:`, links starting with `/` or `#`, and values with `${` or `{{`.

## JSON Schema

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://plopp.app/schema/manifest.v1.json",
  "title": "Plopp app manifest (plopp.json)",
  "type": "object",
  "additionalProperties": true,
  "properties": {
    "$schema": { "type": "string" },
    "id": { "type": ["string", "null"], "maxLength": 128, "pattern": "^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$" },
    "name": { "type": ["string", "null"] },
    "description": { "type": ["string", "null"] },
    "version": { "type": ["string", "null"] },
    "icon": { "type": ["string", "null"] },
    "folders": {
      "type": "array",
      "items": { "type": "object", "required": ["id", "reason"], "properties": { "id": { "type": "string" }, "reason": { "type": "string" } } }
    },
    "actions": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["id", "title"],
        "properties": {
          "id": { "type": "string" },
          "title": { "type": "string" },
          "argument": { "type": ["object", "null"], "required": ["label"], "properties": { "label": { "type": "string" } } }
        }
      }
    },
    "widgets": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["id", "title", "size", "page"],
        "properties": {
          "id": { "type": "string" },
          "title": { "type": "string" },
          "size": { "enum": ["small", "medium"] },
          "page": { "type": "string" }
        }
      }
    }
  }
}
```

Unknown keys are allowed by Plopp (`additionalProperties: true`) but `plopp validate` warns about them.
