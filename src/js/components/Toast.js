import { h } from "../core/utils.js";

/** Small non-blocking notifications (announced via aria-live). */
class Toaster {
  constructor() {
    this.region = null;
  }

  ensureRegion() {
    if (!this.region) {
      this.region = h("div", { class: "toast-region", "aria-live": "polite", "aria-atomic": "false" });
      document.body.append(this.region);
    }
    return this.region;
  }

  show(message, type = "info", timeout = 4500) {
    const toast = h(
      "div",
      { class: `toast toast--${type}`, role: type === "error" ? "alert" : "status" },
      h("span", { class: "toast__text" }, message),
      h(
        "button",
        { type: "button", class: "toast__close", "aria-label": "Dismiss notification", onClick: () => toast.remove() },
        "×",
      ),
    );
    this.ensureRegion().append(toast);
    setTimeout(() => toast.remove(), timeout);
    return toast;
  }

  success(message) {
    return this.show(message, "success");
  }

  error(message) {
    return this.show(message, "error", 6000);
  }
}

export const toast = new Toaster();
