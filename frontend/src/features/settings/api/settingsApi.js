import apiClient from '../../../services/apiClient';

export const settingsApi = {
  getTripCost: () => apiClient.get('/settings/trip-cost').then((res) => res.data.data),
  updateTripCost: (payload) => apiClient.put('/settings/trip-cost', payload).then((res) => res.data.data),
};
