import { useQuery } from '@tanstack/react-query';
import { tripsApi } from '../../trips/api/tripsApi';

/** Every trip scheduled inside [dateFrom, dateTo], with its stops. */
export function useReportTrips({ dateFrom, dateTo }) {
  return useQuery({
    queryKey: ['reports', 'trips', dateFrom, dateTo],
    queryFn: () => tripsApi.listAll({ dateFrom, dateTo, sortBy: 'scheduledDate', sortOrder: 'ASC' }),
    enabled: !!dateFrom && !!dateTo,
  });
}
