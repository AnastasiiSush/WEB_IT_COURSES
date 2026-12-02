import { i18n } from "../core/i18n.js";
import { qsa, storage } from "../core/utils.js";

const STORAGE_KEY = "sits:theme";
const THEMES = ["light", "dark"];

/**
 * Light / dark theme switcher.
 * The theme is applied as <html data-theme="..."> (SCSS maps it to CSS custom properties),
 * saved in localStorage, and follows the OS setting until the user picks one.
 */
export class ThemeToggle {
  constructor(buttons) {
    this.buttons = buttons;
    this.media = window.matchMedia("(prefers-color-scheme: dark)");

    this.apply(ThemeToggle.saved() || (this.media.matches ? "dark" : "light"));

    this.buttons.forEach((button) => {
      button.addEventListener("click", () => this.toggle());
    });

    // Follow OS changes only while the user has not chosen a theme explicitly
    this.media.addEventListener("change", (event) => {
      if (!ThemeToggle.saved()) {
        this.apply(event.matches ? "dark" : "light");
      }
    });
  }

  static init() {
    return new ThemeToggle(qsa("[data-theme-toggle]"));
  }

  static saved() {
    const theme = storage.get(STORAGE_KEY);
    return THEMES.includes(theme) ? theme : null;
  }

  current() {
    return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  }

  toggle() {
    const next = this.current() === "dark" ? "light" : "dark";
    storage.set(STORAGE_KEY, next);
    this.apply(next);
  }

  apply(theme) {
    document.documentElement.dataset.theme = theme;
    const isDark = theme === "dark";
    this.buttons.forEach((button) => {
      button.setAttribute("aria-pressed", String(isDark));
      const labelKey = isDark ? "theme.toLight" : "theme.toDark";
      button.dataset.i18nAriaLabel = labelKey;
      button.setAttribute("aria-label", i18n.t(labelKey));
      button.title = i18n.t(isDark ? "theme.lightTitle" : "theme.darkTitle");
    });
  }
}
