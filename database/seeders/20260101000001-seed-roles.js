'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const existing = await queryInterface.sequelize.query('SELECT name FROM roles', {
      type: Sequelize.QueryTypes.SELECT,
    });
    const existingNames = new Set(existing.map((r) => r.name));

    const now = new Date();
    const roles = [
      { name: 'SUPER_ADMIN', description: 'Full system access, including user and role management', is_active: true, created_at: now, updated_at: now },
      { name: 'ADMIN', description: 'Operational access: dashboard, customers, drivers, user management', is_active: true, created_at: now, updated_at: now },
      { name: 'DRIVER', description: 'Restricted access: own profile and assigned trips only', is_active: true, created_at: now, updated_at: now },
    ].filter((role) => !existingNames.has(role.name));

    if (roles.length === 0) return;

    await queryInterface.bulkInsert('roles', roles);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('roles', null, {});
  },
};
