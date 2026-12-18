const express = require("express");
const { Incident } = require("../models/Incident");
const { createIncidentController } = require("../controllers/incidentController");
const { createIncidentService } = require("../services/incidentService");
const {
  validateIncidentBody,
  validateIncidentId,
  validateListQuery,
  validateStatusBody,
} = require("../validators/incidentValidator");

function createIncidentRouter({ IncidentModel = Incident, service } = {}) {
  const router = express.Router();
  const incidentService = service || createIncidentService(IncidentModel);
  const controller = createIncidentController(incidentService);

  router.post("/", (req, res, next) => {
    try {
      validateIncidentBody(req.body, { creating: true });
      return controller.create(req, res, next);
    } catch (error) {
      return next(error);
    }
  });

  router.get("/", (req, res, next) => {
    try {
      validateListQuery(req.query);
      return controller.list(req, res, next);
    } catch (error) {
      return next(error);
    }
  });

  router.get("/metrics", controller.metrics);

  router.get("/:id", (req, res, next) => {
    try {
      validateIncidentId(req.params.id);
      return controller.getById(req, res, next);
    } catch (error) {
      return next(error);
    }
  });

  router.put("/:id", (req, res, next) => {
    try {
      validateIncidentId(req.params.id);
      validateIncidentBody(req.body);
      return controller.update(req, res, next);
    } catch (error) {
      return next(error);
    }
  });

  router.patch("/:id/status", (req, res, next) => {
    try {
      validateIncidentId(req.params.id);
      validateStatusBody(req.body);
      return controller.transition(req, res, next);
    } catch (error) {
      return next(error);
    }
  });

  return router;
}

module.exports = { createIncidentRouter };
