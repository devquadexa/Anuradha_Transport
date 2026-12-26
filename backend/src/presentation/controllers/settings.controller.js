const ApiResponse = require('../../application/common/ApiResponse');

class SettingsController {
  constructor({ systemSettingsRepository, tripRepository }) {
    this.systemSettingsRepository = systemSettingsRepository;
    this.tripRepository = tripRepository;
  }

  getTripCost = async (req, res) => {
    const officialBasis = await this.systemSettingsRepository.getTripCostBasis();
    return ApiResponse.success(res, { message: 'Trip cost settings retrieved successfully', data: { officialBasis } });
  };

  updateTripCost = async (req, res) => {
    const { officialBasis } = req.body;
    await this.systemSettingsRepository.setTripCostBasis(officialBasis, req.user.id);
    // Completed trips follow the new basis straight away.
    const { updated } = await this.tripRepository.relockCostBasis(officialBasis);
    return ApiResponse.success(res, {
      message: 'Trip cost settings updated successfully',
      data: { officialBasis, tripsUpdated: updated },
    });
  };
}

module.exports = SettingsController;
