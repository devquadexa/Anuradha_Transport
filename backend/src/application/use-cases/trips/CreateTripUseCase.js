const { NotFoundError, ForbiddenError, ValidationError } = require('../../../domain/errors');
const RoleName = require('../../../domain/enums/RoleName');
const { calculateExpectedMileages } = require('./calculateExpectedMileages');
const { estimate } = require('./tripCost');

class CreateTripUseCase {
  constructor(tripRepository, customerRepository, driverRepository, locationRepository, logger, vehicleRepository) {
    this.tripRepository = tripRepository;
    this.customerRepository = customerRepository;
    this.driverRepository = driverRepository;
    this.locationRepository = locationRepository;
    this.logger = logger;
    this.vehicleRepository = vehicleRepository;
  }

  async execute({ customerId, driverId, vehicleId, stops = [], createdBy, ...data }, actor) {
    // Drivers can only create trips for themselves; override any client-sent driverId.
    if (actor?.role === RoleName.DRIVER) {
      const driverProfile = await this.driverRepository.findByUserId(actor.id);
      if (!driverProfile) {
        throw new ForbiddenError('No driver profile is linked to your account. Contact an administrator.');
      }
      driverId = driverProfile.id;
    }
    const customer = await this.customerRepository.findById(customerId);
    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    if (driverId) {
      const driver = await this.driverRepository.findById(driverId);
      if (!driver) {
        throw new NotFoundError('Driver not found');
      }
    }

    let vehicle = null;
    if (vehicleId) {
      vehicle = await this.vehicleRepository.findById(vehicleId);
      if (!vehicle) {
        throw new NotFoundError('Vehicle not found');
      }
      if (vehicle.status !== 'active') {
        throw new ValidationError(`Vehicle ${vehicle.plateNumber} is ${vehicle.status} and cannot be used for a trip`);
      }
    }

    // Resolve coordinates and compute expected mileage between consecutive
    // stops (shared with UpdateTripUseCase for consistency).
    const resolvedStops = await calculateExpectedMileages(stops, data.origin, this.locationRepository);

    const tripNumber = await this.tripRepository.generateNextTripNumber();
    const status = driverId ? 'assigned' : 'pending';

    const trip = await this.tripRepository.create(
      {
        ...data,
        tripNumber,
        customerId,
        driverId: driverId || null,
        vehicleId: vehicleId || null,
        // Rate snapshot + estimate from the shortest route; the final cost is set on completion.
        costPerKm: vehicle ? vehicle.costPerKm : null,
        ...estimate(vehicle ? vehicle.costPerKm : null, resolvedStops),
        status,
        assignedAt: driverId ? new Date() : null,
        createdBy,
      },
      resolvedStops
    );

    this.logger.info('Trip created', { tripId: trip.id, tripNumber, createdBy });
    return trip;
  }
}

module.exports = CreateTripUseCase;
