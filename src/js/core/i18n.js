import en from "../../i18n/en.json";

const DICTIONARIES = { en };

// data-attribute -> what it fills on the element
const ATTRIBUTE_MAP = [
  ["data-i18n-placeholder", "placeholder"],
  ["data-i18n-aria-label", "aria-label"],
  ["data-i18n-title", "title"],
  ["data-i18n-alt", "alt"],
];

/**
 * Minimal i18n layer.
 * Text nodes are marked in the markup with keys (data-i18n="catalog.title"),
 * the dictionary lives separately in src/i18n/<locale>.json.
 * The English text stays in the HTML as a fallback, so the page works even without JS.
 */
export class I18n {
  constructor(locale = document.documentElement.lang || "en") {
    this.locale = DICTIONARIES[locale] ? locale : "en";
    this.dict = DICTIONARIES[this.locale];
  }

  /** Looks up "a.b.c" in the dictionary and fills {placeholders}; returns the key if missing. */
  t(key, params = {}) {
    const value = key.split(".").reduce((node, part) => node?.[part], this.dict);
    if (typeof value !== "string") {
      if (import.meta.env.DEV) {
        console.warn(`[i18n] Missing key: ${key}`);
      }
      return key;
    }
    return value.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match));
  }

  /** Applies translations to every marked element inside root. */
  apply(root = document) {
    root.querySelectorAll("[data-i18n]").forEach((node) => {
      node.textContent = this.t(node.dataset.i18n);
    });

    ATTRIBUTE_MAP.forEach(([dataAttr, targetAttr]) => {
      root.querySelectorAll(`[${dataAttr}]`).forEach((node) => {
        node.setAttribute(targetAttr, this.t(node.getAttribute(dataAttr)));
      });
    });
  }
}

export const i18n = new I18n();
