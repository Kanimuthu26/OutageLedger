export async function getHealth() {
  const response = await fetch("/api/v1/health");
  const body = await response.json();

  if (!response.ok && response.status !== 503) {
    throw new Error(body.error?.message || "Unable to retrieve API health");
  }

  return { ...body, httpStatus: response.status };
}
