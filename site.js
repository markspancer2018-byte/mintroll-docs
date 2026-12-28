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
  const siteHeader = document.querySelector(".site-header");
  const headerInner = document.querySelector(".header-inner");
  const siteMenu = document.getElementById("site-menu");
  const menuButton = document.querySelector(".menu-button");
  const responsiveTables = Array.from(document.querySelectorAll("table.responsive-table"));
  const supportsPopover = Object.hasOwn(HTMLElement.prototype, "popover");
  const dict = window.MINTROLL_I18N || {};
  const translatableNodes = Array.from(document.querySelectorAll("[data-i18n]"));
  let lastCollapsedWidth = 0;

  for (const node of translatableNodes) {
    if (!Object.hasOwn(node.dataset, "en")) {
      node.dataset.en = node.textContent;
    }
  }

  const pageTitleKey = document.body?.dataset?.pageTitle || "";
  const defaultTitle = document.title;

  function syncTableLabels() {
    for (const table of responsiveTables) {
      const headers = Array.from(table.querySelectorAll("thead th"));
      headers.forEach((th, index) => {
        const label = (th.textContent || "").trim();
        if (label) {
          table.style.setProperty(`--label-${index + 1}`, JSON.stringify(label));
        }
      });
    }
  }

  function setFallbackMenuOpen(isOpen) {
    if (!siteMenu) return;
    siteMenu.classList.toggle(":popover-open", isOpen);
    menuButton?.setAttribute("aria-expanded", String(isOpen));
  }

  function syncNavLayout(force = false) {
    if (!siteHeader || !headerInner || !siteMenu) return;
    const isWide = siteHeader.classList.contains("is-wide");
    const headerWidth = headerInner.clientWidth;
    if (!force && !isWide && headerWidth <= lastCollapsedWidth) return;

    const wasOpen = supportsPopover
      ? siteMenu.matches(":popover-open")
      : siteMenu.classList.contains(":popover-open");

    siteHeader.classList.add("is-measuring");
    siteHeader.classList.add("is-wide");
    siteMenu.removeAttribute("popover");
    siteMenu.classList.remove(":popover-open");

    const fits = headerInner.scrollWidth <= headerInner.clientWidth + 1;

    if (fits) {
      menuButton?.setAttribute("aria-expanded", "false");
      lastCollapsedWidth = 0;
    } else {
      siteHeader.classList.remove("is-wide");
      siteMenu.setAttribute("popover", "auto");
      lastCollapsedWidth = headerWidth;
      if (wasOpen) {
        if (supportsPopover) {
          try {
            siteMenu.showPopover();
          } catch {
            // Ignore if popover cannot be shown in current state
          }
        } else {
          setFallbackMenuOpen(true);
        }
      } else {
        menuButton?.setAttribute("aria-expanded", "false");
      }
    }

    requestAnimationFrame(() => {
      siteHeader.classList.remove("is-measuring");
    });
  }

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

    syncTableLabels();
    syncNavLayout(true);

    if (persist) {
      try {
        localStorage.setItem(LANG_KEY, safeLang);
      } catch {
        // Ignore storage restrictions
      }
    }
  }

  if (supportsPopover && siteMenu) {
    siteMenu.addEventListener("toggle", (event) => {
      menuButton?.setAttribute("aria-expanded", String(event.newState === "open"));
    });
  } else if (menuButton && siteMenu) {
    menuButton.addEventListener("click", () => {
      if (siteHeader?.classList.contains("is-wide")) return;
      const willOpen = !siteMenu.classList.contains(":popover-open");
      setFallbackMenuOpen(willOpen);
    });
    document.addEventListener("click", (event) => {
      if (!siteMenu.classList.contains(":popover-open")) return;
      if (!siteMenu.contains(event.target) && !menuButton.contains(event.target)) {
        setFallbackMenuOpen(false);
      }
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && siteMenu.classList.contains(":popover-open")) {
        setFallbackMenuOpen(false);
        menuButton.focus();
      }
    });
  }

  applyLang(resolveInitialLang(), false);

  if (typeof ResizeObserver === "function" && siteHeader && siteMenu) {
    const ro = new ResizeObserver(() => syncNavLayout(false));
    ro.observe(siteHeader);
    ro.observe(siteMenu);
  }
  document.fonts?.ready?.then(() => syncNavLayout(true));

  langSelect?.addEventListener("change", (event) => {
    const chosen = normalizeLang(event.target.value) || "en";
    applyLang(chosen, true);
  });
})();
