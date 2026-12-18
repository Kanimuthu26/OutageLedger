const dns = require("node:dns");
const mongoose = require("mongoose");

function getSafeConnectionErrorMessage(error, uri) {
  let message =
    typeof error?.message === "string"
      ? error.message
      : "Unknown database connection error";
  const secrets = new Set([uri]);

  if (uri) {
    try {
      const credentials = new URL(uri);
      for (const value of [credentials.username, credentials.password]) {
        if (value) {
          secrets.add(value);
          try {
            secrets.add(decodeURIComponent(value));
          } catch {
            // Keep the original value when a malformed escape sequence is present.
          }
        }
      }
    } catch {
      // The URI may itself be malformed; the connection string pattern is redacted below.
    }
  }

  for (const secret of secrets) {
    if (secret) {
      message = message.split(secret).join("[REDACTED]");
    }
  }

  return message
    .replace(/mongodb(?:\+srv)?:\/\/[^\s"'`<>]+/gi, "[REDACTED_MONGODB_URI]")
    .slice(0, 500);
}

async function connectDatabase(uri, dnsServers = []) {
  if (!uri) {
    throw new Error("MONGODB_URI is not configured");
  }

  if (dnsServers.length > 0) {
    dns.setServers(dnsServers);
  }

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  return mongoose.connection;
}

module.exports = { connectDatabase, getSafeConnectionErrorMessage };
