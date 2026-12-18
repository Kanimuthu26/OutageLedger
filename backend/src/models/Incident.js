const mongoose = require("mongoose");

const services = [
  "Auth API",
  "Payment Gateway",
  "Kubernetes Cluster",
  "Database",
  "Frontend CDN",
  "Other",
];

const severities = ["SEV-1", "SEV-2", "SEV-3", "SEV-4"];
const statuses = ["Investigating", "Identified", "Monitoring", "Resolved"];

const actionItemSchema = new mongoose.Schema(
  {
    task: { type: String, required: true, trim: true, maxlength: 500 },
    owner: { type: String, required: true, trim: true, maxlength: 120 },
    isCompleted: { type: Boolean, default: false },
  },
  { _id: false },
);

const rcaSchema = new mongoose.Schema(
  {
    summary: { type: String, trim: true, maxlength: 5000 },
    rootCause: { type: String, trim: true, maxlength: 5000 },
    actionItems: { type: [actionItemSchema], default: undefined },
  },
  { _id: false },
);

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    service: { type: String, required: true, enum: services },
    severity: { type: String, required: true, enum: severities },
    status: { type: String, enum: statuses, default: "Investigating" },
    description: { type: String, required: true, trim: true, maxlength: 10000 },
    startedAt: { type: Date, required: true, default: Date.now },
    resolvedAt: { type: Date, default: null },
    mttrMinutes: { type: Number, default: null, min: 1 },
    rca: { type: rcaSchema, default: undefined },
  },
  { timestamps: true },
);

incidentSchema.index({ status: 1, severity: 1, startedAt: -1 });

const Incident =
  mongoose.models.Incident || mongoose.model("Incident", incidentSchema);

module.exports = { Incident, services, severities, statuses };
