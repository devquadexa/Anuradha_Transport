const { Op } = require('sequelize');
const Vehicle = require('../../../domain/entities/Vehicle');
const VehicleModel = require('../sequelize/models/Vehicle.model');
const VehicleTypeModel = require('../sequelize/models/VehicleType.model');

// API sort keys -> model attributes.
const SORT_FIELDS = {
  plateNumber: 'plateNumber',
  vehicleType: 'type',
  size: 'size',
  costPerKm: 'costPerKm',
  status: 'status',
  createdAt: 'createdAt',
};

function toDomain(instance) {
  if (!instance) return null;
  const plain = instance.get({ plain: true });
  return new Vehicle({
    id: plain.id,
    plateNumber: plain.plateNumber,
    vehicleType: plain.type,
    vehicleTypeId: plain.vehicleTypeId,
    vehicleSizeId: plain.vehicleSizeId,
    size: plain.size,
    costPerKm: parseFloat(plain.costPerKm),
    capacityKg: plain.capacityKg == null ? null : parseFloat(plain.capacityKg),
    status: plain.status,
    notes: plain.notes,
    createdBy: plain.createdBy,
    updatedBy: plain.updatedBy,
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
    deletedAt: plain.deletedAt,
  });
}

// Finds the vehicle_types row for a type name (creating it when new) so the
// vehicle keeps both the FK and the readable type name.
async function resolveType(name) {
  const trimmed = name.trim();
  const [type] = await VehicleTypeModel.findOrCreate({ where: { name: trimmed }, defaults: { name: trimmed, isActive: true } });
  return type;
}

async function toRow(data) {
  const { vehicleType, ...rest } = data;
  if (vehicleType === undefined) return rest;
  const type = await resolveType(vehicleType);
  return { ...rest, type: type.name, vehicleTypeId: type.id };
}

class VehicleRepository {
  async findById(id) {
    return toDomain(await VehicleModel.findByPk(id));
  }

  // plate_number has a DB-level unique index that also covers soft-deleted
  // rows, so the lookup must include them to report a clean conflict.
  async findByPlate(plateNumber, excludeId = null) {
    const where = { plateNumber };
    if (excludeId) where.id = { [Op.ne]: excludeId };
    return toDomain(await VehicleModel.findOne({ where, paranoid: false }));
  }

  async create(data) {
    const instance = await VehicleModel.create(await toRow(data));
    return this.findById(instance.id);
  }

  async update(id, data) {
    await VehicleModel.update(await toRow(data), { where: { id } });
    return this.findById(id);
  }

  async softDelete(id) {
    await VehicleModel.destroy({ where: { id } });
  }

  async list({ page, pageSize, offset, sortBy, sortOrder, search, vehicleType, status }) {
    const where = {};

    if (vehicleType) where.type = vehicleType;
    if (status) where.status = status;

    if (search) {
      where[Op.or] = [
        { plateNumber: { [Op.like]: `%${search}%` } },
        { type: { [Op.like]: `%${search}%` } },
        { size: { [Op.like]: `%${search}%` } },
      ];
    }

    const { rows, count } = await VehicleModel.findAndCountAll({
      where,
      limit: pageSize,
      offset,
      order: [[SORT_FIELDS[sortBy] || 'createdAt', sortOrder]],
    });

    return { rows: rows.map(toDomain), total: count, page, pageSize };
  }

  async listActive() {
    const instances = await VehicleModel.findAll({
      where: { status: 'active' },
      order: [['type', 'ASC'], ['plateNumber', 'ASC']],
    });
    return instances.map(toDomain);
  }

  async listTypes() {
    const instances = await VehicleTypeModel.findAll({ where: { isActive: true }, order: [['name', 'ASC']] });
    return instances.map((t) => t.name);
  }
}

module.exports = new VehicleRepository();
