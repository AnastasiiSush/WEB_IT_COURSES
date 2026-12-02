import dayjs from "dayjs";
import { courseUrl } from "../components/CourseCard.js";
import { FormValidator } from "../components/FormValidator.js";
import { createState } from "../components/StateMessage.js";
import { toast } from "../components/Toast.js";
import { formatDuration, formatPrice, plural } from "../core/format.js";
import { HashRouter } from "../core/router.js";
import { h, qs, qsa, storage } from "../core/utils.js";
import { courseService } from "../services/CourseService.js";

const DRAFT_KEY = "sits:enrollment-draft";
const HISTORY_KEY = "sits:enrollments";
const STUDENT_DISCOUNT = 0.05;

/** Price calculation for the order summary and the POST payload. */
export function calculateOrder(course, plan) {
  const installments = Math.max(1, Math.ceil(course.price / course.monthly));
  if (plan === "installment") {
    return {
      plan,
      installments,
      rows: [
        ["Course Price:", formatPrice(course.price)],
        ["Payment Plan:", `${installments} × ${formatPrice(course.monthly)}`],
      ],
      total: course.monthly,
    };
  }
  const discount = Math.round(course.price * STUDENT_DISCOUNT);
  return {
    plan: "full",
    installments,
    discount,
    rows: [
      ["Course Price:", formatPrice(course.price)],
      [`Student Discount (${STUDENT_DISCOUNT * 100}%):`, `-${formatPrice(discount)}`, "discount"],
    ],
    total: course.price - discount,
  };
}

/** Enrollment / checkout form: #/enroll/:id?plan=full|installment */
export class EnrollmentPage {
  constructor(root) {
    this.root = root;
    this.form = qs(".checkout-form", root);
    this.status = qs("#checkout-status", root);
    this.courseSelect = qs("#course-select", root);
    this.submitButtons = qsa('button[type="submit"]', this.form);
    this.mainSubmit = qs("#submit-enrollment", root);
    this.successBox = qs("#checkout-success", root);
    this.summary = qs(".order-summary", root);
    this.comment = qs("#comment", root);
    this.commentCounter = qs("#comment-counter", root);

    this.courses = [];
    this.course = null;
    this.sending = false;

    this.validator = new FormValidator(this.form);
    this.setDateLimits();
    this.restoreDraft();
    this.bindEvents();

    this.router = new HashRouter({ notFound: () => this.selectCourse(null) });
    this.router.on("/enroll", ({ query }) => this.selectCourse(null, query.plan));
    this.router.on("/enroll/:id", ({ params, query }) => this.selectCourse(params.id, query.plan));

    this.loadCourses();
  }

  // ---------- data ----------

  async loadCourses() {
    this.setFormDisabled(true);
    this.status.replaceChildren(createState({ type: "loading", title: "Loading courses…" }));

    try {
      const { items } = await courseService.list({ _sort: "title", _order: "asc" });
      this.courses = items;
      this.courseSelect.replaceChildren(
        h("option", { value: "" }, "Select a course"),
        ...items.map((course) => h("option", { value: String(course.id) }, course.title)),
      );
      this.status.replaceChildren();
      this.setFormDisabled(false);
      if (!this.routerStarted) {
        this.routerStarted = true;
        this.router.start();
      }
    } catch (error) {
      this.status.replaceChildren(
        createState({
          type: "error",
          title: "Could not load courses",
          text: error.message,
          action: { label: "Try again", onClick: () => this.loadCourses() },
        }),
      );
    }
  }

  selectCourse(id, plan) {
    const course = this.courses.find((item) => String(item.id) === String(id)) || null;
    if (id && !course) {
      toast.error(`Course with id "${id}" was not found.`);
    }

    this.course = course;
    this.courseSelect.value = course ? String(course.id) : "";
    if (plan === "full" || plan === "installment") {
      const radio = qs(`input[name="payment_option"][value="${plan}"]`, this.form);
      radio.checked = true;
    }
    this.renderSummary();
  }

  plan() {
    return qs('input[name="payment_option"]:checked', this.form)?.value || "full";
  }

  // ---------- events ----------

  bindEvents() {
    this.courseSelect.addEventListener("change", () => {
      const id = this.courseSelect.value;
      this.router.navigate(id ? `/enroll/${id}` : "/enroll", {}, { replace: true });
    });

    qsa('input[name="payment_option"]', this.form).forEach((radio) => {
      radio.addEventListener("change", () => this.renderSummary());
    });

    this.form.addEventListener("input", () => {
      this.saveDraft();
      this.updateCounter();
    });
    this.form.addEventListener("change", () => this.saveDraft());
    this.form.addEventListener("submit", (event) => this.submit(event));

    qs("#enroll-again", this.root)?.addEventListener("click", () => this.showForm());
  }

  // ---------- localStorage draft ----------

  saveDraft() {
    const data = Object.fromEntries(new FormData(this.form));
    data.agree = qs("#agree", this.form).checked;
    storage.set(DRAFT_KEY, data);
  }

  restoreDraft() {
    const draft = storage.get(DRAFT_KEY);
    if (!draft) {
      return;
    }
    Object.entries(draft).forEach(([name, value]) => {
      const fields = qsa(`[name="${name}"]`, this.form);
      fields.forEach((field) => {
        if (field.type === "radio") {
          field.checked = field.value === value;
        } else if (field.type === "checkbox") {
          field.checked = Boolean(value);
        } else if (field.tagName !== "SELECT") {
          field.value = value;
        }
      });
    });
    this.updateCounter();
  }

