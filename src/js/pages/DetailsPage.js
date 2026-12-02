import { LikeButton } from "../components/LikeButton.js";
import { createState } from "../components/StateMessage.js";
import { capitalize, formatDate, formatDuration, formatNumber, formatPrice, plural } from "../core/format.js";
import { HashRouter } from "../core/router.js";
import { h, qs } from "../core/utils.js";
import { courseService } from "../services/CourseService.js";

const enrollUrl = (id, plan) => `enrollment.html#/enroll/${id}${plan ? `?plan=${plan}` : ""}`;

/** Course details: #/item/:id */
export class DetailsPage {
  constructor(root) {
    this.root = root;
    this.status = qs("#course-status", root);
    this.content = qs("#course-content", root);
    this.requestId = 0;

    this.router = new HashRouter({ notFound: () => this.renderMissing() });
    // #/item/1?section=modules opens the course and scrolls to that section
    this.router.on("/item/:id", ({ params, query }) => this.load(params.id, query.section));
    this.router.start();
  }

  field(name) {
    return qs(`[data-field="${name}"]`, this.root);
  }

  slot(name) {
    return qs(`[data-slot="${name}"]`, this.root);
  }

  setStatus(node) {
    this.status.replaceChildren(...(node ? [node] : []));
  }

  renderMissing() {
    this.content.hidden = true;
    this.setStatus(
      createState({
        type: "empty",
        title: "No course selected",
        text: "Open a course from the catalog to see its details.",
        action: { label: "Browse courses", href: "courses.html" },
      }),
    );
  }

  async load(id, section = "") {
    const requestId = ++this.requestId;
    this.root.setAttribute("aria-busy", "true");
    this.content.hidden = true;
    this.setStatus(createState({ type: "loading", title: "Loading course…" }));

    try {
      const course = await courseService.getById(id);
      if (requestId !== this.requestId) {
        return;
      }
      this.setStatus(null);
      this.renderCourse(course);
      this.content.hidden = false;
      this.loadExtras(course, requestId);
      if (section) {
        document.getElementById(section)?.scrollIntoView({ block: "start" });
      }
    } catch (error) {
      if (requestId !== this.requestId) {
        return;
      }
      const notFound = error.status === 404;
      document.title = `${notFound ? "Course not found" : "Error"} | Success IT School`;
      this.setStatus(
        createState({
          type: "error",
          title: notFound ? "Course not found" : "Could not load the course",
          text: notFound ? `There is no course with id "${id}".` : error.message,
          action: notFound
            ? { label: "Back to catalog", href: "courses.html" }
            : { label: "Try again", onClick: () => this.load(id, section) },
        }),
      );
    } finally {
      if (requestId === this.requestId) {
        this.root.removeAttribute("aria-busy");
      }
    }
  }

  renderCourse(course) {
    document.title = `${course.title} | Success IT School`;
    this.updateSchema(course);

    this.field("crumb").textContent = course.title;
    this.field("level").textContent = capitalize(course.level);
    this.field("rating").textContent = `★ ${course.rating}`;
    this.field("students").textContent = `${formatNumber(course.students)} students enrolled`;
    this.field("title").textContent = course.title;
    this.field("description").textContent = course.description;
    this.field("instructor").textContent = "";

    const full = this.field("enroll-full");
    full.href = enrollUrl(course.id, "full");
    full.textContent = `Enroll Now — ${formatPrice(course.price)}`;

    const installment = this.field("enroll-installment");
    installment.href = enrollUrl(course.id, "installment");
    installment.textContent = `Pay in Installments (${formatPrice(course.monthly)}/mo)`;

    this.slot("like").replaceChildren(new LikeButton(course).element);
    this.renderFeatures(course);
    this.renderModules(course.modules || []);

    const modulesCount = course.modules?.length || 0;
    this.field("cta-text").textContent =
      `Get instant access to all ${plural(modulesCount, "module")}` +
      `${course.formats.includes("mentoring") ? ", 1-on-1 mentorship" : ""}` +
      `${course.formats.includes("guarantee") ? " and job placement support" : ""}.`;
    this.field("cta-link").href = enrollUrl(course.id);
  }

