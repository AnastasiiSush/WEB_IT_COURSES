import { h } from "../core/utils.js";

/**
 * Numbered pagination with Prev / Next and ellipsis.
 * Renders into a <nav aria-label="Pagination"> element.
 */
export class Paginator {
  constructor(root, { onChange, window: pageWindow = 1 }) {
    this.root = root;
    this.onChange = onChange;
    this.pageWindow = pageWindow;
    this.page = 1;
    this.totalPages = 1;

    this.root.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-page]");
      if (!button || button.disabled) {
        return;
      }
      const page = Number(button.dataset.page);
      if (page !== this.page) {
        this.onChange(page);
      }
    });
  }

  static totalPages(total, perPage) {
    return Math.max(1, Math.ceil(total / perPage));
  }

  pages() {
    const { page, totalPages, pageWindow } = this;
    const result = [];
    for (let i = 1; i <= totalPages; i += 1) {
      const isEdge = i === 1 || i === totalPages;
      const isNear = Math.abs(i - page) <= pageWindow;
      if (isEdge || isNear) {
        result.push(i);
      } else if (result[result.length - 1] !== "…") {
        result.push("…");
      }
    }
    return result;
  }

  render({ page, total, perPage }) {
    this.page = page;
    this.totalPages = Paginator.totalPages(total, perPage);

    if (this.totalPages <= 1) {
      this.root.hidden = true;
      this.root.replaceChildren();
      return;
    }
    this.root.hidden = false;

    const navButton = (label, target, disabled, rel) =>
      h(
        "button",
        {
          type: "button",
          class: `pagination__button pagination__button--${rel}`,
          dataset: { page: String(target) },
          disabled,
          "aria-label": `${label} page`,
        },
        rel === "prev" ? "‹ Prev" : "Next ›",
      );

    const items = this.pages().map((item) => {
      if (item === "…") {
        return h("li", { class: "pagination__item pagination__item--gap", "aria-hidden": "true" }, "…");
      }
      const isCurrent = item === page;
      return h(
        "li",
        { class: "pagination__item" },
        h(
          "button",
          {
            type: "button",
            class: `pagination__button${isCurrent ? " pagination__button--current" : ""}`,
            dataset: { page: String(item) },
            "aria-label": `Page ${item}`,
            "aria-current": isCurrent ? "page" : null,
          },
          String(item),
        ),
      );
    });

    this.root.replaceChildren(
      h(
        "ul",
        { class: "pagination__list" },
        h("li", { class: "pagination__item" }, navButton("Previous", page - 1, page <= 1, "prev")),
        ...items,
        h("li", { class: "pagination__item" }, navButton("Next", page + 1, page >= this.totalPages, "next")),
      ),
    );
  }
}
