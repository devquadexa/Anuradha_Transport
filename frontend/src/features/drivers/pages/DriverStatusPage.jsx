import { useMemo, useState } from 'react';
import { useDriversList } from '../hooks/useDrivers';
import { useLivePositions } from '../../tracking/hooks/useLivePositions';
import { useTripsList } from '../../trips/hooks/useTrips';
import PageHeader from '../../../components/layout-elements/PageHeader';

/**
 * Admin driver-status board.
 * Operational status combines the driver list, in-progress trips, and the live GPS feed.
 */

const STATUS_META = {
  available: { label: 'Available', dot: '#16A34A', tint: 'rgba(22,163,74,0.10)' },
  on_trip:   { label: 'On Trip',  dot: '#0EA5E9', tint: 'rgba(14,165,233,0.10)' },
  emergency: { label: 'Emergency Stop', dot: '#DC2626', tint: 'rgba(220,38,38,0.10)' },
  off_duty:  { label: 'Off Duty', dot: '#94A3B8', tint: 'rgba(148,163,184,0.12)' },
};

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'available', label: 'Available' },
  { key: 'on_trip', label: 'On Trip' },
  { key: 'emergency', label: 'Emergency' },
  { key: 'off_duty', label: 'Off Duty' },
];

function timeAgo(dateStr) {
  if (!dateStr) return 'no data';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m ago`;
}

export default function DriverStatusPage() {
  const [filter, setFilter] = useState('all');

  const { data: driversData, isLoading: driversLoading } = useDriversList({ page: 1, pageSize: 100 });
  const { data: livePositions = [], isLoading: liveLoading, dataUpdatedAt } = useLivePositions();
  const { data: activeTripsData, isLoading: tripsLoading } = useTripsList({ page: 1, pageSize: 100, status: 'in_progress' });

  const drivers = driversData?.data || [];
  const activeTrips = activeTripsData?.data || [];

  const liveByDriver = useMemo(() => {
    const map = new Map();
    (livePositions || []).forEach((p) => { if (p.driver?.id != null) map.set(p.driver.id, p); });
    return map;
  }, [livePositions]);

  const tripByDriver = useMemo(() => {
    const map = new Map();
    activeTrips.forEach((t) => { if (t.driverId != null) map.set(t.driverId, t); });
    return map;
  }, [activeTrips]);

  const rows = useMemo(() => drivers.map((driver) => {
    const live = liveByDriver.get(driver.id);
    const activeTrip = tripByDriver.get(driver.id);
    let status = 'available';
    if (activeTrip) status = activeTrip.emergencyStop ? 'emergency' : 'on_trip';
    else if (driver.status !== 'active') status = 'off_duty';
    return { driver, live, activeTrip, status };
  }), [drivers, liveByDriver, tripByDriver]);

  const counts = useMemo(() => {
    const c = { available: 0, on_trip: 0, emergency: 0, off_duty: 0 };
    rows.forEach((r) => { c[r.status] += 1; });
    return c;
  }, [rows]);

  const visibleRows = filter === 'all' ? rows : rows.filter((r) => r.status === filter);
  const loading = driversLoading || liveLoading || tripsLoading;

  return (
    <div className="page">
      <PageHeader
        icon={<BadgeIcon size={22} />}
        title="Driver Status"
        description="Live operational status of every driver, derived from trips and GPS."
        actions={
          <span className="badge badge-info" style={{ fontSize: '0.8em', fontWeight: 500 }}>
            <LiveIcon />
            {dataUpdatedAt ? `Updated ${timeAgo(new Date(dataUpdatedAt).toISOString())}` : 'Live'}
          </span>
        }
      />

      {/* Summary count cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 14 }}>
        {['available', 'on_trip', 'emergency', 'off_duty'].map((key) => {
          const meta = STATUS_META[key];
          return (
            <button
              key={key}
              type="button"
              className="card"
              onClick={() => setFilter(filter === key ? 'all' : key)}
              style={{
                padding: '18px 20px', textAlign: 'left', cursor: 'pointer', border: '1px solid',
                borderColor: filter === key ? meta.dot : 'var(--border)',
                outline: filter === key ? `2px solid ${meta.dot}` : 'none',
                transition: 'all 0.15s',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <span style={{ fontSize: '0.8em', fontWeight: 600, color: 'var(--t3)' }}>{meta.label}</span>
                <span style={{ width: 11, height: 11, borderRadius: '50%', background: meta.dot, flexShrink: 0 }} />
              </div>
              <p style={{ margin: 0, fontSize: '1.9em', fontWeight: 800, color: 'var(--t1)' }}>
                {loading ? '—' : counts[key]}
              </p>
            </button>
          );
        })}
      </div>

      {/* Filter chips */}
      <div className="filter-chips" style={{ marginBottom: 0 }}>
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            className={`filter-chip${filter === f.key ? ' active' : ''}`}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Driver cards grid */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '48px 0' }}>
          <div className="dt-spinner" role="status" aria-label="Loading" />
        </div>
      ) : visibleRows.length === 0 ? (
        <div style={{ textAlign: 'center', color: 'var(--t3)', padding: '48px 0' }}>No drivers in this status.</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
          {visibleRows.map(({ driver, live, activeTrip, status }) => (
            <DriverStatusCard key={driver.id} driver={driver} live={live} activeTrip={activeTrip} status={status} />
          ))}
        </div>
      )}

      {/* Trips in progress table */}
      <TripWiseTable rows={rows.filter((r) => r.activeTrip)} loading={loading} />
    </div>
  );
}

function DriverStatusCard({ driver, live, activeTrip, status }) {
  const meta = STATUS_META[status];
  const initials = `${driver.firstName?.[0] || ''}${driver.lastName?.[0] || ''}`.toUpperCase();

  return (
    <div
      className="card"
      style={{ padding: '18px 18px 18px 22px', borderLeft: `4px solid ${meta.dot}` }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{
            width: 42, height: 42, borderRadius: '50%', flexShrink: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: meta.dot, color: '#fff', fontWeight: 700, fontSize: '0.88em',
          }}>
            {initials || '—'}
          </span>
          <div>
            <div style={{ fontWeight: 700, color: 'var(--t1)', fontSize: '0.95em' }}>
              {driver.firstName} {driver.lastName}
            </div>
            <div style={{ fontSize: '0.78em', color: 'var(--t4)' }}>
              {driver.vehicleNumber || 'No vehicle'} · {driver.phone || '—'}
            </div>
          </div>
        </div>
        <span
          style={{
            flexShrink: 0, padding: '3px 10px', borderRadius: 999,
            background: meta.tint, color: meta.dot,
            fontSize: '0.78em', fontWeight: 700,
          }}
        >
          {meta.label}
        </span>
      </div>

      {/* Detail */}
      {activeTrip ? (
        <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border)', fontSize: '0.82em', display: 'flex', flexDirection: 'column', gap: 5 }}>
          {[
            ['Trip', activeTrip.tripNumber],
            ['Route', `${activeTrip.origin} → ${activeTrip.destination}`],
            ['Speed', live?.position?.speed != null ? `${live.position.speed.toFixed(0)} km/h` : '—'],
            ['Last GPS', timeAgo(live?.position?.recordedAt)],
          ].map(([label, value]) => (
            <div key={label} style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ color: 'var(--t4)' }}>{label}</span>
              <span style={{ fontWeight: 600, color: 'var(--t1)', textAlign: 'right', maxWidth: '65%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{value}</span>
            </div>
          ))}
          {status === 'emergency' && (
            <div style={{ marginTop: 6, padding: '6px 10px', borderRadius: 8, background: 'var(--error-bg)', color: 'var(--error-text)', fontSize: '0.95em' }}>
              🛑 Emergency stop{activeTrip.emergencyStopAt ? ` · ${timeAgo(activeTrip.emergencyStopAt)}` : ''}
              {activeTrip.emergencyStopReason ? ` — ${activeTrip.emergencyStopReason}` : ''}
            </div>
          )}
        </div>
      ) : (
        <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border)', fontSize: '0.82em', color: 'var(--t4)' }}>
          {status === 'off_duty' ? `Off duty (${String(driver.status).replace('_', ' ')})` : 'No active trip — available for assignment.'}
        </div>
      )}
    </div>
  );
}

function TripWiseTable({ rows, loading }) {
  return (
    <div className="card" style={{ overflow: 'hidden', marginTop: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: '1px solid var(--border)' }}>
        <h3 style={{ margin: 0, fontWeight: 700, fontSize: '0.95em', color: 'var(--t1)' }}>Trips in Progress</h3>
        <span style={{ fontSize: '0.8em', fontWeight: 600, color: 'var(--navy)' }}>{rows.length} active</span>
      </div>
      <div className="dt-table-wrap">
        <table className="dt-table">
          <thead>
            <tr>
              {['Trip', 'Driver', 'Route', 'Status', 'Speed', 'Last GPS'].map((h) => <th key={h}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--t4)', padding: '24px 0' }}>Loading…</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--t4)', padding: '24px 0' }}>No trips in progress right now.</td></tr>
            ) : rows.map(({ driver, live, activeTrip, status }) => {
              const meta = STATUS_META[status];
              return (
                <tr key={activeTrip.id}>
                  <td style={{ fontWeight: 600 }}>{activeTrip.tripNumber}</td>
                  <td>
                    {driver.firstName} {driver.lastName}
                    <span style={{ display: 'block', fontSize: '0.78em', color: 'var(--t4)' }}>{driver.vehicleNumber || 'No vehicle'}</span>
                  </td>
                  <td style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis' }}>{activeTrip.origin} → {activeTrip.destination}</td>
                  <td>
                    <span style={{ padding: '3px 10px', borderRadius: 999, background: meta.tint, color: meta.dot, fontSize: '0.78em', fontWeight: 700 }}>
                      {meta.label}
                    </span>
                  </td>
                  <td>{live?.position?.speed != null ? `${live.position.speed.toFixed(0)} km/h` : '—'}</td>
                  <td style={{ color: 'var(--t3)' }}>{live?.position?.recordedAt ? timeAgo(live.position.recordedAt) : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function BadgeIcon({ size = 16 }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 7h6M9 11h6M9 15h4"/></svg>; }
function LiveIcon() { return <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ marginRight: 4 }}><circle cx="12" cy="12" r="6"/></svg>; }
