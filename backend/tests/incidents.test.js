const assert = require("node:assert/strict");
const { after, test } = require("node:test");
const { Incident } = require("../src/models/Incident");
const { createIncidentService } = require("../src/services/incidentService");
const { createApp } = require("../src/app");

const servers = [];
const validId = "507f1f77bcf86cd799439011";

class MemoryIncident {
  static records = [];

  constructor(data) {
    this._id = data._id || `${MemoryIncident.records.length + 1}`.padStart(24, "0");
    Object.assign(this, {
      status: "Investigating",
      rca: undefined,
      resolvedAt: null,
      mttrMinutes: null,
      ...data,
      _id: this._id,
    });
  }

  async save() {
    const index = MemoryIncident.records.findIndex(
      (record) => record._id === this._id,
    );
    if (index === -1) MemoryIncident.records.push(this);
    else MemoryIncident.records[index] = this;
    return this;
  }

  static async findById(id) {
    return MemoryIncident.records.find((record) => record._id === id) || null;
  }

  static find(filter) {
    const records = MemoryIncident.records.filter((record) => {
      if (filter.status && record.status !== filter.status) return false;
      if (filter.severity && record.severity !== filter.severity) return false;
      if (
        filter.$or &&
        !filter.$or.some((condition) =>
          Object.entries(condition).some(([field, expression]) =>
            expression.test(record[field] || ""),
          ),
        )
      ) {
        return false;
      }
      return true;
    });
    return {
      sort: () => Promise.resolve(records),
    };
  }

  static async aggregate(pipeline) {
    const group = pipeline[0].$group;
    const resolved = MemoryIncident.records.filter(
      (record) => record.status === "Resolved",
    );
    const active = MemoryIncident.records.filter(
      (record) => record.status !== "Resolved",
    ).length;
    const critical = MemoryIncident.records.filter(
      (record) => record.severity === "SEV-1",
    ).length;
    const average =
      resolved.length === 0
        ? null
        : resolved.reduce((total, record) => total + record.mttrMinutes, 0) /
          resolved.length;
    assert.ok(group.totalActiveIncidents);
    assert.ok(group.averageMTTR);
    assert.ok(group.criticalIncidents);
    return MemoryIncident.records.length
      ? [
          {
            totalActiveIncidents: active,
            averageMTTR: average,
            criticalIncidents: critical,
          },
        ]
      : [];
  }

  static reset() {
    MemoryIncident.records = [];
  }
}

function validIncident(overrides = {}) {
  return {
    title: "Payment API latency",
    service: "Payment Gateway",
    severity: "SEV-1",
    description: "Elevated latency for checkout requests",
    ...overrides,
  };
}

