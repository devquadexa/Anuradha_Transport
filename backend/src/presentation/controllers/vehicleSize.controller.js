const ApiResponse = require('../../application/common/ApiResponse');
const { toVehicleSizeResponseDto } = require('../../application/dtos/VehicleSizeDto');
const { parsePagination, buildMeta } = require('../../application/common/Pagination');
const { ConflictError, NotFoundError } = require('../../domain/errors');

class VehicleSizeController {
  constructor({ vehicleSizeRepository }) {
    this.vehicleSizeRepository = vehicleSizeRepository;
  }

  async _assertNameAvailable(name, excludeId = null) {
    if (await this.vehicleSizeRepository.findByName(name, excludeId)) {
      throw new ConflictError(`A vehicle size named "${name}" already exists`);
    }
  }

  create = async (req, res) => {
    await this._assertNameAvailable(req.body.name);
    const size = await this.vehicleSizeRepository.create({ ...req.body, createdBy: req.user.id });
    return ApiResponse.success(res, {
      message: 'Vehicle size created successfully',
      data: toVehicleSizeResponseDto(size),
      statusCode: 201,
    });
  };

  list = async (req, res) => {
    const pagination = parsePagination({ sortBy: 'name', sortOrder: 'ASC', ...req.query });
    const isActive = req.query.isActive === undefined ? undefined : String(req.query.isActive) === 'true';
    const { rows, total } = await this.vehicleSizeRepository.list({ ...pagination, isActive });
    return ApiResponse.success(res, {
      message: 'Vehicle sizes retrieved successfully',
      data: rows.map(toVehicleSizeResponseDto),
      meta: buildMeta({ page: pagination.page, pageSize: pagination.pageSize, total }),
    });
  };

  listActive = async (req, res) => {
    const sizes = await this.vehicleSizeRepository.listActive();
    return ApiResponse.success(res, {
      message: 'Active vehicle sizes retrieved successfully',
      data: sizes.map(toVehicleSizeResponseDto),
    });
  };

  update = async (req, res) => {
    const existing = await this.vehicleSizeRepository.findById(req.params.id);
    if (!existing) throw new NotFoundError('Vehicle size not found');

    if (req.body.name && req.body.name !== existing.name) {
      await this._assertNameAvailable(req.body.name, existing.id);
    }
    const size = await this.vehicleSizeRepository.update(req.params.id, { ...req.body, updatedBy: req.user.id });
    return ApiResponse.success(res, {
      message: 'Vehicle size updated successfully',
      data: toVehicleSizeResponseDto(size),
    });
  };

  remove = async (req, res) => {
    const existing = await this.vehicleSizeRepository.findById(req.params.id);
    if (!existing) throw new NotFoundError('Vehicle size not found');
    if (existing.vehicleCount > 0) {
      throw new ConflictError(
        `${existing.vehicleCount} vehicle${existing.vehicleCount === 1 ? ' uses' : 's use'} the size "${existing.name}". Reassign them or mark the size inactive instead.`
      );
    }
    await this.vehicleSizeRepository.softDelete(req.params.id);
    return ApiResponse.success(res, { message: 'Vehicle size deleted successfully' });
  };
}

module.exports = VehicleSizeController;
