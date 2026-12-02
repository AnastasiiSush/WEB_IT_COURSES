import { i18n } from "../core/i18n.js";

export class Burger {
  constructor(button, nav) {
    this.button = button;
    this.nav = nav;

    button.addEventListener("click", () => this.setOpen(!this.isOpen()));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && this.isOpen()) {
        this.setOpen(false);
        this.button.focus();
      }
    });
  }

  static init() {
    const button = document.querySelector(".header__burger");
    const nav = document.getElementById("main-nav");
    return button && nav ? new Burger(button, nav) : null;
  }

  isOpen() {
    return this.button.getAttribute("aria-expanded") === "true";
  }

  setOpen(isOpen) {
    this.button.setAttribute("aria-expanded", String(isOpen));
    const labelKey = isOpen ? "nav.closeMenu" : "nav.openMenu";
    this.button.dataset.i18nAriaLabel = labelKey;
    this.button.setAttribute("aria-label", i18n.t(labelKey));
    this.nav.classList.toggle("nav--open", isOpen);
  }
}
