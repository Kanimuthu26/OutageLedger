const assert = require("node:assert/strict");
const { after, test } = require("node:test");
const { createApp } = require("../src/app");

const servers = [];

async function requestHealth(isDatabaseReady) {
  const server = createApp({ isDatabaseReady }).listen(0);
  servers.push(server);
  await new Promise((resolve) => server.once("listening", resolve));

  const response = await fetch(
    `http://127.0.0.1:${server.address().port}/api/v1/health`,
  );

  return { response, body: await response.json() };
}

after(() => {
  for (const server of servers) {
    server.close();
  }
});

test("health reports application and database readiness", async () => {
  const { response, body } = await requestHealth(() => true);

  assert.equal(response.status, 200);
  assert.deepEqual(body, { application: "ok", database: "connected" });
});

test("health returns 503 when the database is unavailable", async () => {
  const { response, body } = await requestHealth(() => false);

  assert.equal(response.status, 503);
  assert.deepEqual(body, { application: "ok", database: "unavailable" });
});
