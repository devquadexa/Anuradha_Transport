const Joi = require('joi');

const createVehicleSizeSchema = Joi.object({
  name: Joi.string().trim().min(1).max(50).required(),
  costPerKm: Joi.number().min(0).max(9999999999).precision(2).required(),
  description: Joi.string().trim().max(255).allow(null, ''),
  isActive: Joi.boolean().default(true),
});

const updateVehicleSizeSchema = Joi.object({
  name: Joi.string().trim().min(1).max(50),
  costPerKm: Joi.number().min(0).max(9999999999).precision(2),
  description: Joi.string().trim().max(255).allow(null, ''),
  isActive: Joi.boolean(),
}).min(1);

const listVehicleSizesQuerySchema = Joi.object({
  page: Joi.number().integer().min(1),
  pageSize: Joi.number().integer().min(1).max(100),
  sortBy: Joi.string().valid('name', 'costPerKm', 'createdAt'),
  sortOrder: Joi.string().valid('asc', 'desc', 'ASC', 'DESC'),
  search: Joi.string().trim().allow(''),
  isActive: Joi.boolean(),
});

const idParamSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
});

module.exports = { createVehicleSizeSchema, updateVehicleSizeSchema, listVehicleSizesQuerySchema, idParamSchema };
