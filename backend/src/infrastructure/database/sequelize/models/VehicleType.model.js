const { Model, DataTypes } = require('sequelize');
const { sequelize } = require('../connection');

class VehicleTypeModel extends Model {}

VehicleTypeModel.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(50), allowNull: false, unique: true },
    defaultCapacityKg: { type: DataTypes.DECIMAL(10, 2), allowNull: true, field: 'default_capacity_kg' },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: 'is_active' },
  },
  {
    sequelize,
    modelName: 'VehicleType',
    tableName: 'vehicle_types',
    underscored: true,
  }
);

module.exports = VehicleTypeModel;
