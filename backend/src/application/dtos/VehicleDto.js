function toVehicleResponseDto(vehicle) {
  if (!vehicle) return null;
  return {
    id: vehicle.id,
    plateNumber: vehicle.plateNumber,
    vehicleType: vehicle.vehicleType,
    vehicleTypeId: vehicle.vehicleTypeId,
    vehicleSizeId: vehicle.vehicleSizeId,
    size: vehicle.size,
    costPerKm: vehicle.costPerKm,
    capacityKg: vehicle.capacityKg,
    status: vehicle.status,
    notes: vehicle.notes,
    createdAt: vehicle.createdAt,
    updatedAt: vehicle.updatedAt,
  };
}

module.exports = { toVehicleResponseDto };
