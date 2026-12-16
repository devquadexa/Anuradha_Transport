const ApiResponse = require('../../application/common/ApiResponse');

class SettingsController {
  constructor({ systemSettingsRepository }) {
    this.systemSettingsRepository = systemSettingsRepository;
  }

  getTripCost = async (req, res) => {
    const officialBasis = await this.systemSettingsRepository.getTripCostBasis();
    return ApiResponse.success(res, { message: 'Trip cost settings retrieved successfully', data: { officialBasis } });
  };

  updateTripCost = async (req, res) => {
    await this.systemSettingsRepository.setTripCostBasis(req.body.officialBasis, req.user.id);
    return ApiResponse.success(res, {
      message: 'Trip cost settings updated successfully',
      data: { officialBasis: req.body.officialBasis },
    });
  };
}

module.exports = SettingsController;
