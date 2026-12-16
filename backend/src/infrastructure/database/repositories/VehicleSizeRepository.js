const { Op, fn, col } = require('sequelize');
const VehicleSize = require('../../../domain/entities/VehicleSize');
const VehicleSizeModel = require('../sequelize/models/VehicleSize.model');
const VehicleModel = require('../sequelize/models/Vehicle.model');

function toDomain(instance, vehicleCount) {
  if (!instance) return null;
  const plain = instance.get({ plain: true });
  return new VehicleSize({
    id: plain.id,
    name: plain.name,
    costPerKm: parseFloat(plain.costPerKm),
    description: plain.description,
    isActive: plain.isActive,
    vehicleCount,
    createdBy: plain.createdBy,
    updatedBy: plain.updatedBy,
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
    deletedAt: plain.deletedAt,
  });
}

// vehicleCount per size id, for the given ids (non-deleted vehicles only).
async function countVehicles(ids) {
  if (!ids.length) return new Map();
  const rows = await VehicleModel.findAll({
    attributes: ['vehicleSizeId', [fn('COUNT', col('id')), 'total']],
    where: { vehicleSizeId: { [Op.in]: ids } },
    group: ['vehicleSizeId'],
    raw: true,
  });
  return new Map(rows.map((r) => [r.vehicleSizeId, Number(r.total)]));
}

class VehicleSizeRepository {
  async findById(id) {
    const instance = await VehicleSizeModel.findByPk(id);
    if (!instance) return null;
    const counts = await countVehicles([instance.id]);
    return toDomain(instance, counts.get(instance.id) || 0);
  }

  // Names are unique among non-deleted sizes, case-insensitively (MySQL default collation).
  async findByName(name, excludeId = null) {
    const where = { name };
    if (excludeId) where.id = { [Op.ne]: excludeId };
    return toDomain(await VehicleSizeModel.findOne({ where }), 0);
  }

  async create(data) {
    const instance = await VehicleSizeModel.create(data);
    return this.findById(instance.id);
  }

  // Vehicles keep a copy of their size name and cost, so a change here is
  // pushed to every vehicle using the size to keep them in step.
  async update(id, data) {
    await VehicleSizeModel.update(data, { where: { id } });
    const size = await this.findById(id);
    await VehicleModel.update({ size: size.name, costPerKm: size.costPerKm }, { where: { vehicleSizeId: id } });
    return size;
  }

  async softDelete(id) {
    await VehicleSizeModel.destroy({ where: { id } });
  }

  async list({ page, pageSize, offset, sortBy, sortOrder, search, isActive }) {
    const where = {};
    if (isActive !== undefined) where.isActive = isActive;
    if (search) where.name = { [Op.like]: `%${search}%` };

    const { rows, count } = await VehicleSizeModel.findAndCountAll({
      where,
      limit: pageSize,
      offset,
      order: [[sortBy, sortOrder]],
    });
    const counts = await countVehicles(rows.map((r) => r.id));
    return { rows: rows.map((r) => toDomain(r, counts.get(r.id) || 0)), total: count, page, pageSize };
  }

  async listActive() {
    const instances = await VehicleSizeModel.findAll({ where: { isActive: true }, order: [['costPerKm', 'ASC'], ['name', 'ASC']] });
    return instances.map((i) => toDomain(i, 0));
  }
}

module.exports = new VehicleSizeRepository();