  renderFeatures(course) {
    const modulesCount = course.modules?.length || 0;
    const hasMentor = course.formats.includes("mentoring");
    const hasGuarantee = course.formats.includes("guarantee");

    const features = [
      ["Duration & Pace", formatDuration(course.durationMonths), `${plural(modulesCount, "Module")} (${course.hoursPerWeek} hrs/wk)`],
      ["Certification", "Certificate", "Official & LinkedIn Ready"],
      ["Mentorship", hasMentor ? "1-on-1 Mentorship" : "Self-Paced", hasMentor ? "Personal Code Reviews" : "Learn on your schedule"],
      ["Career", hasGuarantee ? "Career Support" : "Community", hasGuarantee ? "Guaranteed Interviews" : "Student chat & events"],
    ];

    this.slot("features").replaceChildren(
      ...features.map(([term, value, note]) =>
        h(
          "div",
          { class: "course-features__card" },
          h("dt", { class: "course-features__term" }, term),
          h("dd", { class: "course-features__value" }, value),
          h("dd", { class: "course-features__note" }, note),
        ),
      ),
    );
  }

  renderModules(modules) {
    this.field("modules-title").textContent = `Modules (${modules.length})`;
    this.slot("modules").replaceChildren(
      ...modules.map((module) =>
        h(
          "details",
          { class: "module-item" },
          h("summary", { class: "module-item__summary" }, h("span", { class: "module-item__title" }, module.title)),
          h("div", { class: "module-item__content" }, h("p", { class: "module-item__text" }, module.text)),
        ),
      ),
    );
  }

  /** Instructor and reviews are secondary – their failure must not break the page. */
  async loadExtras(course, requestId) {
    const reviewsList = this.slot("reviews");
    const reviewsStatus = this.slot("reviews-status");
    reviewsList.replaceChildren();
    reviewsStatus.replaceChildren(createState({ type: "loading", title: "Loading reviews…" }));

    const [instructor, reviews] = await Promise.allSettled([
      courseService.getInstructor(course.instructorId),
      courseService.getReviews(course.id),
    ]);
    if (requestId !== this.requestId) {
      return;
    }

    if (instructor.status === "fulfilled") {
      const { name, role } = instructor.value;
      this.field("instructor").textContent = `Instructor: ${name}, ${role}`;
    }

    if (reviews.status === "rejected") {
      reviewsStatus.replaceChildren(
        createState({
          type: "error",
          title: "Reviews are unavailable",
          text: reviews.reason.message,
          action: { label: "Try again", onClick: () => this.loadExtras(course, this.requestId) },
        }),
      );
      return;
    }

    const items = reviews.value;
    this.field("rating").textContent = `★ ${course.rating} (${plural(items.length, "review")})`;

    if (!items.length) {
      reviewsStatus.replaceChildren(createState({ type: "empty", title: "No reviews yet. Be the first after you enroll!" }));
      return;
    }

    reviewsStatus.replaceChildren();
    reviewsList.replaceChildren(
      ...items.map((review) =>
        h(
          "li",
          { class: "review" },
          h(
            "div",
            { class: "review__header" },
            h("span", { class: "review__author" }, review.author),
            h("span", { class: "review__rating", "aria-label": `${review.rating} out of 5 stars` }, "★".repeat(review.rating)),
          ),
          h("p", { class: "review__text" }, review.text),
          h("time", { class: "review__date", datetime: review.date }, formatDate(review.date)),
        ),
      ),
    );
  }

  updateSchema(course) {
    const schema = qs("#course-schema");
    if (!schema) {
      return;
    }
    schema.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Course",
      name: course.title,
      description: course.description,
      provider: { "@type": "Organization", name: "Success IT School" },
    });
  }
}
