const { services, severities, statuses } = require("../models/Incident");
const { HttpError } = require("../utils/httpError");

const editableFields = new Set([
  "title",
  "service",
  "severity",
  "description",
  "startedAt",
  "rca",
]);
const createFields = new Set([...editableFields]);
const protectedFields = new Set(["status", "resolvedAt", "mttrMinutes"]);
const rcaFields = new Set(["summary", "rootCause", "actionItems"]);
const actionFields = new Set(["task", "owner", "isCompleted"]);

function invalid(message) {
  throw new HttpError(400, "VALIDATION_ERROR", message);
}

function requireObject(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    invalid(`${label} must be an object`);
  }
}

function validateAllowedFields(body, allowedFields, allowedProtectedFields = new Set()) {
  const keys = Object.keys(body);
  const protectedField = keys.find(
    (key) => protectedFields.has(key) && !allowedProtectedFields.has(key),
  );
  if (protectedField) {
    invalid(`${protectedField} cannot be set in this request`);
  }

  const unknownField = keys.find((key) => !allowedFields.has(key));
  if (unknownField) {
    invalid(`${unknownField} is not an allowed field`);
  }
}

function validateText(value, field, { required = false, max = 10000 } = {}) {
  if (value === undefined && !required) return;
  if (typeof value !== "string" || (required && !value.trim())) {
    invalid(`${field} must be a non-empty string`);
  }
  if (value.length > max) {
    invalid(`${field} must be at most ${max} characters`);
  }
}

function validateDate(value, field) {
  if (value === undefined) return;
  if (
    (typeof value !== "string" && !(value instanceof Date)) ||
    Number.isNaN(new Date(value).getTime())
  ) {
    invalid(`${field} must be a valid date`);
  }
}

function validateRca(value) {
  if (value === undefined) return;
  requireObject(value, "rca");
  validateAllowedFields(value, rcaFields);
  validateText(value.summary, "rca.summary", { max: 5000 });
  validateText(value.rootCause, "rca.rootCause", { max: 5000 });

  if (value.actionItems !== undefined) {
    if (!Array.isArray(value.actionItems)) {
      invalid("rca.actionItems must be an array");
    }

    value.actionItems.forEach((action, index) => {
      requireObject(action, `rca.actionItems[${index}]`);
      validateAllowedFields(action, actionFields);
      validateText(action.task, `rca.actionItems[${index}].task`, {
        required: true,
        max: 500,
      });
      validateText(action.owner, `rca.actionItems[${index}].owner`, {
        required: true,
        max: 120,
      });
      if (
        action.isCompleted !== undefined &&
        typeof action.isCompleted !== "boolean"
      ) {
        invalid(`rca.actionItems[${index}].isCompleted must be a boolean`);
      }
    });
  }
}

function validateIncidentBody(body, { creating = false } = {}) {
  requireObject(body, "Request body");
  validateAllowedFields(body, creating ? createFields : editableFields);

  for (const field of ["title", "description"]) {
    validateText(body[field], field, { required: creating });
  }

  if (
    body.service !== undefined &&
    !services.includes(body.service)
  ) {
    invalid("service must be one of the supported service categories");
  }
  if (
    body.severity !== undefined &&
    !severities.includes(body.severity)
  ) {
    invalid("severity must be one of SEV-1, SEV-2, SEV-3, or SEV-4");
  }
  if (creating && body.service === undefined) {
    invalid("service is required");
  }
  if (creating && body.severity === undefined) {
    invalid("severity is required");
  }
  validateDate(body.startedAt, "startedAt");
  validateRca(body.rca);

  if (!creating && Object.keys(body).length === 0) {
    invalid("At least one editable field is required");
  }
}

function validateStatusBody(body) {
  requireObject(body, "Request body");
  validateAllowedFields(body, new Set(["status"]), new Set(["status"]));
  if (!statuses.includes(body.status)) {
    invalid("status must be one of Investigating, Identified, Monitoring, or Resolved");
  }
}

function validateIncidentId(id) {
  if (!/^[a-f\d]{24}$/i.test(id)) {
    throw new HttpError(400, "INVALID_ID", "Incident id must be a valid MongoDB ObjectId");
  }
}

function validateListQuery(query) {
  const allowed = new Set(["status", "severity", "search"]);
  const unknown = Object.keys(query).find((key) => !allowed.has(key));
  if (unknown) invalid(`${unknown} is not a supported filter`);
  if (query.status && !statuses.includes(query.status)) {
    invalid("status filter is invalid");
  }
  if (query.severity && !severities.includes(query.severity)) {
    invalid("severity filter is invalid");
  }
  if (
    query.search !== undefined &&
    (typeof query.search !== "string" || query.search.length > 200)
  ) {
    invalid("search must be a string of at most 200 characters");
  }
}

module.exports = {
  validateIncidentBody,
  validateIncidentId,
  validateListQuery,
  validateStatusBody,
};
