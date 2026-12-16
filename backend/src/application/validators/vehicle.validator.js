const Joi = require('joi');

const STATUSES = ['active', 'inactive', 'maintenance'];

const createVehicleSchema = Joi.object({
  plateNumber: Joi.string().trim().min(1).max(30).required(),
  vehicleType: Joi.string().trim().min(1).max(50).required(),
  vehicleSizeId: Joi.number().integer().positive().required(),
  capacityKg: Joi.number().min(0).max(99999999).precision(2).allow(null),
  status: Joi.string().valid(...STATUSES).default('active'),
  notes: Joi.string().trim().max(2000).allow(null, ''),
});

const updateVehicleSchema = Joi.object({
  plateNumber: Joi.string().trim().min(1).max(30),
  vehicleType: Joi.string().trim().min(1).max(50),
  vehicleSizeId: Joi.number().integer().positive(),
  capacityKg: Joi.number().min(0).max(99999999).precision(2).allow(null),
  status: Joi.string().valid(...STATUSES),
  notes: Joi.string().trim().max(2000).allow(null, ''),
}).min(1);

const listVehiclesQuerySchema = Joi.object({
  page: Joi.number().integer().min(1),
  pageSize: Joi.number().integer().min(1).max(100),
  sortBy: Joi.string().valid('plateNumber', 'vehicleType', 'size', 'costPerKm', 'status', 'createdAt'),
  sortOrder: Joi.string().valid('asc', 'desc', 'ASC', 'DESC'),
  search: Joi.string().trim().allow(''),
  vehicleType: Joi.string().trim().max(50),
  status: Joi.string().valid(...STATUSES),
});

const idParamSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
});

module.exports = { createVehicleSchema, updateVehicleSchema, listVehiclesQuerySchema, idParamSchema };
