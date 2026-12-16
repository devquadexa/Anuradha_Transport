'use strict';

/**
 * Trip cost fields + a tiny key/value settings table.
 *
 * trips:  cost_per_km (rate snapshot), estimated/actual/odometer distance and
 *         cost, and total_cost + cost_basis (the official figure, locked when
 *         the trip completes). All nullable: only trips with a vehicle get costs.
 * system_settings: key/value store; seeds trip_cost_official_basis = 'actual'.
 */
const TRIP_COLUMNS = (Sequelize) => ({
  cost_per_km: { type: Sequelize.DECIMAL(12, 2), allowNull: true },
  estimated_distance_km: { type: Sequelize.DECIMAL(10, 2), allowNull: true },
  estimated_cost: { type: Sequelize.DECIMAL(14, 2), allowNull: true },
  actual_distance_km: { type: Sequelize.DECIMAL(10, 2), allowNull: true },
  actual_cost: { type: Sequelize.DECIMAL(14, 2), allowNull: true },
  odometer_distance_km: { type: Sequelize.DECIMAL(10, 2), allowNull: true },
  odometer_cost: { type: Sequelize.DECIMAL(14, 2), allowNull: true },
  total_cost: { type: Sequelize.DECIMAL(14, 2), allowNull: true },
  cost_basis: { type: Sequelize.ENUM('actual', 'odometer'), allowNull: true },
});

const COLUMN_NAMES = [
  'cost_per_km',
  'estimated_distance_km',
  'estimated_cost',
  'actual_distance_km',
  'actual_cost',
  'odometer_distance_km',
  'odometer_cost',
  'total_cost',
  'cost_basis',
];

module.exports = {
  async up(queryInterface, Sequelize) {
    const existing = await queryInterface.describeTable('trips');
    for (const [name, def] of Object.entries(TRIP_COLUMNS(Sequelize))) {
      if (!existing[name]) await queryInterface.addColumn('trips', name, def);
    }

    await queryInterface.createTable('system_settings', {
      setting_key: { type: Sequelize.STRING(100), primaryKey: true },
      setting_value: { type: Sequelize.STRING(255), allowNull: false },
      updated_by: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.bulkInsert('system_settings', [
      { setting_key: 'trip_cost_official_basis', setting_value: 'actual', updated_at: new Date() },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('system_settings');
    const existing = await queryInterface.describeTable('trips');
    for (const name of COLUMN_NAMES) {
      if (existing[name]) await queryInterface.removeColumn('trips', name);
    }
  },
};
