const { NotFoundError, ValidationError } = require('../../../domain/errors');
const { calculateExpectedMileages } = require('./calculateExpectedMileages');
const { estimate } = require('./tripCost');

class UpdateTripUseCase {
  constructor(tripRepository, logger, locationRepository, vehicleRepository) {
    this.tripRepository = tripRepository;
    this.logger = logger;
    this.locationRepository = locationRepository;
    this.vehicleRepository = vehicleRepository;
  }

  async execute(id, { stops, ...updates }, updatedBy) {
    const existing = await this.tripRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Trip not found');
    }

    if (['completed', 'cancelled'].includes(existing.status)) {
      throw new ValidationError(`Cannot modify a trip that is already ${existing.status}`);
    }

    // Only re-check the vehicle when it changes, so editing an old trip whose
    // vehicle has since gone into maintenance is not blocked.
    let rate = existing.costPerKm;
    const vehicleChanged = 'vehicleId' in updates && (updates.vehicleId || null) !== (existing.vehicleId || null);
    if (vehicleChanged) {
      if (updates.vehicleId) {
        const vehicle = await this.vehicleRepository.findById(updates.vehicleId);
        if (!vehicle) {
          throw new NotFoundError('Vehicle not found');
        }
        if (vehicle.status !== 'active') {
          throw new ValidationError(`Vehicle ${vehicle.plateNumber} is ${vehicle.status} and cannot be used for a trip`);
        }
        rate = vehicle.costPerKm;
      } else {
        rate = null;
      }
      // The trip keeps the rate it was given, so later price changes don't alter it.
      updates.costPerKm = rate;
    }

    // Recompute expectedMileage the same way trip creation does, so edited
    // trips keep their expected distances instead of losing them.
    let resolvedStops = null;
    if (stops) {
      const originName = updates.origin || existing.origin;
      resolvedStops = await calculateExpectedMileages(stops, originName, this.locationRepository);
    }

    // The estimate follows the vehicle rate and the route.
    if (vehicleChanged || resolvedStops) {
      Object.assign(updates, estimate(rate, resolvedStops || existing.stops));
    }

    let trip = existing;
    if (Object.keys(updates).length > 0) {
      trip = await this.tripRepository.update(id, { ...updates, updatedBy });
    }

    if (resolvedStops) {
      trip = await this.tripRepository.replaceStops(id, resolvedStops);
    }

    this.logger.info('Trip updated', { tripId: id, updatedBy });
    return trip;
  }
}

module.exports = UpdateTripUseCase;
