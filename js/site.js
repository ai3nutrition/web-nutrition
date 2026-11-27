(function () {
  var cfg = window.LASOON || {};
  var body = document.body;
  var page = body.getAttribute("data-page");
  var current = body.getAttribute("data-lang");
  var root = body.getAttribute("data-root") || "";
  var STORAGE_KEY = "lasoon-lang";

  function pageFile() {
    return page === "index" ? "" : page + ".html";
  }

  function urlFor(code) {
    var lang = (cfg.languages || []).filter(function (l) { return l.code === code; })[0];
    if (!lang) return null;
    return root + (lang.dir ? lang.dir + "/" : "") + pageFile();
  }

  function remember(code) {
    try { localStorage.setItem(STORAGE_KEY, code); } catch (e) {}
  }

  function stored() {
    try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
  }

  // Maps a browser language like "pt-PT" or "zh-CN" to one of the site's languages.
  function match(browserLang) {
    var tag = String(browserLang || "").toLowerCase();
    var codes = (cfg.languages || []).map(function (l) { return l.code; });
    if (codes.indexOf(tag) !== -1) return tag;
    var base = tag.split("-")[0];
    if (base === "pt") return "pt-br";
    if (codes.indexOf(base) !== -1) return base;
    return null;
  }

  // First visit to an English page: follow the browser language once; after that, the picker decides.
  function autoLanguage() {
    if (current !== "en") return false;
    var saved = stored();
    var target = saved;
    if (!saved) {
      var langs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language];
      for (var i = 0; i < langs.length && !target; i++) target = match(langs[i]);
    }
    if (target && target !== "en") {
      var url = urlFor(target);
      if (url) { window.location.replace(url); return true; }
    }
    return false;
  }

  function setupPicker() {
    var select = document.getElementById("lang-select");
    if (!select) return;
    select.addEventListener("change", function () {
      var option = select.options[select.selectedIndex];
      remember(option.getAttribute("data-lang"));
      window.location.href = option.value;
    });
  }

  function redirectToStore() {
    if (page !== "index") return;
    var links = cfg.storeLinks || {};
    var ua = navigator.userAgent || "";
    var note = document.getElementById("redirect-note");
    var target = null;
    var text = "";
    if (/android/i.test(ua) && links.googlePlay && links.googlePlay !== "#") {
      target = links.googlePlay; text = cfg.redirectAndroid;
    } else if (/iphone|ipad|ipod/i.test(ua) && links.appStore && links.appStore !== "#") {
      target = links.appStore; text = cfg.redirectIos;
    }
    if (!target) return;
    if (note) note.textContent = text;
    setTimeout(function () { window.location.href = target; }, 1200);
  }

  if (autoLanguage()) return;
  setupPicker();
  redirectToStore();
})();
