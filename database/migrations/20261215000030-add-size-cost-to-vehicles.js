'use strict';

const PERMISSION_ACTIONS = ['create', 'read', 'update', 'delete'];
const ROLES_WITH_ACCESS = ['SUPER_ADMIN', 'ADMIN'];

/**
 * Brings the vehicle catalog into this system and adds size + cost per km.
 *
 * - `vehicles` / `vehicle_types` already exist on some databases (created
 *   outside this repo). There we only ADD the new columns - no data touched.
 * - On a fresh database they don't exist, so they are created here.
 * - vehicles:* permissions are inserted/granted only where missing.
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    const tableNames = (await queryInterface.showAllTables()).map((t) => (typeof t === 'string' ? t : t.tableName));
    const has = (name) => tableNames.includes(name);

    if (!has('vehicle_types')) {
      await queryInterface.createTable('vehicle_types', {
        id: { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
        name: { type: Sequelize.STRING(50), allowNull: false, unique: true },
        default_capacity_kg: { type: Sequelize.DECIMAL(10, 2), allowNull: true },
        is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
        created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
        updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      });
    }

    if (!has('vehicles')) {
      await queryInterface.createTable('vehicles', {
        id: { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
        plate_number: { type: Sequelize.STRING(30), allowNull: false, unique: true },
        type: { type: Sequelize.STRING(50), allowNull: false },
        vehicle_type_id: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: true,
          references: { model: 'vehicle_types', key: 'id' },
          onUpdate: 'CASCADE',
          onDelete: 'SET NULL',
        },
        capacity_kg: { type: Sequelize.DECIMAL(10, 2), allowNull: true },
        size: { type: Sequelize.STRING(50), allowNull: true },
        cost_per_km: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
        status: { type: Sequelize.ENUM('active', 'inactive', 'maintenance'), allowNull: false, defaultValue: 'active' },
        notes: { type: Sequelize.TEXT, allowNull: true },
        created_by: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
        updated_by: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
        created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
        updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
        deleted_at: { type: Sequelize.DATE, allowNull: true },
      });
      await queryInterface.addIndex('vehicles', ['status']);
    } else {
      const columns = await queryInterface.describeTable('vehicles');
      if (!columns.size) {
        await queryInterface.addColumn('vehicles', 'size', { type: Sequelize.STRING(50), allowNull: true });
      }
      if (!columns.cost_per_km) {
        await queryInterface.addColumn('vehicles', 'cost_per_km', {
          type: Sequelize.DECIMAL(12, 2),
          allowNull: false,
          defaultValue: 0,
        });
      }
    }

    // --- Permissions (idempotent) ---
    const now = new Date();
    const existing = await queryInterface.sequelize.query("SELECT name FROM permissions WHERE module = 'vehicles'", {
      type: Sequelize.QueryTypes.SELECT,
    });
    const existingNames = new Set(existing.map((p) => p.name));
    const missing = PERMISSION_ACTIONS.filter((a) => !existingNames.has(`vehicles:${a}`)).map((action) => ({
      name: `vehicles:${action}`,
      module: 'vehicles',
      description: `${action.toUpperCase()} access to vehicles`,
      created_at: now,
      updated_at: now,
    }));
    if (missing.length) await queryInterface.bulkInsert('permissions', missing);

    const roles = await queryInterface.sequelize.query(
      `SELECT id FROM roles WHERE name IN (${ROLES_WITH_ACCESS.map((r) => `'${r}'`).join(',')})`,
      { type: Sequelize.QueryTypes.SELECT }
    );
    if (!roles.length) return; // fresh DB: the role-permissions seeder assigns them

    const permissions = await queryInterface.sequelize.query("SELECT id FROM permissions WHERE module = 'vehicles'", {
      type: Sequelize.QueryTypes.SELECT,
    });
    const pairs = await queryInterface.sequelize.query('SELECT role_id, permission_id FROM role_permissions', {
      type: Sequelize.QueryTypes.SELECT,
    });
    const have = new Set(pairs.map((p) => `${p.role_id}:${p.permission_id}`));
    const rows = [];
    roles.forEach((role) =>
      permissions.forEach((perm) => {
        if (!have.has(`${role.id}:${perm.id}`)) rows.push({ role_id: role.id, permission_id: perm.id, created_at: now });
      })
    );
    if (rows.length) await queryInterface.bulkInsert('role_permissions', rows);
  },

  // Only the columns added here are removed. The vehicles/vehicle_types tables
  // and permissions may pre-date this migration, so they are left in place.
  async down(queryInterface) {
    const columns = await queryInterface.describeTable('vehicles');
    if (columns.cost_per_km) await queryInterface.removeColumn('vehicles', 'cost_per_km');
    if (columns.size) await queryInterface.removeColumn('vehicles', 'size');
  },
};
