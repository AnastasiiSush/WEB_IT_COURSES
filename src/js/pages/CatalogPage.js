import { createCourseCard } from "../components/CourseCard.js";
import { ListView } from "../components/ListView.js";
import { Paginator } from "../components/Paginator.js";
import { HashRouter } from "../core/router.js";
import { Store } from "../core/store.js";
import { debounce, qs, qsa } from "../core/utils.js";
import { courseService, DEFAULT_SORT, SORT_OPTIONS } from "../services/CourseService.js";

const PER_PAGE = 6;
const LIST_FILTERS = ["category", "level", "format", "duration"];

const DEFAULT_STATE = {
  q: "",
  category: [],
  level: [],
  format: [],
  duration: [],
  sort: DEFAULT_SORT,
  page: 1,
};

/**
 * Courses catalog: search + filters + sort + pagination.
 * The single source of truth is the URL hash (#/list?q=..&category=..&page=..),
 * mirrored into a Store; every UI control writes to the URL, the router reads it back.
 */
export class CatalogPage {
  constructor(root) {
    this.root = root;
    this.store = new Store({ ...DEFAULT_STATE, items: [], total: 0, loading: false, error: null });
    this.requestId = 0;

    this.searchForm = qs(".search-form", root);
    this.searchInput = qs("#course-search", root);
    this.filtersForm = qs("#filters-form", root);
    this.sortSelect = qs("#sort-select", root);
    this.quickButtons = qsa(".quick-filters [data-category]", root);
    this.countHeading = qs("#results-count", root);

    this.listView = new ListView(qs("#courses-list", root), {
      renderItem: createCourseCard,
      itemClass: "courses-grid__item",
      skeletonCount: PER_PAGE,
      emptyText: "No courses match your search and filters.",
      emptyAction: { label: "Reset filters", onClick: () => this.navigate(DEFAULT_STATE) },
    });

    this.paginator = new Paginator(qs("#courses-pagination", root), {
      onChange: (page) => {
        this.navigate({ ...this.state(), page });
        this.countHeading.focus({ preventScroll: true });
        this.countHeading.scrollIntoView({ behavior: "smooth", block: "start" });
      },
    });

    this.router = new HashRouter({
      notFound: () => this.navigate(this.state(), { replace: true }),
    });
    this.router.on("/list", ({ query }) => this.applyRoute(query));

    this.bindEvents();
    this.store.subscribe(() => this.render());
    this.router.start();
  }

  state() {
    const { q, category, level, format, duration, sort, page } = this.store.get();
    return { q, category, level, format, duration, sort, page };
  }

  // ---------- URL <-> state ----------

  static fromQuery(query) {
    const list = (value) => (value ? value.split(",").filter(Boolean) : []);
    const page = Number.parseInt(query.page, 10);
    return {
      q: query.q || "",
      category: list(query.category),
      level: list(query.level),
      format: list(query.format),
      duration: list(query.duration),
      sort: SORT_OPTIONS[query.sort] ? query.sort : DEFAULT_SORT,
      page: Number.isFinite(page) && page > 0 ? page : 1,
    };
  }

  static toQuery(state) {
    return {
      q: state.q.trim(),
      category: state.category,
      level: state.level,
      format: state.format,
      duration: state.duration,
      sort: state.sort === DEFAULT_SORT ? "" : state.sort,
      page: state.page > 1 ? state.page : "",
    };
  }

  navigate(state, options) {
    this.router.navigate("/list", CatalogPage.toQuery(state), options);
  }

  /** Any change of filters resets the page to 1. */
  update(patch) {
    this.navigate({ ...this.state(), ...patch, page: 1 });
  }

  applyRoute(query) {
    this.store.set(CatalogPage.fromQuery(query));
    this.syncControls();
    this.load();
  }

  // ---------- UI -> URL ----------

  bindEvents() {
    const search = debounce((value) => this.update({ q: value }), 350);

    this.searchInput.addEventListener("input", (event) => search(event.target.value));
    this.searchForm.addEventListener("submit", (event) => {
      event.preventDefault();
      search.cancel();
      this.update({ q: this.searchInput.value });
    });

    this.filtersForm.addEventListener("change", () => this.update(this.readFilters()));
    this.filtersForm.addEventListener("submit", (event) => event.preventDefault());
    this.filtersForm.addEventListener("reset", () => {
      // "Reset all" clears search and filters, keeps the sort order
      search.cancel();
      this.navigate({ ...DEFAULT_STATE, sort: this.state().sort });
    });

    this.sortSelect.addEventListener("change", () => this.update({ sort: this.sortSelect.value }));

    this.quickButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const { category } = button.dataset;
        this.update({ category: category ? [category] : [] });
      });
    });
  }

  readFilters() {
    return Object.fromEntries(
      LIST_FILTERS.map((name) => [
        name,
        qsa(`input[name="${name}"]:checked`, this.filtersForm).map((input) => input.value),
      ]),
    );
  }

  // ---------- state -> UI ----------

  syncControls() {
    const state = this.state();

    if (document.activeElement !== this.searchInput) {
      this.searchInput.value = state.q;
    }
    this.sortSelect.value = state.sort;

    LIST_FILTERS.forEach((name) => {
      qsa(`input[name="${name}"]`, this.filtersForm).forEach((input) => {
        input.checked = state[name].includes(input.value);
      });
    });

    this.quickButtons.forEach((button) => {
      const { category } = button.dataset;
      const pressed = category ? state.category.length === 1 && state.category[0] === category : state.category.length === 0;
      button.setAttribute("aria-pressed", String(pressed));
    });
  }

  async load({ force = false } = {}) {
    const requestId = ++this.requestId;
    const state = this.state();
    this.store.set({ loading: true, error: null });

    try {
      const { items, total } = await courseService.search({ ...state, perPage: PER_PAGE }, { force });
      if (requestId !== this.requestId) {
        return; // a newer request has started – ignore stale response
      }

      const lastPage = Paginator.totalPages(total, PER_PAGE);
      if (total > 0 && state.page > lastPage) {
        this.navigate({ ...state, page: lastPage }, { replace: true });
        return;
      }

      this.store.set({ items, total, loading: false });
    } catch (error) {
      if (requestId === this.requestId) {
        this.store.set({ loading: false, error: error.message, items: [], total: 0 });
      }
    }
  }

  render() {
    const { items, total, loading, error, page } = this.store.get();

    if (loading) {
      this.countHeading.textContent = "Loading courses…";
      this.listView.showLoading();
      return;
    }

    if (error) {
      this.countHeading.textContent = "Courses are unavailable";
      this.listView.showError(error, () => this.load({ force: true }));
      this.paginator.render({ page: 1, total: 0, perPage: PER_PAGE });
      return;
    }

    const from = total ? (page - 1) * PER_PAGE + 1 : 0;
    const to = Math.min(page * PER_PAGE, total);
    this.countHeading.textContent = total
      ? `Showing ${from}–${to} of ${total} ${total === 1 ? "course" : "courses"}`
      : "Showing 0 courses";

    this.listView.render(items);
    this.paginator.render({ page, total, perPage: PER_PAGE });
  }
}
