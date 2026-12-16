import apiClient from '../../../services/apiClient';

export const vehicleSizesApi = {
  list: (params) => apiClient.get('/vehicle-sizes', { params }).then((res) => res.data),
  listActive: () => apiClient.get('/vehicle-sizes/active').then((res) => res.data.data),
  create: (payload) => apiClient.post('/vehicle-sizes', payload).then((res) => res.data.data),
  update: (id, payload) => apiClient.put(`/vehicle-sizes/${id}`, payload).then((res) => res.data.data),
  remove: (id) => apiClient.delete(`/vehicle-sizes/${id}`).then((res) => res.data),
};
