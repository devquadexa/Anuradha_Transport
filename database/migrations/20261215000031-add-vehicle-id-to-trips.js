'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const columns = await queryInterface.describeTable('trips');
    if (columns.vehicle_id) return;

    await queryInterface.addColumn('trips', 'vehicle_id', {
      // Optional: a trip may be created before a vehicle is chosen.
      type: Sequelize.INTEGER.UNSIGNED,
      allowNull: true,
      references: { model: 'vehicles', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    });
    await queryInterface.addIndex('trips', ['vehicle_id']);
  },

  async down(queryInterface) {
    const columns = await queryInterface.describeTable('trips');
    if (!columns.vehicle_id) return;
    await queryInterface.removeColumn('trips', 'vehicle_id');
  },
};
