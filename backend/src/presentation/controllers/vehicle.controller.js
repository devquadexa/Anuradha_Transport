const ApiResponse = require('../../application/common/ApiResponse');
const { toVehicleResponseDto } = require('../../application/dtos/VehicleDto');
const { parsePagination, buildMeta } = require('../../application/common/Pagination');
const { ConflictError, NotFoundError, ValidationError } = require('../../domain/errors');
const { hasAnyPermission } = require('../../infrastructure/auth/rbac');

class VehicleController {
  constructor({ vehicleRepository, vehicleSizeRepository }) {
    this.vehicleRepository = vehicleRepository;
    this.vehicleSizeRepository = vehicleSizeRepository;
  }

  // A vehicle takes its size name and cost per km from the chosen vehicle size.
  async _withSize(data) {
    const size = await this.vehicleSizeRepository.findById(data.vehicleSizeId);
    if (!size) throw new NotFoundError('Vehicle size not found');
    if (!size.isActive) throw new ValidationError(`Vehicle size "${size.name}" is inactive`);
    return { ...data, size: size.name, costPerKm: size.costPerKm };
  }

  async _assertPlateAvailable(plateNumber, excludeId = null) {
    const duplicate = await this.vehicleRepository.findByPlate(plateNumber, excludeId);
    if (duplicate) {
      throw new ConflictError(`A vehicle with plate number "${plateNumber}" already exists`);
    }
  }

  create = async (req, res) => {
    await this._assertPlateAvailable(req.body.plateNumber);
    const payload = await this._withSize(req.body);
    const vehicle = await this.vehicleRepository.create({ ...payload, createdBy: req.user.id });
    return ApiResponse.success(res, {
      message: 'Vehicle created successfully',
      data: toVehicleResponseDto(vehicle),
      statusCode: 201,
    });
  };

  getById = async (req, res) => {
    const vehicle = await this.vehicleRepository.findById(req.params.id);
    if (!vehicle) throw new NotFoundError('Vehicle not found');
    return ApiResponse.success(res, {
      message: 'Vehicle retrieved successfully',
      data: toVehicleResponseDto(vehicle),
    });
  };

  list = async (req, res) => {
    const pagination = parsePagination(req.query);
    const options = { ...pagination, vehicleType: req.query.vehicleType, status: req.query.status };
    const { rows, total } = await this.vehicleRepository.list(options);
    return ApiResponse.success(res, {
      message: 'Vehicles retrieved successfully',
      data: rows.map(toVehicleResponseDto),
      meta: buildMeta({ page: pagination.page, pageSize: pagination.pageSize, total }),
    });
  };

  listActive = async (req, res) => {
    const vehicles = await this.vehicleRepository.listActive();
    // Trip editors (incl. drivers) may choose a vehicle, but only fleet managers see its cost.
    const canSeeCost = hasAnyPermission(req.user, ['vehicles:read']);
    const data = vehicles.map((v) => {
      const dto = toVehicleResponseDto(v);
      if (!canSeeCost) delete dto.costPerKm;
      return dto;
    });
    return ApiResponse.success(res, { message: 'Active vehicles retrieved successfully', data });
  };

  listTypes = async (req, res) => {
    const types = await this.vehicleRepository.listTypes();
    return ApiResponse.success(res, { message: 'Vehicle types retrieved successfully', data: types });
  };

  update = async (req, res) => {
    const existing = await this.vehicleRepository.findById(req.params.id);
    if (!existing) throw new NotFoundError('Vehicle not found');

    if (req.body.plateNumber && req.body.plateNumber !== existing.plateNumber) {
      await this._assertPlateAvailable(req.body.plateNumber, existing.id);
    }

    // Only re-resolve the size when it changes, so editing a vehicle whose size
    // was later marked inactive is not blocked.
    const sizeChanged = req.body.vehicleSizeId && req.body.vehicleSizeId !== existing.vehicleSizeId;
    const changes = sizeChanged ? await this._withSize(req.body) : { ...req.body, vehicleSizeId: undefined };
    const vehicle = await this.vehicleRepository.update(req.params.id, { ...changes, updatedBy: req.user.id });
    return ApiResponse.success(res, {
      message: 'Vehicle updated successfully',
      data: toVehicleResponseDto(vehicle),
    });
  };

  remove = async (req, res) => {
    const existing = await this.vehicleRepository.findById(req.params.id);
    if (!existing) throw new NotFoundError('Vehicle not found');
    await this.vehicleRepository.softDelete(req.params.id);
    return ApiResponse.success(res, { message: 'Vehicle deleted successfully' });
  };
}

module.exports = VehicleController;
