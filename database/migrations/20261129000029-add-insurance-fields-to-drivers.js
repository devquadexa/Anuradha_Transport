'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('drivers', 'insurance_provider', {
      type: Sequelize.STRING(150),
      allowNull: true,
      after: 'vehicle_number',
    });
    await queryInterface.addColumn('drivers', 'insurance_policy_number', {
      type: Sequelize.STRING(100),
      allowNull: true,
      after: 'insurance_provider',
    });
    await queryInterface.addColumn('drivers', 'insurance_expiry', {
      type: Sequelize.DATEONLY,
      allowNull: true,
      after: 'insurance_policy_number',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('drivers', 'insurance_expiry');
    await queryInterface.removeColumn('drivers', 'insurance_policy_number');
    await queryInterface.removeColumn('drivers', 'insurance_provider');
  },
};
