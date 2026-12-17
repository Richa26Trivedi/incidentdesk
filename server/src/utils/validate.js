const HttpError = require('./HttpError');

/**
 * Checks a request body against simple rules and returns only the listed fields.
 * Requiring strings also blocks operator injection such as { "$ne": null }.
 */
function validate(body, rules) {
  const errors = {};
  const clean = {};

  for (const [field, rule] of Object.entries(rules)) {
    const raw = body?.[field];

    if (raw === undefined || raw === null || raw === '') {
      if (rule.required) errors[field] = 'This field is required';
      continue;
    }
    if (typeof raw !== 'string') {
      errors[field] = 'Must be text';
      continue;
    }

    const value = rule.trim === false ? raw : raw.trim();
    if (rule.required && !value) errors[field] = 'This field is required';
    else if (rule.min && value.length < rule.min) errors[field] = `Must be at least ${rule.min} characters`;
    else if (rule.max && value.length > rule.max) errors[field] = `Must be at most ${rule.max} characters`;
    else if (rule.oneOf && !rule.oneOf.includes(value)) errors[field] = `Must be one of: ${rule.oneOf.join(', ')}`;
    else if (rule.pattern && !rule.pattern.test(value)) errors[field] = 'Invalid format';
    else clean[field] = value;
  }

  if (Object.keys(errors).length) {
    throw new HttpError(400, 'Validation failed', errors);
  }
  return clean;
}

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = { validate, escapeRegex };
