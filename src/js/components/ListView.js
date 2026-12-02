import { h } from "../core/utils.js";

/**
 * Renders a collection into a <ul> and owns its loading / error / empty states.
 */
export class ListView {
  constructor(root, { renderItem, itemClass = "", skeletonCount = 3, emptyText = "Nothing found.", emptyAction = null }) {
    this.root = root;
    this.renderItem = renderItem;
    this.itemClass = itemClass;
    this.skeletonCount = skeletonCount;
    this.emptyText = emptyText;
    this.emptyAction = emptyAction;

    // Status region lives right before the list and is announced by screen readers
    this.status = h("div", { class: "list-status", role: "status", "aria-live": "polite" });
    root.before(this.status);
  }

  clearStatus() {
    this.status.replaceChildren();
  }

  showLoading(count = this.skeletonCount) {
    this.root.setAttribute("aria-busy", "true");
    this.status.replaceChildren(h("span", { class: "visually-hidden" }, "Loading…"));

    const skeletons = Array.from({ length: count }, () =>
      h(
        "li",
        { class: this.itemClass, "aria-hidden": "true" },
        h(
          "div",
          { class: "skeleton-card" },
          h("span", { class: "skeleton skeleton--pill" }),
          h("span", { class: "skeleton skeleton--title" }),
          h("span", { class: "skeleton skeleton--text" }),
          h("span", { class: "skeleton skeleton--text skeleton--short" }),
          h("span", { class: "skeleton skeleton--button" }),
        ),
      ),
    );
    this.root.replaceChildren(...skeletons);
  }

  showError(message, onRetry) {
    this.root.removeAttribute("aria-busy");
    this.root.replaceChildren();

    const retry = onRetry
      ? h("button", { type: "button", class: "button button--primary button--sm", onClick: onRetry }, "Try again")
      : null;

    this.status.replaceChildren(
      h(
        "div",
        { class: "state state--error", role: "alert" },
        h("p", { class: "state__title" }, "Something went wrong"),
        h("p", { class: "state__text" }, message),
        retry,
      ),
    );
  }

  render(items) {
    this.root.removeAttribute("aria-busy");

    if (!items.length) {
      this.root.replaceChildren();
      const action = this.emptyAction
        ? h(
            "button",
            { type: "button", class: "button button--secondary button--sm", onClick: this.emptyAction.onClick },
            this.emptyAction.label,
          )
        : null;
      this.status.replaceChildren(
        h("div", { class: "state state--empty" }, h("p", { class: "state__title" }, this.emptyText), action),
      );
      return;
    }

    this.clearStatus();
    this.root.replaceChildren(...items.map((item) => h("li", { class: this.itemClass }, this.renderItem(item))));
  }
}
