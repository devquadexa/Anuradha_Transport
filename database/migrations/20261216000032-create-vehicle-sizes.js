'use strict';

/**
 * Vehicle sizes with a cost per km, defined once in Settings and picked when
 * adding a vehicle.
 *
 * - Creates `vehicle_sizes`.
 * - Adds `vehicles.vehicle_size_id` (nullable FK, SET NULL on delete).
 * - Backfills: every distinct size text already on a vehicle becomes a size
 *   record (using that vehicle's cost) and the vehicle is linked to it, so
 *   existing data keeps working.
 *
 * Permissions reuse the existing vehicles:* set - no new permissions needed.
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('vehicle_sizes', {
      id: { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
      name: { type: Sequelize.STRING(50), allowNull: false },
      cost_per_km: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      description: { type: Sequelize.STRING(255), allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_by: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      updated_by: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      deleted_at: { type: Sequelize.DATE, allowNull: true },
    });
    await queryInterface.addIndex('vehicle_sizes', ['name']);
    await queryInterface.addIndex('vehicle_sizes', ['is_active']);

    const columns = await queryInterface.describeTable('vehicles');
    if (!columns.vehicle_size_id) {
      await queryInterface.addColumn('vehicles', 'vehicle_size_id', {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'vehicle_sizes', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      });
      await queryInterface.addIndex('vehicles', ['vehicle_size_id']);
    }

    // --- Backfill from the free-text size already stored on vehicles ---
    const existing = await queryInterface.sequelize.query(
      "SELECT TRIM(size) AS size, MIN(cost_per_km) AS cost FROM vehicles WHERE size IS NOT NULL AND TRIM(size) <> '' AND deleted_at IS NULL GROUP BY TRIM(size)",
      { type: Sequelize.QueryTypes.SELECT }
    );
    if (existing.length) {
      const now = new Date();
      await queryInterface.bulkInsert(
        'vehicle_sizes',
        existing.map((e) => ({ name: e.size, cost_per_km: e.cost || 0, is_active: true, created_at: now, updated_at: now }))
      );
      await queryInterface.sequelize.query(
        'UPDATE vehicles v JOIN vehicle_sizes s ON s.name = TRIM(v.size) AND s.deleted_at IS NULL SET v.vehicle_size_id = s.id WHERE v.size IS NOT NULL'
      );
    }
  },

  async down(queryInterface) {
    const columns = await queryInterface.describeTable('vehicles');
    if (columns.vehicle_size_id) await queryInterface.removeColumn('vehicles', 'vehicle_size_id');
    await queryInterface.dropTable('vehicle_sizes');
  },
};
