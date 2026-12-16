import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { vehicleSizesApi } from '../api/vehicleSizesApi';

export function useVehicleSizesList(params) {
  return useQuery({
    queryKey: ['vehicle-sizes', params],
    queryFn: () => vehicleSizesApi.list(params),
    keepPreviousData: true,
  });
}

// Active sizes for pickers (the vehicle form).
export function useActiveVehicleSizes() {
  return useQuery({
    queryKey: ['vehicle-sizes', 'active'],
    queryFn: vehicleSizesApi.listActive,
    staleTime: 30_000,
  });
}

// A size change also changes its vehicles (name + cost), so refresh both lists.
function useInvalidate() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ['vehicle-sizes'] });
    queryClient.invalidateQueries({ queryKey: ['vehicles'] });
  };
}

export function useCreateVehicleSize() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: vehicleSizesApi.create, onSuccess: invalidate });
}

export function useUpdateVehicleSize() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: ({ id, payload }) => vehicleSizesApi.update(id, payload), onSuccess: invalidate });
}

export function useDeleteVehicleSize() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: vehicleSizesApi.remove, onSuccess: invalidate });
}
