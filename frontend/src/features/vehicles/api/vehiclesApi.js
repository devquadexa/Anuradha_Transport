import apiClient from '../../../services/apiClient';

export const vehiclesApi = {
  list: (params) => apiClient.get('/vehicles', { params }).then((res) => res.data),
  listActive: () => apiClient.get('/vehicles/active').then((res) => res.data.data),
  listTypes: () => apiClient.get('/vehicles/types').then((res) => res.data.data),
  getById: (id) => apiClient.get(`/vehicles/${id}`).then((res) => res.data.data),
  create: (payload) => apiClient.post('/vehicles', payload).then((res) => res.data.data),
  update: (id, payload) => apiClient.put(`/vehicles/${id}`, payload).then((res) => res.data.data),
  remove: (id) => apiClient.delete(`/vehicles/${id}`).then((res) => res.data),
};
