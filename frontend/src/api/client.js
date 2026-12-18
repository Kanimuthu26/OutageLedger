const apiBase = "/api/v1";

async function request(path, options = {}, allowedStatuses = []) {
  let response;
  try {
    response = await fetch(`${apiBase}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { "content-type": "application/json" } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error("Unable to reach the API. Check that the backend is running.");
  }

  const body = await response.json().catch(() => null);
  if (!response.ok && !allowedStatuses.includes(response.status)) {
    throw new Error(
      body?.error?.message ||
        body?.message ||
        `Request failed with status ${response.status}`,
    );
  }
  return { body, status: response.status };
}

function dataRequest(path, options) {
  return request(path, options).then(({ body }) =>
    body && Object.prototype.hasOwnProperty.call(body, "data")
      ? body.data
      : body,
  );
}

function jsonBody(value) {
  return JSON.stringify(value);
}

function incidentPath(id) {
  return `/incidents/${encodeURIComponent(id)}`;
}

export async function getHealth() {
  const { body, status } = await request("/health", {}, [503]);
  return { ...body, httpStatus: status };
}

export function getIncidents(filters = {}) {
  const params = new URLSearchParams();
  for (const key of ["status", "severity", "search"]) {
    const value = filters[key]?.trim();
    if (value) params.set(key, value);
  }
  const query = params.toString();
  return dataRequest(`/incidents${query ? `?${query}` : ""}`);
}

export function getIncident(id) {
  return dataRequest(incidentPath(id));
}

export function createIncident(incident) {
  return dataRequest("/incidents", {
    method: "POST",
    body: jsonBody(incident),
  });
}

export function updateIncident(id, updates) {
  return dataRequest(incidentPath(id), {
    method: "PUT",
    body: jsonBody(updates),
  });
}

export function transitionIncident(id, status) {
  return dataRequest(`${incidentPath(id)}/status`, {
    method: "PATCH",
    body: jsonBody({ status }),
  });
}

export function getMetrics() {
  return dataRequest("/incidents/metrics");
}
