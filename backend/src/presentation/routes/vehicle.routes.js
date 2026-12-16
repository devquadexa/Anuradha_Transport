const { Router } = require('express');
const asyncHandler = require('../../middleware/asyncHandler');
const validate = require('../../middleware/validate');
const authenticate = require('../../middleware/authenticate');
const { authorizePermissions } = require('../../middleware/authorize');
const {
  createVehicleSchema,
  updateVehicleSchema,
  listVehiclesQuerySchema,
  idParamSchema,
} = require('../../application/validators/vehicle.validator');

module.exports = (vehicleController) => {
  const router = Router();

  router.use(authenticate);

  router.get(
    '/active',
    authorizePermissions('vehicles:read', 'trips:create', 'trips:update'),
    asyncHandler(vehicleController.listActive)
  );

  router.get('/types', authorizePermissions('vehicles:read'), asyncHandler(vehicleController.listTypes));

  router.get(
    '/',
    authorizePermissions('vehicles:read'),
    validate(listVehiclesQuerySchema, 'query'),
    asyncHandler(vehicleController.list)
  );

  router.get(
    '/:id',
    authorizePermissions('vehicles:read'),
    validate(idParamSchema, 'params'),
    asyncHandler(vehicleController.getById)
  );

  router.post(
    '/',
    authorizePermissions('vehicles:create'),
    validate(createVehicleSchema),
    asyncHandler(vehicleController.create)
  );

  router.put(
    '/:id',
    authorizePermissions('vehicles:update'),
    validate(idParamSchema, 'params'),
    validate(updateVehicleSchema),
    asyncHandler(vehicleController.update)
  );

  router.delete(
    '/:id',
    authorizePermissions('vehicles:delete'),
    validate(idParamSchema, 'params'),
    asyncHandler(vehicleController.remove)
  );

  return router;
};
