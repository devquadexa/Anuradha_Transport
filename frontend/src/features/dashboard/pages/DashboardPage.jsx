import { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useTripsList } from '../../trips/hooks/useTrips';
import { useCustomersList } from '../../customers/hooks/useCustomers';
import { useDriversList } from '../../drivers/hooks/useDrivers';
import {
  useTripsCount,
  useMilesTotal,
  useAvailableDriversCount,
  useActiveTripsCount,
  useCompletedTripsCount,
  useEmergencyStopsCount,
  useDeliveryLocationsCount,
} from '../hooks/useDashboardMetrics';
import './DashboardPage.css';

const FONT = "'Instrument Sans', system-ui, sans-serif";
const SERIF = "'Instrument Serif', Georgia, serif";

const STATUS_BADGE = {
  pending:     { bg: 'var(--warning-bg)', color: 'var(--warning-text)' },
  assigned:    { bg: 'var(--info-bg)', color: 'var(--info-text)' },
  in_progress: { bg: 'var(--navy-muted)', color: 'var(--navy)' },
  in_transit:  { bg: 'var(--navy-muted)', color: 'var(--navy)' },
  completed:   { bg: 'var(--success-bg)', color: 'var(--success-text)' },
  delivered:   { bg: 'var(--success-bg)', color: 'var(--success-text)' },
  cancelled:   { bg: 'var(--error-bg)', color: 'var(--error-text)' },
};

