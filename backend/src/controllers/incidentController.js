function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

function createIncidentController(service) {
  return {
    create: asyncHandler(async (req, res) => {
      const incident = await service.create(req.body);
      res.status(201).json({ data: incident });
    }),

    list: asyncHandler(async (req, res) => {
      const incidents = await service.list(req.query);
      res.json({ data: incidents });
    }),

    getById: asyncHandler(async (req, res) => {
      const incident = await service.getById(req.params.id);
      res.json({ data: incident });
    }),

    update: asyncHandler(async (req, res) => {
      const incident = await service.update(req.params.id, req.body);
      res.json({ data: incident });
    }),

    transition: asyncHandler(async (req, res) => {
      const incident = await service.transition(req.params.id, req.body.status);
      res.json({ data: incident });
    }),

    metrics: asyncHandler(async (req, res) => {
      const metrics = await service.metrics();
      res.json({ data: metrics });
    }),
  };
}

module.exports = { createIncidentController };
