import { Box, Chip, Paper, Stack, Typography } from '@mui/material';

const money = new Intl.NumberFormat('en-LK', { style: 'currency', currency: 'LKR', minimumFractionDigits: 2 });
const fmtMoney = (v) => (v == null ? '—' : money.format(v));
const fmtKm = (v) => (v == null ? '—' : `${Number(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} km`);

const BASIS_LABEL = { actual: 'actual mileage', odometer: 'final odometer' };

/**
 * Cost breakdown for a trip. The API only sends cost fields to fleet managers,
 * so this renders nothing for drivers (or for trips without a vehicle rate).
 *
 * Before completion: the estimate from the shortest route.
 * After completion: actual-mileage and odometer figures side by side, with the
 * official total (chosen in Settings) highlighted.
 */
export default function TripCostCard({ trip }) {
  if (!trip || trip.costPerKm == null) return null;

  const completed = trip.status === 'completed' && trip.totalCost != null;
  const rows = [
    { key: 'estimated', label: 'Estimated (shortest route)', km: trip.estimatedDistanceKm, cost: trip.estimatedCost },
    ...(trip.status === 'completed'
      ? [
          { key: 'actual', label: 'Actual mileage', km: trip.actualDistanceKm, cost: trip.actualCost },
          { key: 'odometer', label: 'Final odometer', km: trip.odometerDistanceKm, cost: trip.odometerCost },
        ]
      : []),
  ];

  return (
    <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1.25 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Trip cost</Typography>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>{fmtMoney(trip.costPerKm)} / km</Typography>
      </Stack>

      <Box sx={{ mb: 1.5 }}>
        <Typography sx={{ fontSize: 26, fontWeight: 800, lineHeight: 1.2 }}>
          {fmtMoney(completed ? trip.totalCost : trip.estimatedCost)}
        </Typography>
        {completed ? (
          <Chip size="small" color="primary" variant="outlined" label={`Based on ${BASIS_LABEL[trip.costBasis] || 'actual mileage'}`} sx={{ mt: 0.5 }} />
        ) : (
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            {trip.estimatedCost == null
              ? 'No estimate yet — route distance is not available'
              : 'Estimate. The final cost is calculated when the trip completes.'}
          </Typography>
        )}
      </Box>

      <Stack spacing={0.75}>
        {rows.map((r) => {
          const official = completed && r.key === trip.costBasis;
          return (
            <Stack
              key={r.key}
              direction="row"
              spacing={1}
              sx={{
                alignItems: 'center',
                px: 1,
                py: 0.5,
                borderRadius: 1,
                bgcolor: official ? 'action.selected' : 'transparent',
              }}
            >
              <Typography variant="body2" sx={{ flex: 1, fontWeight: official ? 700 : 400 }}>
                {r.label}
                {official ? ' ✓' : ''}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', minWidth: 90, textAlign: 'right' }}>{fmtKm(r.km)}</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, minWidth: 110, textAlign: 'right' }}>{fmtMoney(r.cost)}</Typography>
            </Stack>
          );
        })}
      </Stack>
    </Paper>
  );
}
