const cors = require("cors");
const express = require("express");
const helmet = require("helmet");
const mongoose = require("mongoose");
const { errorHandler, notFoundHandler } = require("./middleware/errorHandler");
const { createHealthRouter } = require("./routes/healthRoutes");
const { createIncidentRouter } = require("./routes/incidentRoutes");

function createApp({
  frontendOrigin = "http://127.0.0.1:5173",
  isDatabaseReady = () => mongoose.connection.readyState === 1,
  incidentModel,
} = {}) {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: frontendOrigin,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "100kb" }));
  app.use(
    "/api/v1/health",
    createHealthRouter(isDatabaseReady),
  );
  app.use(
    "/api/v1/incidents",
    createIncidentRouter({ IncidentModel: incidentModel }),
  );
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
