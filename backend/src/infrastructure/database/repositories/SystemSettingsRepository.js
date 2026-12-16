const SystemSettingModel = require('../sequelize/models/SystemSetting.model');

const TRIP_COST_BASIS_KEY = 'trip_cost_official_basis';
const TRIP_COST_BASES = ['actual', 'odometer'];
const DEFAULT_BASIS = 'odometer';

class SystemSettingsRepository {
  async get(key, fallback = null) {
    const row = await SystemSettingModel.findByPk(key);
    return row ? row.settingValue : fallback;
  }

  async set(key, value, updatedBy = null) {
    await SystemSettingModel.upsert({ settingKey: key, settingValue: String(value), updatedBy });
  }

  // Which distance's cost counts as a completed trip's official total.
  async getTripCostBasis() {
    const value = await this.get(TRIP_COST_BASIS_KEY, DEFAULT_BASIS);
    return TRIP_COST_BASES.includes(value) ? value : DEFAULT_BASIS;
  }

  async setTripCostBasis(basis, updatedBy) {
    await this.set(TRIP_COST_BASIS_KEY, basis, updatedBy);
  }
}

module.exports = new SystemSettingsRepository();
module.exports.TRIP_COST_BASES = TRIP_COST_BASES;
