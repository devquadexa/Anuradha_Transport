const { Router } = require('express');
const asyncHandler = require('../../middleware/asyncHandler');
const validate = require('../../middleware/validate');
const authenticate = require('../../middleware/authenticate');
const { authorizePermissions } = require('../../middleware/authorize');
const {
  createVehicleSizeSchema,
  updateVehicleSizeSchema,
  listVehicleSizesQuerySchema,
  idParamSchema,
} = require('../../application/validators/vehicleSize.validator');

module.exports = (vehicleSizeController) => {
  const router = Router();

  router.use(authenticate);

  router.get('/active', authorizePermissions('vehicles:read'), asyncHandler(vehicleSizeController.listActive));

  router.get(
    '/',
    authorizePermissions('vehicles:read'),
    validate(listVehicleSizesQuerySchema, 'query'),
    asyncHandler(vehicleSizeController.list)
  );

  router.post(
    '/',
    authorizePermissions('vehicles:create'),
    validate(createVehicleSizeSchema),
    asyncHandler(vehicleSizeController.create)
  );

  router.put(
    '/:id',
    authorizePermissions('vehicles:update'),
    validate(idParamSchema, 'params'),
    validate(updateVehicleSizeSchema),
    asyncHandler(vehicleSizeController.update)
  );

  router.delete(
    '/:id',
    authorizePermissions('vehicles:delete'),
    validate(idParamSchema, 'params'),
    asyncHandler(vehicleSizeController.remove)
  );

  return router;
};
