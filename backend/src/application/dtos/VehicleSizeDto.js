function toVehicleSizeResponseDto(size) {
  if (!size) return null;
  return {
    id: size.id,
    name: size.name,
    costPerKm: size.costPerKm,
    description: size.description,
    isActive: size.isActive,
    vehicleCount: size.vehicleCount ?? 0,
    createdAt: size.createdAt,
    updatedAt: size.updatedAt,
  };
}

module.exports = { toVehicleSizeResponseDto };
