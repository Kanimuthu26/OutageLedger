const express = require("express");

function createHealthRouter(isDatabaseReady) {
  const router = express.Router();

  router.get("/", (req, res) => {
    const databaseReady = isDatabaseReady();
    const status = databaseReady ? 200 : 503;

    res.status(status).json({
      application: "ok",
      database: databaseReady ? "connected" : "unavailable",
    });
  });

  return router;
}

module.exports = { createHealthRouter };
