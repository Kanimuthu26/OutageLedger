import { useState } from "react";

const services = [
  "Auth API",
  "Payment Gateway",
  "Kubernetes Cluster",
  "Database",
  "Frontend CDN",
  "Other",
];
const severities = ["SEV-1", "SEV-2", "SEV-3", "SEV-4"];

function localDateTime(value) {
  const date = value ? new Date(value) : new Date();
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export default function IncidentForm({ incident, saving, onCancel, onSubmit }) {
  const isResolved = incident?.status === "Resolved";
  const [form, setForm] = useState({
    title: incident?.title || "",
    service: incident?.service || services[0],
    severity: incident?.severity || "SEV-3",
    description: incident?.description || "",
    startedAt: localDateTime(incident?.startedAt),
  });
  const [formError, setFormError] = useState("");

  function change(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    if (!form.title.trim() || !form.description.trim()) {
      setFormError("Title and description are required.");
      return;
    }
    if (!isResolved && Number.isNaN(new Date(form.startedAt).getTime())) {
      setFormError("Enter a valid incident start time.");
      return;
    }
    setFormError("");
    const updates = {
      title: form.title.trim(),
      description: form.description.trim(),
      service: form.service,
      severity: form.severity,
    };
    if (!isResolved) {
      updates.startedAt = new Date(form.startedAt).toISOString();
    }
    await onSubmit(updates);
  }

  return (
    <form className="incident-form" onSubmit={submit}>
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <label>
        Incident title
        <input name="title" value={form.title} onChange={change} maxLength="200" required placeholder="e.g. Elevated checkout latency" />
      </label>
      <div className="form-row">
        <label>
          Service
          <select name="service" value={form.service} onChange={change} required>
            {services.map((service) => <option key={service}>{service}</option>)}
          </select>
        </label>
        <label>
          Severity
          <select name="severity" value={form.severity} onChange={change} required>
            {severities.map((severity) => <option key={severity}>{severity}</option>)}
          </select>
        </label>
      </div>
      <label>
        Description
        <textarea name="description" value={form.description} onChange={change} maxLength="10000" rows="4" required placeholder="Describe the impact and current symptoms." />
      </label>
      <label>
        Started at
        <input
          name="startedAt"
          type="datetime-local"
          value={form.startedAt}
          onChange={change}
          required={!isResolved}
          readOnly={isResolved}
          disabled={isResolved}
          aria-describedby={isResolved ? "resolved-start-note" : undefined}
        />
      </label>
      {isResolved && (
        <p className="form-note" id="resolved-start-note">
          The start time is read-only for resolved incidents.
        </p>
      )}
      <div className="form-actions">
        <button type="button" className="button button-secondary" onClick={onCancel} disabled={saving}>Cancel</button>
        <button type="submit" className="button button-primary" disabled={saving}>
          {saving ? "Saving…" : incident ? "Save changes" : "Create incident"}
        </button>
      </div>
    </form>
  );
}
