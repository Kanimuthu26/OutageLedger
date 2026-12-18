const { HttpError } = require("../utils/httpError");

const nextStatuses = {
  Investigating: "Identified",
  Identified: "Monitoring",
  Monitoring: "Resolved",
};

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function createIncidentService(IncidentModel, { now = () => new Date() } = {}) {
  return {
    async create(data) {
      const incident = new IncidentModel(data);
      return incident.save();
    },

    async list({ status, severity, search }) {
      const filter = {};
      if (status) filter.status = status;
      if (severity) filter.severity = severity;
      if (search?.trim()) {
        const expression = new RegExp(escapeRegex(search.trim()), "i");
        filter.$or = [{ title: expression }, { description: expression }];
      }
      return IncidentModel.find(filter).sort({ startedAt: -1 });
    },

    async getById(id) {
      const incident = await IncidentModel.findById(id);
      if (!incident) {
        throw new HttpError(404, "INCIDENT_NOT_FOUND", "Incident not found");
      }
      return incident;
    },

    async update(id, updates) {
      const incident = await this.getById(id);
      if (incident.status === "Resolved" && updates.startedAt !== undefined) {
        throw new HttpError(
          409,
          "RESOLVED_INCIDENT_IMMUTABLE",
          "startedAt cannot be changed after an incident is resolved",
        );
      }
      for (const [field, value] of Object.entries(updates)) {
        incident[field] = value;
      }
      return incident.save();
    },

    async transition(id, requestedStatus) {
      const incident = await this.getById(id);
      if (nextStatuses[incident.status] !== requestedStatus) {
        throw new HttpError(
          409,
          "INVALID_STATUS_TRANSITION",
          `Cannot transition incident from ${incident.status} to ${requestedStatus}`,
        );
      }

      if (requestedStatus === "Resolved") {
        const summary = incident.rca?.summary?.trim();
        const rootCause = incident.rca?.rootCause?.trim();
        if (!summary || !rootCause) {
          throw new HttpError(
            422,
            "RCA_REQUIRED",
            "RCA summary and root cause are required before resolution",
          );
        }

        const resolvedAt = now();
        incident.resolvedAt = resolvedAt;
        incident.mttrMinutes = Math.max(
          1,
          Math.round((resolvedAt.getTime() - new Date(incident.startedAt).getTime()) / 60000),
        );
      }

      incident.status = requestedStatus;
      return incident.save();
    },

    async metrics() {
      const [result] = await IncidentModel.aggregate([
        {
          $group: {
            _id: null,
            totalActiveIncidents: {
              $sum: { $cond: [{ $ne: ["$status", "Resolved"] }, 1, 0] },
            },
            averageMTTR: {
              $avg: {
                $cond: [
                  { $eq: ["$status", "Resolved"] },
                  "$mttrMinutes",
                  null,
                ],
              },
            },
            criticalIncidents: {
              $sum: { $cond: [{ $eq: ["$severity", "SEV-1"] }, 1, 0] },
            },
          },
        },
        { $project: { _id: 0, totalActiveIncidents: 1, averageMTTR: 1, criticalIncidents: 1 } },
      ]);

      return {
        totalActiveIncidents: result?.totalActiveIncidents || 0,
        averageMTTR: result?.averageMTTR || 0,
        criticalIncidents: result?.criticalIncidents || 0,
      };
    },
  };
}

module.exports = { createIncidentService };
