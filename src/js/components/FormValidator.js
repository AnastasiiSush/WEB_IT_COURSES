import { formatDate } from "../core/format.js";
import { h, qsa } from "../core/utils.js";

/**
 * Validates a form using the native Constraint Validation API
 * (required, pattern, min/max, minlength/maxlength, type=email)
 * but shows custom, accessible error messages instead of browser bubbles.
 */
export class FormValidator {
  constructor(form) {
    this.form = form;
    this.form.noValidate = true;
    this.touched = new Set();

    this.fields().forEach((field) => {
      this.ensureErrorElement(field);
      field.addEventListener("blur", () => {
        this.touched.add(field.name);
        this.validateField(field);
      });
      const live = () => {
        if (this.touched.has(field.name)) {
          this.validateField(field);
        }
      };
      field.addEventListener("input", live);
      field.addEventListener("change", live);
    });
  }

  fields() {
    return qsa("input, select, textarea", this.form).filter(
      (field) => field.willValidate && !["submit", "button", "reset", "hidden"].includes(field.type),
    );
  }

  labelOf(field) {
    if (field.dataset.label) {
      return field.dataset.label;
    }
    const label = field.id ? this.form.querySelector(`label[for="${field.id}"]`) : null;
    return label ? label.textContent.trim() : "This field";
  }

  ensureErrorElement(field) {
    const id = `${field.id || field.name}-error`;
    let error = document.getElementById(id);
    if (!error) {
      error = h("p", { id, class: "form-error", hidden: true });
      const group = field.closest(".form-group") || field.parentElement;
      group.append(error);
    }
    const describedBy = new Set((field.getAttribute("aria-describedby") || "").split(" ").filter(Boolean));
    describedBy.add(id);
    field.setAttribute("aria-describedby", [...describedBy].join(" "));
    return error;
  }

  /** Length rules are checked manually: native tooShort only fires after user edits. */
  lengthMessage(field, label) {
    const length = field.value.trim().length;
    if (length === 0) {
      return "";
    }
    if (field.minLength > 0 && length < field.minLength) {
      return `${label} must be at least ${field.minLength} characters.`;
    }
    if (field.maxLength > 0 && field.value.length > field.maxLength) {
      return `${label} must be at most ${field.maxLength} characters.`;
    }
    return "";
  }

  messageFor(field) {
    const label = this.labelOf(field);
    const { validity } = field;

    if (validity.valueMissing) {
      if (field.type === "checkbox") {
        return field.dataset.requiredMessage || "Please check this box to continue.";
      }
      if (field.tagName === "SELECT") {
        return `Please select ${label.toLowerCase()}.`;
      }
      return `${label} is required.`;
    }
    if (validity.badInput) {
      return `Please enter a valid ${label.toLowerCase()}.`;
    }
    if (validity.typeMismatch && field.type === "email") {
      return "Enter a valid email address, e.g. name@example.com.";
    }
    if (validity.patternMismatch) {
      return field.dataset.patternMessage || `${label} has an invalid format.`;
    }
    if (validity.rangeUnderflow) {
      return field.type === "date"
        ? `${label} can't be earlier than ${formatDate(field.min)}.`
        : `${label} must be at least ${field.min}.`;
    }
    if (validity.rangeOverflow) {
      return field.type === "date"
        ? `${label} can't be later than ${formatDate(field.max)}.`
        : `${label} must be at most ${field.max}.`;
    }
    if (validity.stepMismatch) {
      return `${label} must be a whole number.`;
    }
    return this.lengthMessage(field, label);
  }

  validateField(field) {
    const message = this.messageFor(field);
    field.setCustomValidity(message);
    const error = this.ensureErrorElement(field);

    error.textContent = message;
    error.hidden = !message;
    field.setAttribute("aria-invalid", String(Boolean(message)));
    field.closest(".form-group")?.classList.toggle("form-group--invalid", Boolean(message));
    return !message;
  }

  /** Validates all fields, focuses the first invalid one. */
  validate() {
    const fields = this.fields();
    fields.forEach((field) => this.touched.add(field.name));
    const invalid = fields.filter((field) => !this.validateField(field));
    if (invalid.length) {
      invalid[0].focus();
    }
    return invalid.length === 0;
  }

  reset() {
    this.touched.clear();
    this.fields().forEach((field) => {
      field.setCustomValidity("");
      field.removeAttribute("aria-invalid");
      field.closest(".form-group")?.classList.remove("form-group--invalid");
      const error = document.getElementById(`${field.id || field.name}-error`);
      if (error) {
        error.hidden = true;
        error.textContent = "";
      }
    });
  }
}
