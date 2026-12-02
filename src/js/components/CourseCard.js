import { capitalize, formatDuration, formatPrice } from "../core/format.js";
import { h } from "../core/utils.js";
import { LikeButton } from "./LikeButton.js";

export const courseUrl = (id) => `details.html#/item/${id}`;

/** Builds the same BEM markup as the former partials/card.ejs, from API data. */
export function createCourseCard(course) {
  const like = new LikeButton(course, { variant: "card" });

  return h(
    "article",
    { class: "card" },
    h(
      "div",
      { class: "card__body" },
      h(
        "div",
        { class: "card__meta" },
        h("span", { class: "card__label" }, capitalize(course.level)),
        h("span", { class: "card__note" }, formatDuration(course.durationMonths)),
      ),
      h("h3", { class: "card__title" }, course.title),
      h("p", { class: "card__text" }, course.description),
      course.tags?.length
        ? h("ul", { class: "card__tags", "aria-label": "Tags" }, course.tags.map((tag) => h("li", { class: "card__tag" }, tag)))
        : null,
      h(
        "div",
        { class: "card__stats" },
        h("span", { class: "card__rating", "aria-label": `Rating ${course.rating} out of 5` }, `★ ${course.rating}`),
        like.element,
      ),
      h(
        "div",
        { class: "card__footer" },
        h("span", { class: "card__price" }, `${formatPrice(course.monthly)} / mo`),
        h(
          "a",
          { class: "button button--primary button--sm", href: courseUrl(course.id) },
          "Learn More",
          h("span", { class: "visually-hidden" }, ` about ${course.title}`),
        ),
      ),
    ),
  );
}