  updateCounter() {
    if (this.comment && this.commentCounter) {
      this.commentCounter.textContent = `${this.comment.value.length} / ${this.comment.maxLength}`;
    }
  }

  setDateLimits() {
    const start = qs("#start-date", this.form);
    start.min = dayjs().format("YYYY-MM-DD");
    start.max = dayjs().add(1, "year").format("YYYY-MM-DD");
  }

  // ---------- rendering ----------

  renderSummary() {
    const nameNode = qs('[data-field="summary-course"]', this.summary);
    const detailsNode = qs('[data-field="summary-details"]', this.summary);
    const calc = qs('[data-field="summary-calc"]', this.summary);
    const fullLabel = qs('[data-field="option-full"]', this.form);
    const installmentLabel = qs('[data-field="option-installment"]', this.form);
    const installmentDesc = qs('[data-field="option-installment-desc"]', this.form);

    if (!this.course) {
      nameNode.textContent = "No course selected";
      detailsNode.textContent = "Choose a course to see the price.";
      calc.replaceChildren();
      fullLabel.textContent = "Pay Full Amount";
      installmentLabel.textContent = "Monthly Installments";
      installmentDesc.textContent = "Pay monthly. Cancel anytime.";
      this.mainSubmit.textContent = "Complete Enrollment";
      document.title = "Checkout | Success IT School";
      return;
    }

    const course = this.course;
    const order = calculateOrder(course, this.plan());

    document.title = `Checkout — ${course.title} | Success IT School`;
    nameNode.replaceChildren(h("a", { class: "order-summary__link", href: courseUrl(course.id) }, course.title));
    detailsNode.textContent = `${formatDuration(course.durationMonths)} • ${plural(course.modules?.length || 0, "Module")} • Certificate included`;

    fullLabel.textContent = `Pay Full Amount (${formatPrice(course.price)})`;
    installmentLabel.textContent = `Monthly Installments (${formatPrice(course.monthly)} / mo)`;
    installmentDesc.textContent = `Pay in ${order.installments} monthly payments. Cancel anytime.`;

    calc.replaceChildren(
      ...order.rows.map(([term, value, modifier]) =>
        h(
          "div",
          { class: `order-summary__row${modifier ? ` order-summary__row--${modifier}` : ""}` },
          h("dt", {}, term),
          h("dd", { class: "order-summary__value" }, value),
        ),
      ),
      h(
        "div",
        { class: "order-summary__row order-summary__row--total" },
        h("dt", {}, "Total Due Today:"),
        h("dd", { class: "order-summary__value" }, h("strong", {}, formatPrice(order.total))),
      ),
    );

    this.mainSubmit.textContent = `Complete Enrollment — ${formatPrice(order.total)}`;
  }

  setFormDisabled(disabled) {
    this.submitButtons.forEach((button) => {
      button.disabled = disabled;
    });
    this.form.setAttribute("aria-busy", String(disabled));
  }

  // ---------- submit ----------

  async submit(event) {
    event.preventDefault();
    if (this.sending) {
      return;
    }

    if (!this.validator.validate()) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    const data = new FormData(this.form);
    const order = calculateOrder(this.course, this.plan());
    const payload = {
      courseId: this.course.id,
      firstName: data.get("first_name").trim(),
      lastName: data.get("last_name").trim(),
      email: data.get("email").trim(),
      phone: data.get("phone").trim(),
      age: Number(data.get("age")),
      startDate: data.get("start_date"),
      comment: (data.get("comment") || "").trim(),
      paymentOption: order.plan,
      paymentMethod: event.submitter?.value || "card",
      total: order.total,
      date: dayjs().format("YYYY-MM-DD"),
    };

    this.sending = true;
    this.setFormDisabled(true);
    const originalLabel = this.mainSubmit.textContent;
    this.mainSubmit.textContent = "Sending…";
    this.status.replaceChildren();

    try {
      const saved = await courseService.enroll(payload);
      storage.set(HISTORY_KEY, [...storage.get(HISTORY_KEY, []), saved]);
      storage.remove(DRAFT_KEY);
      this.showSuccess(saved);
    } catch (error) {
      this.status.replaceChildren(
        createState({
          type: "error",
          title: "Enrollment was not sent",
          text: `${error.message} Your answers are saved in this browser – just try again.`,
        }),
      );
      this.status.scrollIntoView({ behavior: "smooth", block: "center" });
    } finally {
      this.sending = false;
      this.setFormDisabled(false);
      this.mainSubmit.textContent = originalLabel;
    }
  }

  showSuccess(enrollment) {
    qs('[data-field="success-text"]', this.successBox).textContent =
      `Thank you, ${enrollment.firstName}! You are enrolled in “${this.course.title}”. ` +
      `Enrollment #${enrollment.id}. A confirmation will be sent to ${enrollment.email}.`;
    qs('[data-field="success-link"]', this.successBox).href = courseUrl(this.course.id);

    this.form.hidden = true;
    this.successBox.hidden = false;
    qs("h2", this.successBox).focus();
    toast.success("Enrollment completed!");
  }

  showForm() {
    this.form.reset();
    this.validator.reset();
    this.updateCounter();
    this.selectCourse(this.course?.id);
    this.successBox.hidden = true;
    this.form.hidden = false;
    qs("#first-name", this.form).focus();
  }
}