async function request(method, path, body) {
  const server = createApp({
    isDatabaseReady: () => true,
    incidentModel: MemoryIncident,
  }).listen(0);
  servers.push(server);
  await new Promise((resolve) => server.once("listening", resolve));
  const response = await fetch(
    `http://127.0.0.1:${server.address().port}/api/v1/incidents${path}`,
    {
      method,
      headers: body ? { "content-type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
    },
  );
  return { response, body: await response.json() };
}

after(() => {
  for (const server of servers) server.close();
});

test("Incident schema defaults status and validates exact service/severity values", async () => {
  const incident = new Incident(validIncident());
  assert.equal(incident.status, "Investigating");
  assert.equal(await incident.validate(), undefined);

  const badService = new Incident(validIncident({ service: "Queue" }));
  const badSeverity = new Incident(validIncident({ severity: "Critical" }));
  await assert.rejects(badService.validate(), (error) => Boolean(error.errors.service));
  await assert.rejects(badSeverity.validate(), (error) => Boolean(error.errors.severity));
});

test("POST creates incidents and rejects invalid service or severity", async () => {
  MemoryIncident.reset();
  const created = await request("POST", "", validIncident());
  assert.equal(created.response.status, 201);
  assert.equal(created.body.data.status, "Investigating");

  for (const body of [
    validIncident({ service: "Queue" }),
    validIncident({ severity: "Critical" }),
  ]) {
    const rejected = await request("POST", "", body);
    assert.equal(rejected.response.status, 400);
    assert.equal(rejected.body.error.code, "VALIDATION_ERROR");
  }
});

test("status transitions follow the required sequence and reject skipped steps", async () => {
  MemoryIncident.reset();
  const created = await request("POST", "", validIncident());
  const id = created.body.data._id;

  const skipped = await request("PATCH", `/${id}/status`, {
    status: "Monitoring",
  });
  assert.equal(skipped.response.status, 409);

  for (const status of ["Identified", "Monitoring"]) {
    const changed = await request("PATCH", `/${id}/status`, { status });
    assert.equal(changed.response.status, 200);
    assert.equal(changed.body.data.status, status);
  }
});

test("resolution requires RCA and calculates server-side MTTR", async () => {
  MemoryIncident.reset();
  const fixedNow = new Date("2026-01-01T00:02:31.000Z");
  const service = createIncidentService(MemoryIncident, { now: () => fixedNow });
  const incident = await service.create(
    validIncident({
      startedAt: new Date("2026-01-01T00:00:00.000Z"),
    }),
  );
  await service.transition(incident._id, "Identified");
  await service.transition(incident._id, "Monitoring");
  await assert.rejects(
    service.transition(incident._id, "Resolved"),
    { code: "RCA_REQUIRED", status: 400 },
  );

  incident.rca = { summary: "Degraded cache", rootCause: "Invalid pool limits" };
  await incident.save();
  const resolved = await service.transition(incident._id, "Resolved");
  assert.equal(resolved.resolvedAt.toISOString(), fixedNow.toISOString());
  assert.equal(resolved.mttrMinutes, 3);
});

test("resolution endpoint returns HTTP 400 for missing or blank RCA fields", async () => {
  MemoryIncident.reset();
  const invalidRcaCases = [
    undefined,
    { summary: "   ", rootCause: "Connection pool exhausted" },
    { summary: "Database unavailable", rootCause: " \n " },
  ];

  for (const rca of invalidRcaCases) {
    const incidentBody = validIncident();
    if (rca) incidentBody.rca = rca;

    const created = await request("POST", "", incidentBody);
    const id = created.body.data._id;
    await request("PATCH", `/${id}/status`, { status: "Identified" });
    await request("PATCH", `/${id}/status`, { status: "Monitoring" });

    const response = await request("PATCH", `/${id}/status`, {
      status: "Resolved",
    });
    assert.equal(response.response.status, 400);
    assert.equal(response.body.error.code, "RCA_REQUIRED");
    assert.equal(
      response.body.error.message,
      "RCA summary and root cause are required before resolution",
    );
  }
});

test("ordinary updates cannot bypass status or control resolution fields", async () => {
  MemoryIncident.reset();
  const created = await request("POST", "", validIncident());
  const id = created.body.data._id;
  for (const body of [
    { status: "Resolved" },
    { mttrMinutes: 99 },
    { resolvedAt: "2026-01-01T00:00:00Z" },
  ]) {
    const response = await request("PUT", `/${id}`, body);
    assert.equal(response.response.status, 400);
  }
});

test("metrics use aggregation results and default to zero for no incidents", async () => {
  MemoryIncident.reset();
  const empty = await request("GET", "/metrics");
  assert.deepEqual(empty.body.data, {
    totalActiveIncidents: 0,
    averageMTTR: 0,
    criticalIncidents: 0,
  });

  const service = createIncidentService(MemoryIncident);
  const active = await service.create(validIncident());
  const resolved = await service.create(
    validIncident({ severity: "SEV-2", status: "Resolved", mttrMinutes: 12 }),
  );
  assert.ok(active);
  assert.ok(resolved);
  const metrics = await request("GET", "/metrics");
  assert.deepEqual(metrics.body.data, {
    totalActiveIncidents: 1,
    averageMTTR: 12,
    criticalIncidents: 1,
  });
});

test("list combines status, severity and case-insensitive title/description search", async () => {
  MemoryIncident.reset();
  const service = createIncidentService(MemoryIncident);
  await service.create(validIncident());
  await service.create(
    validIncident({
      title: "Database unavailable",
      service: "Database",
      severity: "SEV-2",
    }),
  );

  const match = await request(
    "GET",
    "?status=Investigating&severity=SEV-1&search=PAYMENT",
  );
  assert.equal(match.response.status, 200);
  assert.equal(match.body.data.length, 1);
  const noMatch = await request("GET", "?severity=SEV-4&search=PAYMENT");
  assert.equal(noMatch.body.data.length, 0);
});

test("invalid and missing incident IDs return consistent errors", async () => {
  const invalid = await request("GET", "/not-an-object-id");
  assert.equal(invalid.response.status, 400);
  assert.equal(invalid.body.error.code, "INVALID_ID");

  const missing = await request("GET", `/${validId}`);
  assert.equal(missing.response.status, 404);
  assert.equal(missing.body.error.code, "INCIDENT_NOT_FOUND");
});
