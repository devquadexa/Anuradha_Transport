import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { settingsApi } from '../api/settingsApi';

export function useTripCostSettings() {
  return useQuery({ queryKey: ['settings', 'trip-cost'], queryFn: settingsApi.getTripCost });
}

export function useUpdateTripCostSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: settingsApi.updateTripCost,
    onSuccess: (data) => {
      queryClient.setQueryData(['settings', 'trip-cost'], data);
      // Completed trips are re-priced on the server, so refresh everything that shows their cost.
      queryClient.invalidateQueries({ queryKey: ['trips'] });
      queryClient.invalidateQueries({ queryKey: ['reports'] });
    },
  });
}
