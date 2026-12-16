import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { vehiclesApi } from '../api/vehiclesApi';

export function useVehiclesList(params) {
  return useQuery({
    queryKey: ['vehicles', params],
    queryFn: () => vehiclesApi.list(params),
    keepPreviousData: true,
  });
}

export function useActiveVehicles() {
  return useQuery({
    queryKey: ['vehicles', 'active'],
    queryFn: vehiclesApi.listActive,
    staleTime: 60_000,
  });
}

// Distinct vehicle types already in the catalog (suggestions for the form).
export function useVehicleTypes() {
  return useQuery({
    queryKey: ['vehicles', 'types'],
    queryFn: vehiclesApi.listTypes,
    staleTime: 60_000,
  });
}

export function useCreateVehicle() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: vehiclesApi.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vehicles'] }),
  });
}

export function useUpdateVehicle() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => vehiclesApi.update(id, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vehicles'] }),
  });
}

export function useDeleteVehicle() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: vehiclesApi.remove,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vehicles'] }),
  });
}
