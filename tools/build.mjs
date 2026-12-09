// Builds the static site from src/i18n/<lang>.json into plain HTML files that GitHub Pages serves as is.
// English goes to the repository root (the app links to /privacy.html and /terms.html),
// every other language to /<code>/.
//
// Usage: node tools/build.mjs

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const site = JSON.parse(readFileSync(join(root, "src/site.json"), "utf8"));
const PAGES = ["index", "privacy", "terms"];

// Content hash appended to CSS/JS links, so browsers that cached an older file (GitHub Pages allows
// 10 minutes) do not combine new HTML with an old stylesheet after a deploy.
const version = (file) => createHash("sha1").update(readFileSync(join(root, file))).digest("hex").slice(0, 8);
const CSS_VERSION = version("css/style.css");
const JS_VERSION = version("js/site.js");

const available = site.languages.filter((l) => existsSync(join(root, `src/i18n/${l.code}.json`)));
const strings = Object.fromEntries(
  available.map((l) => [l.code, JSON.parse(readFileSync(join(root, `src/i18n/${l.code}.json`), "utf8"))])
);

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function fill(text, lang) {
  return text
    .replaceAll("{controller}", esc(site.controller))
    .replaceAll("{email}", esc(site.email))
    .replaceAll("{privacyUrl}", "privacy.html");
}

/** Relative path from a page of `from` language to `page` of `to` language. */
function href(fromLang, toLang, page) {
  const up = fromLang.dir ? "../" : "";
  const dir = toLang.dir ? `${toLang.dir}/` : "";
  const file = page === "index" ? "" : `${page}.html`;
  const path = `${up}${dir}${file}`;
  return path || "./";
}

function absolute(lang, page) {
  const dir = lang.dir ? `${lang.dir}/` : "";
  return `${site.baseUrl}${dir}${page === "index" ? "" : `${page}.html`}`;
}

function languagePicker(lang, page, t) {
  const options = available
    .map((l) => {
      const name = strings[l.code].name;
      return `<option value="${href(lang, l, page)}" data-lang="${l.code}"${l.code === lang.code ? " selected" : ""}>${esc(name)}</option>`;
    })
    .join("");
  return `<label class="lang-picker"><span class="sr-only">${esc(t.nav.language)}</span>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18"><path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-9-9h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
        <select id="lang-select">${options}</select></label>`;
}

function layout(lang, page, t, title, description, body) {
  const a = lang.dir ? "../" : "";
  const alternates = available
    .map((l) => `  <link rel="alternate" hreflang="${site.languages.find((x) => x.code === l.code).htmlLang}" href="${absolute(l, page)}" />`)
    .join("\n");
  return `<!doctype html>
<html lang="${lang.htmlLang}" dir="${t.dir === "rtl" ? "rtl" : "ltr"}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="theme-color" content="#FAF7F2" />
  <link rel="icon" href="${a}img/logo.png" />
  <link rel="canonical" href="${absolute(lang, page)}" />
${alternates}
  <link rel="alternate" hreflang="x-default" href="${absolute(available[0], page)}" />
  <link rel="stylesheet" href="${a}css/style.css?v=${CSS_VERSION}" />
</head>
<body data-page="${page}" data-lang="${lang.code}" data-root="${lang.dir ? "../" : ""}">
  <header class="topbar">
    <a class="brand" href="${href(lang, lang, "index")}"><img src="${a}img/logo.png" alt="" width="32" height="32" /><span>Lasoon</span></a>
    ${languagePicker(lang, page, t)}
  </header>
${body}
  <footer class="footer">
    <nav>
      <a href="${href(lang, lang, "index")}">${esc(t.nav.home)}</a>
      <a href="${href(lang, lang, "privacy")}">${esc(t.nav.privacy)}</a>
      <a href="${href(lang, lang, "terms")}">${esc(t.nav.terms)}</a>
    </nav>
    <p>© 2026 Lasoon · <a href="mailto:${esc(site.email)}">${esc(site.email)}</a></p>
  </footer>
  <script>window.LASOON = ${JSON.stringify({
    languages: available.map((l) => ({ code: l.code, dir: l.dir })),
    storeLinks: site.storeLinks,
    redirectAndroid: t.home.redirectAndroid,
    redirectIos: t.home.redirectIos
  })};</script>
  <script src="${a}js/site.js?v=${JS_VERSION}"></script>
</body>
</html>
`;
}

// A store button appears only once the app is live there ("#" in site.json means not yet).
function storeButton(url, kind, label) {
  if (!url || url === "#") return "";
  return `        <a class="store-button ${kind}" href="${url}" id="${kind}-link">${esc(label)}</a>\n`;
}

function homeBody(lang, t) {
  const a = lang.dir ? "../" : "";
  const features = t.home.features
    .map((f) => `      <li class="feature"><span class="feature-icon" aria-hidden="true">${f.icon}</span><div><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p></div></li>`)
    .join("\n");
  return `  <main class="home">
    <section class="hero">
      <img class="hero-beaver" src="${a}img/beaver_happy.png" alt="" width="220" height="220" />
      <h1>${esc(t.home.tagline)}</h1>
      <p class="lead">${esc(t.home.subtitle)}</p>
      <div class="store-buttons">
${storeButton(site.storeLinks.googlePlay, "google-play", t.home.googlePlay)}${storeButton(site.storeLinks.appStore, "app-store", t.home.appStore)}      </div>
      <p class="redirect-note" id="redirect-note" aria-live="polite"></p>
    </section>
    <ul class="features">
${features}
    </ul>
    <p class="privacy-note">🔒 ${esc(t.home.privacyNote)}</p>
  </main>`;
}

function legalBody(lang, t, doc) {
  const sections = doc.sections
    .map((s) => {
      const blocks = s.blocks
        .map((b) => (b.ul ? `<ul>${b.ul.map((li) => `<li>${fill(li, lang)}</li>`).join("")}</ul>` : `<p>${fill(b.p, lang)}</p>`))
        .join("\n        ");
      return `      <section>\n        <h2>${esc(s.h)}</h2>\n        ${blocks}\n      </section>`;
    })
    .join("\n");
  return `  <main class="legal">
    <a class="back-link" href="${href(lang, lang, "index")}">${t.dir === "rtl" ? "→" : "←"} ${esc(t.nav.back)}</a>
    <h1>${esc(doc.title)}</h1>
    <p class="effective">${esc(doc.effective)}</p>
    <p class="intro">${fill(doc.intro, lang)}</p>
${sections}
  </main>`;
}

let count = 0;
for (const lang of available) {
  const t = strings[lang.code];
  const outDir = lang.dir ? join(root, lang.dir) : root;
  mkdirSync(outDir, { recursive: true });
  for (const page of PAGES) {
    let html;
    if (page === "index") html = layout(lang, page, t, t.meta.title, t.meta.description, homeBody(lang, t));
    else html = layout(lang, page, t, `${t[page].title} — Lasoon`, t[page].intro.replace(/<[^>]+>/g, ""), legalBody(lang, t, t[page]));
    writeFileSync(join(outDir, `${page}.html`), html);
    count++;
  }
}
console.log(`Built ${count} pages for ${available.length} languages: ${available.map((l) => l.code).join(", ")}`);
