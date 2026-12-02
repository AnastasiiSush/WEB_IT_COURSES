import { h } from "../core/utils.js";

/** Shared loading / error / empty block used outside of lists. */
export function createState({ type = "info", title, text = "", action = null }) {
  const actionNode = action
    ? action.href
      ? h("a", { class: "button button--primary button--sm", href: action.href }, action.label)
      : h("button", { type: "button", class: "button button--primary button--sm", onClick: action.onClick }, action.label)
    : null;

  return h(
    "div",
    { class: `state state--${type}`, role: type === "error" ? "alert" : "status" },
    type === "loading" ? h("span", { class: "spinner", "aria-hidden": "true" }) : null,
    h("p", { class: "state__title" }, title),
    text ? h("p", { class: "state__text" }, text) : null,
    actionNode,
  );
}
