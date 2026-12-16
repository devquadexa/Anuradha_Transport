const { Router } = require('express');

function buildRouter(container) {
  const router = Router();

  router.use('/auth', require('./auth.routes')(container.authController));
  router.use('/users', require('./user.routes')(container.userController));
  router.use('/roles', require('./role.routes')(container.roleController));
  router.use('/customers', require('./customer.routes')(container.customerController));
  router.use('/drivers', require('./driver.routes')(container.driverController));
  router.use('/trips', require('./trip.routes')(container.tripController));
  router.use('/locations', require('./location.routes')(container.locationController));
  router.use('/vehicles', require('./vehicle.routes')(container.vehicleController));
  router.use('/vehicle-sizes', require('./vehicleSize.routes')(container.vehicleSizeController));
  router.use('/settings', require('./settings.routes')(container.settingsController));
  router.use('/tracking', require('./tracking.routes')(container.trackingController));
  router.use('/divisions', require('./division.routes')());

  return router;
}

module.exports = buildRouter;
