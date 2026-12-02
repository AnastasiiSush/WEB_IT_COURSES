import { endpoints } from "../api/endpoints.js";
import { ItemService } from "./ItemService.js";

export const SORT_OPTIONS = {
  popularity: { _sort: "students", _order: "desc" },
  rating: { _sort: "rating,students", _order: "desc,desc" },
  newest: { _sort: "createdAt", _order: "desc" },
  "price-asc": { _sort: "price", _order: "asc" },
  "price-desc": { _sort: "price", _order: "desc" },
};

export const DEFAULT_SORT = "popularity";

export class CourseService extends ItemService {
  constructor(options) {
    super(endpoints.courses, options);
    this.reviews = new ItemService(endpoints.reviews, options);
    this.instructors = new ItemService(endpoints.instructors, options);
    this.enrollments = new ItemService(endpoints.enrollments, options);
  }

  /**
   * Translates catalog UI state into json-server query params.
   * Filtering, search, sorting and pagination all happen on the server.
   */
  static toQuery({ q, category, level, format, duration, sort, page, perPage }) {
    return {
      q: q?.trim(),
      category,
      level,
      formats_like: format,
      durationGroup: duration,
      ...(SORT_OPTIONS[sort] || SORT_OPTIONS[DEFAULT_SORT]),
      _page: page,
      _limit: perPage,
    };
  }

  search(state, options) {
    return this.list(CourseService.toQuery(state), options);
  }

  popular(limit = 3) {
    return this.list({ ...SORT_OPTIONS.rating, _limit: limit });
  }

  async getReviews(courseId) {
    const { items } = await this.reviews.list({ courseId, _sort: "date", _order: "desc" });
    return items;
  }

  getInstructor(id) {
    return this.instructors.getById(id);
  }

  setLikes(courseId, likes) {
    return this.update(courseId, { likes });
  }

  enroll(payload) {
    return this.enrollments.create(payload);
  }
}

export const courseService = new CourseService();
