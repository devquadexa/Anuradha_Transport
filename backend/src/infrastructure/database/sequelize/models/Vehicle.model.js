const { Model, DataTypes } = require('sequelize');
const { sequelize } = require('../connection');

class VehicleModel extends Model {}

VehicleModel.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    plateNumber: { type: DataTypes.STRING(30), allowNull: false, unique: true, field: 'plate_number' },
    // Type name kept on the row (legacy column) alongside the vehicle_types FK.
    type: { type: DataTypes.STRING(50), allowNull: false },
    vehicleTypeId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true, field: 'vehicle_type_id' },
    vehicleSizeId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true, field: 'vehicle_size_id' },
    capacityKg: { type: DataTypes.DECIMAL(10, 2), allowNull: true, field: 'capacity_kg' },
    size: { type: DataTypes.STRING(50), allowNull: true },
    costPerKm: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0, field: 'cost_per_km' },
    status: { type: DataTypes.ENUM('active', 'inactive', 'maintenance'), allowNull: false, defaultValue: 'active' },
    notes: { type: DataTypes.TEXT, allowNull: true },
    createdBy: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true, field: 'created_by' },
    updatedBy: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true, field: 'updated_by' },
  },
  {
    sequelize,
    modelName: 'Vehicle',
    tableName: 'vehicles',
    paranoid: true,
    underscored: true,
  }
);

module.exports = VehicleModel;
