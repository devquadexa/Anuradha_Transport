const { Router } = require('express');
const Joi = require('joi');
const asyncHandler = require('../../middleware/asyncHandler');
const validate = require('../../middleware/validate');
const authenticate = require('../../middleware/authenticate');
const { authorizePermissions } = require('../../middleware/authorize');

const updateTripCostSchema = Joi.object({
  officialBasis: Joi.string().valid('actual', 'odometer').required(),
});

module.exports = (settingsController) => {
  const router = Router();

  router.use(authenticate);

  router.get('/trip-cost', authorizePermissions('vehicles:read'), asyncHandler(settingsController.getTripCost));

  router.put(
    '/trip-cost',
    authorizePermissions('vehicles:update'),
    validate(updateTripCostSchema),
    asyncHandler(settingsController.updateTripCost)
  );

  return router;
};
