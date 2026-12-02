import { courseService } from "../services/CourseService.js";
import { formatNumber } from "../core/format.js";
import { h, storage } from "../core/utils.js";
import { toast } from "./Toast.js";

const LIKED_KEY = "sits:liked";

const likedStore = {
  all() {
    return new Set(storage.get(LIKED_KEY, []));
  },
  has(id) {
    return this.all().has(id);
  },
  set(id, liked) {
    const ids = this.all();
    if (liked) {
      ids.add(id);
    } else {
      ids.delete(id);
    }
    storage.set(LIKED_KEY, [...ids]);
  },
};

/**
 * Like button with optimistic UI:
 * the counter changes immediately, the PATCH runs in the background,
 * and the previous state is restored if json-server returns an error.
 */
export class LikeButton {
  constructor(course, { service = courseService, variant = "" } = {}) {
    this.course = course;
    this.service = service;
    this.state = { liked: likedStore.has(course.id), likes: Number(course.likes) || 0 };
    this.pending = false;

    this.count = h("span", { class: "like-button__count" });
    this.element = h(
      "button",
      {
        type: "button",
        class: `like-button${variant ? ` like-button--${variant}` : ""}`,
        onClick: () => this.toggle(),
      },
      h("span", { class: "like-button__icon", "aria-hidden": "true" }, "♥"),
      this.count,
    );
    this.apply(this.state);
  }

  apply({ liked, likes }) {
    this.state = { liked, likes };
    this.element.setAttribute("aria-pressed", String(liked));
    this.element.setAttribute(
      "aria-label",
      `${liked ? "Unlike" : "Like"} ${this.course.title} (${formatNumber(likes)} likes)`,
    );
    this.count.textContent = formatNumber(likes);
  }

  async toggle() {
    if (this.pending) {
      return;
    }

    const previous = { ...this.state };
    const next = { liked: !previous.liked, likes: previous.likes + (previous.liked ? -1 : 1) };

    // 1. Optimistic update
    this.apply(next);
    likedStore.set(this.course.id, next.liked);
    this.pending = true;
    this.element.classList.add("like-button--pending");

    try {
      // 2. Persist on the server
      const updated = await this.service.setLikes(this.course.id, next.likes);
      this.apply({ liked: next.liked, likes: Number(updated.likes) });
    } catch (error) {
      // 3. Roll back on failure
      this.apply(previous);
      likedStore.set(this.course.id, previous.liked);
      this.element.classList.remove("like-button--shake");
      // restart animation
      void this.element.offsetWidth;
      this.element.classList.add("like-button--shake");
      toast.error(`Your like was not saved: ${error.message}`);
    } finally {
      this.pending = false;
      this.element.classList.remove("like-button--pending");
    }
  }
}
