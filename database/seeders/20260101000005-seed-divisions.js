'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const existing = await queryInterface.sequelize.query('SELECT id FROM divisions LIMIT 1', {
      type: Sequelize.QueryTypes.SELECT,
    });
    if (existing.length > 0) return;

    const now = new Date();
    const divisions = [
      'BTE', 'LAD', 'VET', 'BIP', 'LAG', 'SIE', 'DBA', 'T',
    ];

    await queryInterface.bulkInsert(
      'divisions',
      divisions.map((name) => ({ name, created_at: now, updated_at: now }))
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('divisions', null, {});
  },
};
