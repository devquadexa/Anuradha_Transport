const { Model, DataTypes } = require('sequelize');
const { sequelize } = require('../connection');

class SystemSettingModel extends Model {}

SystemSettingModel.init(
  {
    settingKey: { type: DataTypes.STRING(100), primaryKey: true, field: 'setting_key' },
    settingValue: { type: DataTypes.STRING(255), allowNull: false, field: 'setting_value' },
    updatedBy: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true, field: 'updated_by' },
  },
  {
    sequelize,
    modelName: 'SystemSetting',
    tableName: 'system_settings',
    underscored: true,
    createdAt: false, // the table only tracks updated_at
  }
);

module.exports = SystemSettingModel;
