const dotenv = require("dotenv");
const { isIP } = require("node:net");
const path = require("node:path");

const envFilePath = path.resolve(__dirname, "../../.env");
dotenv.config({ path: envFilePath });

function loadConfig(environment = process.env) {
  const port = Number(environment.PORT || 5000);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535");
  }

  const mongoUri = environment.MONGODB_URI?.trim();
  if (environment.NODE_ENV === "production" && !mongoUri) {
    throw new Error("MONGODB_URI is required in production");
  }

  const dnsServers = environment.DNS_SERVERS
    ? environment.DNS_SERVERS.split(",").map((server) => server.trim())
    : [];
  if (dnsServers.some((server) => !server || isIP(server) === 0)) {
    throw new Error("DNS_SERVERS must be a comma-separated list of IP addresses");
  }

  return {
    port,
    mongoUri,
    dnsServers,
    frontendOrigin:
      environment.FRONTEND_ORIGIN || "http://127.0.0.1:5173",
    nodeEnv: environment.NODE_ENV || "development",
  };
}

module.exports = { envFilePath, loadConfig };
