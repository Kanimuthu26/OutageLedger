const mongoose = require("mongoose");
const { createApp } = require("./app");
const { loadConfig } = require("./config/env");
const {
  connectDatabase,
  getSafeConnectionErrorMessage,
} = require("./config/db");

async function startServer() {
  const config = loadConfig();
  const app = createApp({ frontendOrigin: config.frontendOrigin });

  console.log(
    config.dnsServers.length > 0
      ? "Configured DNS servers enabled"
      : "Using system DNS servers",
  );

  try {
    await connectDatabase(config.mongoUri, config.dnsServers);
    console.log("MongoDB connection established");
  } catch (error) {
    const errorType = error.name || "ConnectionError";
    const diagnostic = getSafeConnectionErrorMessage(error, config.mongoUri);
    console.error(
      `MongoDB unavailable (${errorType}): ${diagnostic}; health endpoint will report unavailable`,
    );
  }

  const server = app.listen(config.port, () => {
    console.log(`OutageLedger API listening on port ${config.port}`);
  });

  function shutdown() {
    server.close(() => {
      mongoose.disconnect().finally(() => process.exit(0));
    });
  }

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

startServer().catch((error) => {
  console.error(`Server configuration error: ${error.message}`);
  process.exitCode = 1;
});
