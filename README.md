# Lasoon website

Static site published with GitHub Pages from the `main` branch:
https://ai3nutrition.github.io/web-nutrition/

Pages: home (store links), Privacy Policy, Terms of Use — in 18 languages.

## Editing texts

All texts live in `src/i18n/<language>.json` (English is `en.json`, the source for translations).
Shared values — contact email, data controller, store links and the language list — are in `src/site.json`.

After changing any of them, rebuild the HTML:

```sh
node tools/build.mjs
```

and commit both the JSON and the generated `*.html` files (GitHub Pages serves the HTML as is, there is no build step on GitHub).

## Layout

- English pages are in the root (`index.html`, `privacy.html`, `terms.html`) — the app links to them.
- Other languages are in folders: `uk/`, `de/`, `pt-br/`, `ar/` (right-to-left), …
- On the first visit to an English page, `js/site.js` switches to the browser's language if the site has it; the language picker remembers the choice.
- When store links are set in `src/site.json`, phones are sent to the matching store automatically.

Fonts: Fixel by MacPaw, OFL-1.1 (`fonts/Fixel-OFL.txt`).
