import { createCourseCard } from "../components/CourseCard.js";
import { ListView } from "../components/ListView.js";
import { qs } from "../core/utils.js";
import { courseService } from "../services/CourseService.js";

/** Home page: "Explore Popular Courses" – top rated courses from the API. */
export class HomePage {
  constructor(root) {
    const list = qs("#popular-courses", root);
    if (!list) {
      return;
    }

    this.listView = new ListView(list, {
      renderItem: createCourseCard,
      itemClass: "courses-preview__item",
      skeletonCount: 3,
      emptyText: "No courses yet.",
    });
    this.load();
  }

  async load() {
    this.listView.showLoading();
    try {
      const { items } = await courseService.popular(3);
      this.listView.render(items);
    } catch (error) {
      this.listView.showError(error.message, () => this.load());
    }
  }
}
