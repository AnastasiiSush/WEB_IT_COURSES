/**
 * Minimal hash router without dependencies.
 *
 *   #/list?q=js&page=2   -> path "/list", query { q: "js", page: "2" }
 *   #/item/3             -> path "/item/:id", params { id: "3" }
 */
export class HashRouter {
  constructor({ notFound = null } = {}) {
    this.routes = [];
    this.notFound = notFound;
    this.lastRoute = null; // hash of the last resolved route
    this.handleChange = this.handleChange.bind(this);
  }

  /** Route hashes start with "#/"; anything else (#main, #contacts) is an ordinary in-page anchor. */
  static isAnchor(hash = window.location.hash) {
    return hash.length > 1 && !hash.startsWith("#/");
  }

  static parse(hash = window.location.hash) {
    const raw = HashRouter.isAnchor(hash) ? "/" : hash.replace(/^#/, "") || "/";
    const [pathPart, queryPart = ""] = raw.split("?");
    const path = pathPart.startsWith("/") ? pathPart : `/${pathPart}`;
    const query = Object.fromEntries(new URLSearchParams(queryPart));
    return { path, query };
  }

  static build(path, query = {}) {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      const normalized = Array.isArray(value) ? value.join(",") : value;
      if (normalized !== undefined && normalized !== null && normalized !== "") {
        params.set(key, normalized);
      }
    });
    const search = params.toString();
    return `#${path}${search ? `?${search}` : ""}`;
  }

  on(pattern, handler) {
    const keys = [];
    const source = pattern
      .split("/")
      .map((segment) => {
        if (segment.startsWith(":")) {
          keys.push(segment.slice(1));
          return "([^/]+)";
        }
        return segment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      })
      .join("/");
    this.routes.push({ regex: new RegExp(`^${source}/?$`), keys, handler });
    return this;
  }

  start() {
    window.addEventListener("hashchange", this.handleChange);
    this.handleChange();
    return this;
  }

  stop() {
    window.removeEventListener("hashchange", this.handleChange);
  }

  current() {
    return HashRouter.parse();
  }

  navigate(path, query = {}, { replace = false } = {}) {
    const hash = HashRouter.build(path, query);
    if (hash === window.location.hash) {
      return;
    }
    if (replace) {
      // replaceState does not fire "hashchange", so resolve manually
      window.history.replaceState(null, "", hash);
      this.handleChange();
    } else {
      window.location.hash = hash;
    }
  }

  handleChange() {
    const hash = window.location.hash;

    // In-page anchor (skip link, #contacts...) after a route is shown: keep the current view,
    // the browser just scrolls to the element. On first load it falls through to the default route.
    if (HashRouter.isAnchor(hash) && this.lastRoute !== null) {
      // The browser has already scrolled to the anchor; put the route back into the URL
      // so a reload or a shared link still opens the same course / filters.
      if (this.lastRoute) {
        window.history.replaceState(null, "", this.lastRoute);
      }
      return;
    }
    // Coming back (history "Back") from an anchor to the route that is already rendered
    if (!HashRouter.isAnchor(hash) && hash === this.lastRoute) {
      return;
    }
    this.lastRoute = HashRouter.isAnchor(hash) ? "" : hash;

    const { path, query } = HashRouter.parse(hash);

    for (const route of this.routes) {
      const match = route.regex.exec(path);
      if (match) {
        const params = Object.fromEntries(route.keys.map((key, index) => [key, decodeURIComponent(match[index + 1])]));
        route.handler({ path, params, query });
        return;
      }
    }

    if (this.notFound) {
      this.notFound({ path, query });
    }
  }
}
