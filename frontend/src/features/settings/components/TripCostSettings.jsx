import { useSnackbar } from 'notistack';
import { useTripCostSettings, useUpdateTripCostSettings } from '../hooks/useTripCostSettings';
import { useAuth } from '../../../context/AuthContext';

const OPTIONS = [
  {
    value: 'actual',
    title: 'Actual mileage',
    description: 'The distance the driver recorded across the stops. Best when drivers record mileage reliably.',
  },
  {
    value: 'odometer',
    title: 'Final odometer',
    description: 'Final meter reading minus the starting reading. Falls back to actual mileage if a reading is missing.',
  },
];

/**
 * Settings -> Trip Cost. Every completed trip stores BOTH an actual-mileage
 * cost and a final-odometer cost; this picks which one is the official total.
 */
export default function TripCostSettings() {
  const { hasPermission } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const { data, isLoading } = useTripCostSettings();
  const update = useUpdateTripCostSettings();
  const canEdit = hasPermission('vehicles:update');
  const current = data?.officialBasis;

  const choose = async (value) => {
    if (!canEdit || value === current || update.isPending) return;
    try {
      const res = await update.mutateAsync({ officialBasis: value });
      enqueueSnackbar(
        res?.tripsUpdated ? `Trip cost basis updated. ${res.tripsUpdated} completed trip(s) re-priced.` : 'Trip cost basis updated',
        { variant: 'success' }
      );
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Failed to update setting', { variant: 'error' });
    }
  };

  return (
    <section>
      <div style={{ marginBottom: 16 }}>
        <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: 'var(--t1)' }}>Trip Cost</h2>
        <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--t3)' }}>
          A trip's cost is its distance × the vehicle's cost per km. Completed trips keep both the actual-mileage cost and the
          final-odometer cost; choose which one counts as the official total.
        </p>
      </div>

      <div role="radiogroup" aria-label="Official trip cost basis" style={{ display: 'grid', gap: 12, maxWidth: 640 }}>
        {OPTIONS.map((o) => {
          const selected = current === o.value;
          return (
            <label
              key={o.value}
              className="card"
              style={{
                display: 'flex',
                gap: 12,
                alignItems: 'flex-start',
                padding: '14px 16px',
                position: 'relative',
                cursor: canEdit ? 'pointer' : 'default',
                borderColor: selected ? 'var(--navy)' : undefined,
                background: selected ? 'var(--navy-muted)' : undefined,
                boxShadow: selected ? '0 0 0 1px var(--navy)' : undefined,
                opacity: isLoading ? 0.6 : 1,
              }}
            >
              {/* The native radio stays for keyboard / screen-reader use but is visually replaced: the page's
                  global form styles leave a bare radio invisible, so nothing showed which option was active. */}
              <input
                type="radio"
                name="trip-cost-basis"
                value={o.value}
                checked={selected}
                disabled={!canEdit || isLoading || update.isPending}
                onChange={() => choose(o.value)}
                style={{ position: 'absolute', opacity: 0, width: 0, height: 0 }}
              />
              <span
                aria-hidden="true"
                style={{
                  width: 20,
                  height: 20,
                  flexShrink: 0,
                  marginTop: 1,
                  borderRadius: '50%',
                  border: `2px solid ${selected ? 'var(--navy)' : 'var(--border-strong)'}`,
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                {selected && <span style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--navy)' }} />}
              </span>
              <span style={{ flex: 1 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, color: 'var(--t1)' }}>
                  {o.title}
                  {selected && <span className="badge badge-success">Current</span>}
                </span>
                <span style={{ display: 'block', fontSize: '0.85rem', color: 'var(--t3)' }}>{o.description}</span>
              </span>
            </label>
          );
        })}
      </div>

      <p style={{ margin: '14px 0 0', fontSize: '0.8rem', color: 'var(--t3)', maxWidth: 640 }}>
        Changing this updates the official total on every completed trip, past and future. Both costs stay stored on each trip.
        {!canEdit && ' You have view-only access.'}
      </p>
    </section>
  );
}
