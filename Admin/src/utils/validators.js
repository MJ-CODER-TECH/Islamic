export const isEmail = (value = "") => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

export const required = (value) =>
  value === null || value === undefined || String(value).trim() === "" ? "This field is required." : "";

export const minLength = (value = "", n = 6) =>
  String(value).length < n ? `Must be at least ${n} characters.` : "";

export const isUrl = (value = "") => {
  if (!value) return true;
  try {
    // eslint-disable-next-line no-new
    new URL(value);
    return true;
  } catch {
    return false;
  }
};

/**
 * Lightweight schema validator.
 * schema = { field: [fn(value, values) => errorMessage | ""] }
 */
export function validate(values, schema) {
  const errors = {};
  Object.entries(schema).forEach(([field, rules]) => {
    for (const rule of rules) {
      const message = rule(values[field], values);
      if (message) {
        errors[field] = message;
        break;
      }
    }
  });
  return errors;
}
