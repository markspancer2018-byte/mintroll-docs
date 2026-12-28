(() => {
  const LANG_KEY = "mintroll.siteLang";
  const SUPPORTED_LANGS = ["en", "uk", "de", "es", "fr", "it", "pl", "pt", "nl", "tr", "ja", "ko", "zh-Hans", "zh-Hant"];
  const LANG_CODES = {
    en: "EN",
    uk: "UK",
    de: "DE",
    es: "ES",
    fr: "FR",
    it: "IT",
    pl: "PL",
    pt: "PT",
    nl: "NL",
    tr: "TR",
    ja: "JA",
    ko: "KO",
    "zh-Hans": "ZH",
    "zh-Hant": "TW"
  };

  const langSelect = document.getElementById("lang-select");
  const langCodeBadge = document.getElementById("lang-code");
  const dict = window.MINTROLL_I18N || {};
  const translatableNodes = Array.from(document.querySelectorAll("[data-i18n]"));

  for (const node of translatableNodes) {
    if (!Object.hasOwn(node.dataset, "en")) {
      node.dataset.en = node.textContent;
    }
  }

  const pageTitleKey = document.body?.dataset?.pageTitle || "";
  const defaultTitle = document.title;

  function normalizeLang(raw) {
    if (!raw || typeof raw !== "string") return null;
    const lower = raw.trim().toLowerCase();
    if (lower.startsWith("ru")) return null;
    if (SUPPORTED_LANGS.includes(raw)) return raw;
    if (lower.startsWith("zh")) {
      if (lower.includes("hant") || lower.includes("tw") || lower.includes("hk") || lower.includes("mo")) {
        return "zh-Hant";
      }
      return "zh-Hans";
    }
    const base = lower.split("-")[0];
    return SUPPORTED_LANGS.includes(base) ? base : null;
  }

  function resolveInitialLang() {
    try {
      const urlLang = normalizeLang(new URLSearchParams(window.location.search).get("lang"));
      if (urlLang) return urlLang;
    } catch {
      // Ignore invalid URLSearchParams
    }
    try {
      const stored = normalizeLang(localStorage.getItem(LANG_KEY));
      if (stored) return stored;
    } catch {
      // Ignore storage restrictions
    }
    const prefs = Array.isArray(navigator.languages) && navigator.languages.length > 0
      ? navigator.languages
      : [navigator.language];
    for (const pref of prefs) {
      const matched = normalizeLang(pref);
      if (matched) return matched;
    }
    return "en";
  }

  function applyLang(lang, persist = false) {
    const safeLang = SUPPORTED_LANGS.includes(lang) ? lang : "en";
    const table = safeLang === "en" ? null : (dict[safeLang] || null);

    document.documentElement.lang = safeLang;
    if (langCodeBadge) langCodeBadge.textContent = LANG_CODES[safeLang] || "EN";
    if (langSelect && langSelect.value !== safeLang) langSelect.value = safeLang;

    for (const node of translatableNodes) {
      const key = node.dataset.i18n;
      const value = table && Object.hasOwn(table, key) ? table[key] : node.dataset.en;
      if (typeof value === "string") {
        node.textContent = value;
      }
    }

    if (pageTitleKey) {
      const titleVal = table && Object.hasOwn(table, pageTitleKey) ? table[pageTitleKey] : defaultTitle;
      if (typeof titleVal === "string") {
        document.title = titleVal;
      }
    }

    if (persist) {
      try {
        localStorage.setItem(LANG_KEY, safeLang);
      } catch {
        // Ignore storage restrictions
      }
    }
  }

  applyLang(resolveInitialLang(), false);

  langSelect?.addEventListener("change", (event) => {
    const chosen = normalizeLang(event.target.value) || "en";
    applyLang(chosen, true);
  });
})();
