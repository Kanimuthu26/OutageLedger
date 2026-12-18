const assert = require("node:assert/strict");
const dns = require("node:dns");
const path = require("node:path");
const { test } = require("node:test");
const mongoose = require("mongoose");
const { envFilePath, loadConfig } = require("../src/config/env");
const {
  connectDatabase,
  getSafeConnectionErrorMessage,
} = require("../src/config/db");

test("environment file path is anchored to the backend directory", () => {
  assert.equal(envFilePath, path.resolve(__dirname, "../.env"));
});

test("configuration passes the configured MongoDB URI through unchanged", () => {
  const uri = "mongodb+srv://example.invalid/outageledger";
  const config = loadConfig({ MONGODB_URI: ` ${uri} ` });

  assert.equal(config.mongoUri, uri);
});

test("DNS_SERVERS accepts comma-separated IP addresses and is optional", () => {
  assert.deepEqual(
    loadConfig({ DNS_SERVERS: "203.0.113.53, 2001:db8::53" }).dnsServers,
    ["203.0.113.53", "2001:db8::53"],
  );
  assert.deepEqual(loadConfig({}).dnsServers, []);
  assert.throws(
    () => loadConfig({ DNS_SERVERS: "203.0.113.53,not-an-ip" }),
    /DNS_SERVERS must be a comma-separated list of IP addresses/,
  );
});

test("configured DNS servers are applied before Mongoose connects", async () => {
  const originalSetServers = dns.setServers;
  const originalConnect = mongoose.connect;
  const calls = [];

  dns.setServers = (servers) => calls.push(["dns", servers]);
  mongoose.connect = async () => calls.push(["mongoose"]);

  try {
    await connectDatabase("mongodb://example.invalid/outageledger", [
      "203.0.113.53",
    ]);
    assert.deepEqual(calls, [
      ["dns", ["203.0.113.53"]],
      ["mongoose"],
    ]);
  } finally {
    dns.setServers = originalSetServers;
    mongoose.connect = originalConnect;
  }
});

test("default DNS settings are preserved when DNS_SERVERS is absent", async () => {
  const originalSetServers = dns.setServers;
  const originalConnect = mongoose.connect;
  const calls = [];

  dns.setServers = () => calls.push("dns");
  mongoose.connect = async () => calls.push("mongoose");

  try {
    await connectDatabase("mongodb://example.invalid/outageledger");
    assert.deepEqual(calls, ["mongoose"]);
  } finally {
    dns.setServers = originalSetServers;
    mongoose.connect = originalConnect;
  }
});

test("connection diagnostic explains the error without exposing URI credentials", () => {
  const uri =
    "mongodb+srv://ledger-user:p%40ssword@cluster.example/outageledger";
  const message = getSafeConnectionErrorMessage(
    new Error(`Authentication failed for ${uri}; password=p@ssword`),
    uri,
  );

  assert.match(message, /Authentication failed/);
  assert.doesNotMatch(message, /mongodb\+srv:/i);
  assert.doesNotMatch(message, /ledger-user|p%40ssword|p@ssword/);
});
