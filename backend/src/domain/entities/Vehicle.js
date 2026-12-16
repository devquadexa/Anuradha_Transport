/**
 * A vehicle in the fleet register: plate number, vehicle type, size, capacity
 * and the cost charged per kilometre for that size.
 */
class Vehicle {
  constructor({
    id,
    plateNumber,
    vehicleType,
    vehicleTypeId,
    vehicleSizeId,
    size,
    costPerKm,
    capacityKg,
    status,
    notes,
    createdBy,
    updatedBy,
    createdAt,
    updatedAt,
    deletedAt,
  }) {
    this.id = id;
    this.plateNumber = plateNumber;
    this.vehicleType = vehicleType;
    this.vehicleTypeId = vehicleTypeId;
    this.vehicleSizeId = vehicleSizeId;
    this.size = size;
    this.costPerKm = costPerKm;
    this.capacityKg = capacityKg;
    this.status = status;
    this.notes = notes;
    this.createdBy = createdBy;
    this.updatedBy = updatedBy;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
    this.deletedAt = deletedAt;
  }
}

module.exports = Vehicle;
