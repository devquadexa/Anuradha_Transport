/** A named vehicle size (e.g. "14 ft") and the cost charged per km for it. */
class VehicleSize {
  constructor({ id, name, costPerKm, description, isActive, vehicleCount, createdBy, updatedBy, createdAt, updatedAt, deletedAt }) {
    this.id = id;
    this.name = name;
    this.costPerKm = costPerKm;
    this.description = description;
    this.isActive = isActive;
    this.vehicleCount = vehicleCount;
    this.createdBy = createdBy;
    this.updatedBy = updatedBy;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
    this.deletedAt = deletedAt;
  }
}

module.exports = VehicleSize;