function formatDate(d) {
  return d.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

/* ── KPI Card ── */
function KpiCard({ label, value, subtitle, icon, loading }) {
  return (
    <div className="dp-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <span style={S.kicker}>{label}</span>
        <span style={S.iconChip}>{icon}</span>
      </div>
      <div style={S.kpiNum}>{loading ? '…' : value}</div>
      <div style={S.kpiSub}>{subtitle}</div>
    </div>
  );
}

/* ── Progress row ── */
function ProgressRow({ label, value, pct }) {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--t2)', marginBottom: 8 }}>
        <span>{label}</span><strong>{value}</strong>
      </div>
      <div style={S.barTrack}>
        <div style={{ ...S.barFill, width: `${Math.min(pct, 100)}%` }} />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [period, setPeriod] = useState('week');

  // Per-card period selections (kept for hook compatibility)
  const [tripsPeriod] = useState('week');
  const [milesPeriod] = useState('week');
  const [activePeriod] = useState('week');
  const [completedPeriod] = useState('week');
  const [emergencyPeriod] = useState('week');
  const [locationsPeriod] = useState('month');

  const tripsCount        = useTripsCount(tripsPeriod);
  const milesTotal        = useMilesTotal(milesPeriod);
  const availableDrivers  = useAvailableDriversCount();
  const activeTrips       = useActiveTripsCount(activePeriod);
  const completedToday    = useCompletedTripsCount(completedPeriod);
  const emergencyStops    = useEmergencyStopsCount(emergencyPeriod);
  const deliveryLocations = useDeliveryLocationsCount(locationsPeriod);

  const { data: tripsData,   isLoading: tripsLoading }   = useTripsList({ page: 1, pageSize: 5 });
  const { data: customersData }                           = useCustomersList({ page: 1, pageSize: 1, status: 'active' });
  const { data: driversData }                             = useDriversList({ page: 1, pageSize: 1, status: 'active' });
  const { data: pendingTripsData }                        = useTripsList({ page: 1, pageSize: 1, status: 'pending' });

  const totalTrips     = tripsData?.meta?.total      ?? 0;
  const totalCustomers = customersData?.meta?.total  ?? 0;
  const totalDrivers   = driversData?.meta?.total    ?? 0;
  const pendingTrips   = pendingTripsData?.meta?.total ?? 0;
  const trips          = tripsData?.data || [];

  const assignedTrips = Math.max(totalTrips - pendingTrips, 0);
  const assignedPct   = totalTrips > 0 ? Math.round((assignedTrips / totalTrips) * 100) : 0;
  const pendingPct    = totalTrips > 0 ? Math.round((pendingTrips  / totalTrips) * 100) : 0;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const periodLabel = period === 'week' ? 'This week' : 'This month';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* Greeting */}
      <section className="dp-greeting" style={S.greeting}>
        <div>
          <p style={S.dateStr}>{formatDate(new Date())}</p>
          <h1 style={S.h1}>
            {greeting},{' '}
            <em style={{ fontStyle: 'italic', color: 'var(--navy)' }}>{user?.firstName || 'System'}.</em>
          </h1>
          <p style={S.greetingSub}>Here's what's happening across your transport operations today.</p>
        </div>
        <div className="dp-actions" style={S.actions}>
          <div style={S.segControl}>
            <button
              type="button"
              className={`dp-seg-btn${period === 'week' ? ' active' : ''}`}
              onClick={() => setPeriod('week')}
            >
              This week
            </button>
            <button
              type="button"
              className={`dp-seg-btn${period === 'month' ? ' active' : ''}`}
              onClick={() => setPeriod('month')}
            >
              This month
            </button>
          </div>
          <button type="button" className="dp-btn-secondary">
            <ExportIcon /> Export
          </button>
          <button type="button" className="dp-btn-primary">
            <PlusIcon /> New trip
          </button>
        </div>
      </section>

      {/* KPI Row 1 */}
      <section className="dp-kpi-grid" style={S.kpiGrid}>
        <KpiCard
          label="Trips"
          value={tripsCount.data ?? 0}
          subtitle={periodLabel}
          icon={<TruckIcon />}
          loading={tripsCount.isLoading}
        />
        <KpiCard
          label="Distance"
          value={`${(milesTotal.data ?? 0).toLocaleString()} km`}
          subtitle={`${periodLabel} · GPS`}
          icon={<WaveIcon />}
          loading={milesTotal.isLoading}
        />
        <KpiCard
          label="Available drivers"
          value={availableDrivers.data ?? 0}
          subtitle="Not on a trip"
          icon={<DriverIcon />}
          loading={availableDrivers.isLoading}
        />
        <KpiCard
          label="Active trips"
          value={activeTrips.data ?? 0}
          subtitle="In progress now"
          icon={<RadarIcon />}
          loading={activeTrips.isLoading}
        />
      </section>

      {/* KPI Row 2 */}
      <section className="dp-kpi-grid" style={S.kpiGrid}>
        <KpiCard
          label="Completed trips"
          value={completedToday.data ?? 0}
          subtitle={periodLabel}
          icon={<CheckCircleIcon />}
          loading={completedToday.isLoading}
        />
        <KpiCard
          label="Emergency stops"
          value={emergencyStops.data ?? 0}
          subtitle={periodLabel}
          icon={<AlertIcon />}
          loading={emergencyStops.isLoading}
        />
        <KpiCard
          label="Delivery locations"
          value={deliveryLocations.data ?? 0}
          subtitle="This month"
          icon={<PinIcon />}
          loading={deliveryLocations.isLoading}
        />
        <KpiCard
          label="Pending trips"
          value={pendingTrips}
          subtitle="Awaiting assignment"
          icon={<ClockIcon />}
        />
      </section>

      {/* Bottom */}
      <section className="dp-bottom-grid" style={S.bottomGrid}>
        {/* Recent trips */}
        <div className="dp-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={S.tableHeader}>
            <h2 style={S.cardTitle}>Recent trips</h2>
            <a href="/trips" className="dp-view-link">View all trips</a>
          </div>
          <div style={S.colHeaders}>
            <span>Trip ID</span><span>Route</span><span>Driver</span><span>Status</span>
          </div>
          {tripsLoading ? (
            <div style={S.emptyState}>Loading…</div>
          ) : trips.length === 0 ? (
            <div style={S.emptyState}>
              <TruckIcon size={34} stroke="var(--t4)" />
              <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--t2)', marginTop: 10 }}>No trips yet</div>
              <div style={{ fontSize: 13, color: 'var(--t3)' }}>Trips you create will appear here as they are scheduled.</div>
            </div>
          ) : (
            <div>
              {trips.map((trip) => {
                const badge = STATUS_BADGE[trip.status] || { bg: 'var(--surface-muted)', color: 'var(--t2)' };
                return (
                  <div key={trip.id} style={S.tableRow}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--t1)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{trip.tripNumber}</span>
                    <span style={{ fontSize: 13, color: 'var(--t2)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{trip.origin} → {trip.destination}</span>
                    <span style={{ fontSize: 13, color: 'var(--t2)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{trip.driverName || '—'}</span>
                    <span style={{ ...S.statusBadge, background: badge.bg, color: badge.color }}>
                      {trip.status?.replace('_', ' ')}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Trip overview */}
          <div className="dp-card">
            <h2 style={{ ...S.cardTitle, marginBottom: 16 }}>Trip overview</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <ProgressRow label="Assigned / in progress" value={assignedTrips} pct={assignedPct} />
              <ProgressRow label="Pending assignment"      value={pendingTrips}  pct={pendingPct}  />
              <ProgressRow label="Total drivers"           value={totalDrivers}  pct={totalDrivers > 0 ? 100 : 0} />
              <ProgressRow label="Total customers"         value={totalCustomers.toLocaleString()} pct={totalCustomers > 0 ? 100 : 0} />
            </div>
          </div>

          {/* Cargo status */}
          <div className="dp-card">
            <h2 style={{ ...S.cardTitle, marginBottom: 14 }}>Cargo status</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[
                { label: 'Booked',     color: 'var(--navy)', value: 0 },
                { label: 'In transit', color: '#3B5BDB', value: 0 },
                { label: 'Delivered',  color: '#7DA2E8', value: 0 },
                { label: 'Delayed',    color: 'var(--border-strong)', value: 0 },
              ].map(({ label, color, value }) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, color: 'var(--t2)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <i style={{ width: 8, height: 8, borderRadius: '50%', background: color, display: 'inline-block' }} />
                    {label}
                  </span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ── Styles ── */
const S = {
  greeting: {
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 24,
    flexWrap: 'wrap',
  },
  dateStr: {
    margin: '0 0 6px',
    fontSize: 13,
    fontWeight: 600,
    color: 'var(--t2)',
    letterSpacing: '0.2px',
    fontFamily: FONT,
  },
  h1: {
    margin: 0,
    fontFamily: SERIF,
    fontWeight: 400,
    fontSize: 44,
    lineHeight: 1.05,
    letterSpacing: '-1px',
    color: 'var(--t1)',
  },
  greetingSub: {
    margin: '10px 0 0',
    fontSize: 15,
    color: 'var(--t2)',
    fontFamily: FONT,
  },
  actions: {
    display: 'flex',
    gap: 10,
    alignItems: 'center',
  },
  segControl: {
    display: 'inline-flex',
    background: 'var(--surface-muted)',
    borderRadius: 10,
    padding: 4,
    height: 40,
    boxSizing: 'border-box',
  },
  kpiGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
    gap: 16,
  },
  kicker: {
    fontSize: 12,
    fontWeight: 600,
    color: 'var(--t2)',
    letterSpacing: '0.2px',
    fontFamily: FONT,
  },
  iconChip: {
    width: 40,
    height: 40,
    borderRadius: 10,
    background: 'var(--navy-muted)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--navy)',
    flexShrink: 0,
  },
  kpiNum: {
    fontSize: 34,
    fontWeight: 700,
    letterSpacing: '-0.8px',
    lineHeight: 1.1,
    color: 'var(--t1)',
    marginTop: 12,
    fontFamily: FONT,
  },
  kpiSub: {
    fontSize: 13,
    color: 'var(--t3)',
    marginTop: 6,
    fontFamily: FONT,
  },
  bottomGrid: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)',
    gap: 16,
    alignItems: 'start',
  },
  tableHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '18px 22px',
    borderBottom: '1px solid var(--border)',
  },
  cardTitle: {
    margin: 0,
    fontSize: 16,
    fontWeight: 600,
    color: 'var(--t1)',
    fontFamily: FONT,
  },
  colHeaders: {
    display: 'grid',
    gridTemplateColumns: '1.1fr 1.6fr 1.2fr 1fr',
    padding: '10px 22px',
    fontSize: 12,
    fontWeight: 600,
    color: 'var(--t3)',
    background: 'var(--surface-subtle)',
    borderBottom: '1px solid var(--border)',
    fontFamily: FONT,
  },
  tableRow: {
    display: 'grid',
    gridTemplateColumns: '1.1fr 1.6fr 1.2fr 1fr',
    padding: '12px 22px',
    borderBottom: '1px solid var(--surface-muted)',
    alignItems: 'center',
  },
  statusBadge: {
    display: 'inline-block',
    padding: '3px 10px',
    borderRadius: 999,
    fontSize: 12,
    fontWeight: 600,
    textTransform: 'capitalize',
  },
  emptyState: {
    padding: '44px 22px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 4,
    color: 'var(--t3)',
    textAlign: 'center',
    fontFamily: FONT,
  },
  barTrack: {
    height: 6,
    borderRadius: 3,
    background: 'var(--surface-muted)',
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    background: 'var(--navy)',
    borderRadius: 3,
    transition: 'width 0.4s ease',
  },
};

/* ── Icons ── */
function TruckIcon({ size = 18, stroke = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 6h11v10H3z" /><path d="M14 10h4l3 3v3h-7" />
      <circle cx="7" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" />
    </svg>
  );
}
function WaveIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 17l4-4 4 4 4-6 6 5" />
    </svg>
  );
}
function DriverIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <circle cx="10" cy="8" r="4" /><path d="M3 21c0-3.9 3.1-6 7-6s7 2.1 7 6" />
    </svg>
  );
}
function RadarIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="2.5" />
    </svg>
  );
}
function CheckCircleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" /><path d="M8 12l3 3 5-6" />
    </svg>
  );
}
function AlertIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l10 18H2z" /><path d="M12 10v4M12 17.5v.5" strokeLinecap="round" />
    </svg>
  );
}
function PinIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 21s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.7-6 10-6 10z" />
      <circle cx="12" cy="11" r="2" />
    </svg>
  );
}
function ClockIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2M9 2h6" />
    </svg>
  );
}
function PlusIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}
function ExportIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
    </svg>
  );
}
