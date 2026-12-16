import { useState, useMemo } from 'react';
import { useSnackbar } from 'notistack';
import PageHeader from '../../../components/layout-elements/PageHeader';
import DataTable from '../../../components/data-table/DataTable';
import MobileCard from '../../../components/data-table/MobileCard';
import TripDetailDrawer from '../components/TripDetailDrawer';
import { useTripsList, usePendingApprovals, useApproveTrip } from '../hooks/useTrips';
import { useActiveDrivers } from '../../drivers/hooks/useDrivers';
import { useAuth } from '../../../context/AuthContext';
import { tripsApi } from '../api/tripsApi';
import { exportTripReportsToExcel } from '../utils/tripReportExcel';

const APPROVAL_COLORS = { pending: 'warning', approved: 'success', rejected: 'error' };

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function monthLabelFromValue(value) {
  if (!value) return 'All Months';
  const [y, m] = value.split('-').map(Number);
  return `${MONTH_NAMES[m - 1]} ${y}`;
}

function monthToRange(value) {
  if (!value) return { dateFrom: undefined, dateTo: undefined };
  const [y, m] = value.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const last = new Date(y, m, 0);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return { dateFrom: iso(first), dateTo: iso(last) };
}

function getMileageDiffColor(driverMileage, gpsMileage) {
  if (driverMileage == null || gpsMileage == null) return 'default';
  const diff = Math.abs(driverMileage - gpsMileage);
  const pct = gpsMileage > 0 ? (diff / gpsMileage) * 100 : 0;
  if (pct <= 5) return 'success';
  if (pct <= 15) return 'warning';
  return 'error';
}

function getMileageDiffLabel(driverMileage, gpsMileage) {
  if (driverMileage == null || gpsMileage == null) return '—';
  const diff = (driverMileage - gpsMileage).toFixed(1);
  return diff > 0 ? `+${diff} km` : `${diff} km`;
}

export default function BusinessTripsPage() {
  const { user, hasPermission } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const isDriver = user?.role === 'DRIVER';
  const canApprove = hasPermission('trips:update') && !isDriver;

  const [tab, setTab] = useState(0);

  // Completed trips state
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('completedAt');
  const [sortOrder, setSortOrder] = useState('DESC');
  const [viewingTrip, setViewingTrip] = useState(null);
  const currentMonth = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }, []);
  const [month, setMonth] = useState(currentMonth);
  const [rangeFrom, setRangeFrom] = useState('');
  const [rangeTo, setRangeTo] = useState('');
  const [driverId, setDriverId] = useState('');
  const [exporting, setExporting] = useState(false);
  const { data: activeDrivers = [] } = useActiveDrivers();
  const useRange = !!(rangeFrom || rangeTo);

  // Approvals state
  const [appPage, setAppPage] = useState(1);
  const [appPageSize, setAppPageSize] = useState(20);
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [expandedStop, setExpandedStop] = useState(null);

  // Data
  const monthRange = monthToRange(month);
  const dateFrom = useRange ? (rangeFrom || undefined) : monthRange.dateFrom;
  const dateTo = useRange ? (rangeTo || undefined) : monthRange.dateTo;
  const completedParams = {
    page, pageSize, search: search || undefined, status: 'completed',
    sortBy, sortOrder, dateFrom, dateTo, driverId: driverId || undefined,
  };
  const { data: completedData, isLoading: completedLoading } = useTripsList(completedParams);
  const { data: approvalsData, isLoading: approvalsLoading } = usePendingApprovals({ page: appPage, pageSize: appPageSize });
  const approveTrip = useApproveTrip();
  const pendingCount = approvalsData?.meta?.total || 0;

  const handleSortChange = (field) => {
    if (sortBy === field) setSortOrder((prev) => (prev === 'ASC' ? 'DESC' : 'ASC'));
    else { setSortBy(field); setSortOrder('ASC'); }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const monthLabel = useRange ? `${rangeFrom || '...'}_to_${rangeTo || '...'}` : monthLabelFromValue(month);
      const trips = await tripsApi.listAll({
        status: 'completed', search: search || undefined,
        sortBy: 'completedAt', sortOrder: 'ASC', dateFrom, dateTo, driverId: driverId || undefined,
      });
      if (!trips.length) { enqueueSnackbar('No completed trips found for the selected period.', { variant: 'info' }); return; }
      await exportTripReportsToExcel(trips, { monthLabel });
      enqueueSnackbar(`Exported ${trips.length} trip(s) to Excel.`, { variant: 'success' });
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || err.message || 'Failed to export', { variant: 'error' });
    } finally { setExporting(false); }
  };

  const handleApprove = async (tripId) => {
    try {
      await approveTrip.mutateAsync({ id: tripId, payload: { approved: true } });
      enqueueSnackbar('Trip approved', { variant: 'success' });
      if (selectedTrip?.id === tripId) setSelectedTrip(null);
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Failed to approve', { variant: 'error' });
    }
  };

  const handleReject = async () => {
    if (!rejectTarget) return;
    try {
      await approveTrip.mutateAsync({ id: rejectTarget.id, payload: { approved: false, rejectionReason: rejectionReason || null } });
      enqueueSnackbar('Trip rejected', { variant: 'success' });
      setRejectDialogOpen(false); setRejectTarget(null); setRejectionReason('');
      if (selectedTrip?.id === rejectTarget.id) setSelectedTrip(null);
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Failed to reject', { variant: 'error' });
    }
  };

  // Completed trips columns
  const completedColumns = [
    { field: 'tripNumber', headerName: 'Trip #', sortable: true, render: (row) => <span style={{ fontWeight: 700 }}>{row.tripNumber}</span> },
    { field: 'route', headerName: 'Route', render: (row) => <span>{row.origin} → {row.destination}</span> },
    ...(!isDriver ? [{ field: 'driver', headerName: 'Driver', render: (row) => row.driver ? `${row.driver.firstName} ${row.driver.lastName}` : '—' }] : []),
    { field: 'completedAt', headerName: 'Completed', sortable: true, render: (row) => row.completedAt ? new Date(row.completedAt).toLocaleDateString() : '—' },
    { field: 'approvalStatus', headerName: 'Approval', render: (row) => row.approvalStatus ? <span className={`badge badge-${APPROVAL_COLORS[row.approvalStatus]}`}>{row.approvalStatus}</span> : '—' },
    { field: 'totalMileage', headerName: 'Total KM', render: (row) => { const t = (row.stops || []).reduce((s, st) => s + (st.driverMileage || 0), 0); return t > 0 ? `${t.toFixed(1)} km` : '—'; } },
    { field: 'actions', headerName: '', render: (row) => <button type="button" className="btn-icon sm" onClick={() => setViewingTrip(row)} title="View"><EyeIcon /></button> },
  ];

  // Approval columns
  const approvalColumns = [
    { field: 'tripNumber', headerName: 'Trip #', render: (row) => <span style={{ fontWeight: 700 }}>{row.tripNumber}</span> },
    { field: 'route', headerName: 'Route', render: (row) => <span>{row.origin} → {row.destination}</span> },
    { field: 'driver', headerName: 'Driver', render: (row) => row.driver ? `${row.driver.firstName} ${row.driver.lastName}` : '—' },
    { field: 'completedAt', headerName: 'Completed', render: (row) => row.completedAt ? new Date(row.completedAt).toLocaleDateString() : '—' },
    {
      field: 'actions', headerName: '',
      render: (row) => (
        <div style={{ display: 'flex', gap: 4 }}>
          <button type="button" className="btn-icon sm" onClick={() => setSelectedTrip(row)} title="Review"><EyeIcon /></button>
          <button type="button" className="btn-icon sm" style={{ color: 'var(--success)' }} onClick={() => handleApprove(row.id)} disabled={approveTrip.isPending} title="Approve"><CheckIcon /></button>
          <button type="button" className="btn-icon sm danger" onClick={() => { setRejectTarget(row); setRejectDialogOpen(true); }} title="Reject"><XIcon /></button>
        </div>
      ),
    },
  ];

  const renderCompletedCard = (row) => {
    const totalKm = (row.stops || []).reduce((s, st) => s + (st.driverMileage || 0), 0);
    return (
      <MobileCard
        accent={APPROVAL_COLORS[row.approvalStatus]}
        icon={<TruckIcon />}
        title={row.tripNumber}
        badge={row.approvalStatus && <span className={`badge badge-${APPROVAL_COLORS[row.approvalStatus]}`}>{row.approvalStatus}</span>}
        lines={[
          { icon: <RouteIcon />, content: `${row.origin} → ${row.destination}` },
          !isDriver && row.driver && { icon: <PersonIcon />, content: `${row.driver.firstName} ${row.driver.lastName}` },
          row.completedAt && { icon: <CalIcon />, content: new Date(row.completedAt).toLocaleDateString() },
          totalKm > 0 && { icon: <SpeedIcon />, content: `${totalKm.toFixed(1)} km` },
        ]}
        actions={<button type="button" className="btn-icon sm" onClick={() => setViewingTrip(row)} title="View"><EyeIcon /></button>}
      />
    );
  };

  const renderApprovalCard = (row) => (
    <MobileCard
      accent="warning"
      icon={<TruckIcon />}
      title={row.tripNumber}
      lines={[
        { icon: <RouteIcon />, content: `${row.origin} → ${row.destination}` },
        row.driver && { icon: <PersonIcon />, content: `${row.driver.firstName} ${row.driver.lastName}` },
        row.completedAt && { icon: <CalIcon />, content: new Date(row.completedAt).toLocaleDateString() },
      ]}
      actions={
        <div style={{ display: 'flex', gap: 4 }}>
          <button type="button" className="btn-icon sm" onClick={() => setSelectedTrip(row)} title="Review"><EyeIcon /></button>
          <button type="button" className="btn-icon sm" style={{ color: 'var(--success)' }} onClick={() => handleApprove(row.id)} disabled={approveTrip.isPending} title="Approve"><CheckIcon /></button>
          <button type="button" className="btn-icon sm danger" onClick={() => { setRejectTarget(row); setRejectDialogOpen(true); }} title="Reject"><XIcon /></button>
        </div>
      }
    />
  );

  return (
    <div className="page">
      <PageHeader
        icon={<HistoryIcon size={22} />}
        title="Reports"
        description="Completed trips, mileage details, and approval management."
      />

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, borderBottom: '2px solid var(--border)', paddingBottom: 0, marginBottom: 4 }}>
        <button
          type="button"
          onClick={() => setTab(0)}
          style={{
            padding: '10px 18px', fontWeight: 600, fontSize: '0.9em', cursor: 'pointer',
            border: 'none', background: 'none', borderBottom: tab === 0 ? '2px solid var(--navy)' : '2px solid transparent',
            color: tab === 0 ? 'var(--navy)' : 'var(--t3)', marginBottom: -2,
          }}
        >
          Completed Trips
        </button>
        {canApprove && (
          <button
            type="button"
            onClick={() => setTab(1)}
            style={{
              padding: '10px 18px', fontWeight: 600, fontSize: '0.9em', cursor: 'pointer',
              border: 'none', background: 'none', borderBottom: tab === 1 ? '2px solid var(--navy)' : '2px solid transparent',
              color: tab === 1 ? 'var(--navy)' : 'var(--t3)', marginBottom: -2,
              display: 'flex', alignItems: 'center', gap: 8,
            }}
          >
            Pending Approval
            {pendingCount > 0 && <span className="badge badge-warning">{pendingCount}</span>}
          </button>
        )}
      </div>

      {/* Tab 0: Completed Trips */}
      {tab === 0 && (
        <>
          <div className="filter-row" style={{ flexWrap: 'wrap' }}>
            <div className="search-wrap" style={{ flex: '1 1 240px', maxWidth: 420 }}>
              <span className="search-icon"><SearchIcon /></span>
              <input
                className="field-input"
                type="search"
                placeholder="Search by trip number, origin or destination"
                value={search}
                onChange={(e) => { setPage(1); setSearch(e.target.value); }}
              />
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <div>
                <label style={{ fontSize: '0.78em', color: 'var(--t3)', display: 'block', marginBottom: 2 }}>Month</label>
                <input type="month" className="field-input" style={{ width: 170 }} value={month} max={currentMonth}
                  disabled={useRange} onChange={(e) => { setPage(1); setMonth(e.target.value); }} />
              </div>
              <div>
                <label style={{ fontSize: '0.78em', color: 'var(--t3)', display: 'block', marginBottom: 2 }}>From</label>
                <input type="date" className="field-input" style={{ width: 155 }} value={rangeFrom}
                  onChange={(e) => { setPage(1); setRangeFrom(e.target.value); }} />
              </div>
              <div>
                <label style={{ fontSize: '0.78em', color: 'var(--t3)', display: 'block', marginBottom: 2 }}>To</label>
                <input type="date" className="field-input" style={{ width: 155 }} value={rangeTo}
                  onChange={(e) => { setPage(1); setRangeTo(e.target.value); }} />
              </div>
              {(useRange || month !== currentMonth) && (
                <button type="button" className="btn btn-ghost" style={{ height: 44 }}
                  onClick={() => { setPage(1); setMonth(currentMonth); setRangeFrom(''); setRangeTo(''); }}>
                  Reset
                </button>
              )}
              <div>
                <label style={{ fontSize: '0.78em', color: 'var(--t3)', display: 'block', marginBottom: 2 }}>Vehicle</label>
                <select className="field-select" style={{ width: 180, height: 48 }} value={driverId}
                  onChange={(e) => { setPage(1); setDriverId(e.target.value); }}>
                  <option value="">All Vehicles</option>
                  {activeDrivers.map((d) => (
                    <option key={d.id} value={d.id}>{d.vehicleNumber || d.fullName}</option>
                  ))}
                </select>
              </div>
              <button type="button" className="btn btn-primary" onClick={handleExport} disabled={exporting} style={{ height: 48, alignSelf: 'flex-end' }}>
                {exporting ? <><span className="dt-spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />Exporting…</> : <><DownloadIcon />Export to Excel</>}
              </button>
            </div>
          </div>

          <DataTable
            columns={completedColumns}
            rows={completedData?.data || []}
            totalCount={completedData?.meta?.total || 0}
            page={page}
            pageSize={pageSize}
            sortBy={sortBy}
            sortOrder={sortOrder}
            isLoading={completedLoading}
            onPageChange={setPage}
            onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
            onSortChange={handleSortChange}
            renderMobileCard={renderCompletedCard}
            emptyMessage="No completed trips yet."
          />
          <TripDetailDrawer open={!!viewingTrip} trip={viewingTrip} onClose={() => setViewingTrip(null)} canAdvance={false} canEditStops={false} isDriver={isDriver} />
        </>
      )}

      {/* Tab 1: Pending Approvals */}
      {tab === 1 && canApprove && (
        <>
          <DataTable
            columns={approvalColumns}
            rows={approvalsData?.data || []}
            totalCount={approvalsData?.meta?.total || 0}
            page={appPage}
            pageSize={appPageSize}
            isLoading={approvalsLoading}
            onPageChange={setAppPage}
            onPageSizeChange={(size) => { setAppPageSize(size); setAppPage(1); }}
            renderMobileCard={renderApprovalCard}
            emptyMessage="No trips pending approval."
          />

          {/* Review Panel */}
          {selectedTrip && (
            <div className="card" style={{ padding: '20px 24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
                <span style={{ fontWeight: 700, fontSize: '1.05em', color: 'var(--t1)' }}>Review: {selectedTrip.tripNumber}</span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="btn btn-primary" style={{ background: 'var(--success)', borderColor: 'var(--success)' }}
                    onClick={() => handleApprove(selectedTrip.id)} disabled={approveTrip.isPending}>
                    <CheckIcon /> Approve
                  </button>
                  <button type="button" className="btn btn-danger"
                    onClick={() => { setRejectTarget(selectedTrip); setRejectDialogOpen(true); }}>
                    <XIcon /> Reject
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 16 }}>
                <div style={{ fontSize: '0.9em' }}><strong>Route:</strong> {selectedTrip.origin} → {selectedTrip.destination}</div>
                <div style={{ fontSize: '0.9em' }}><strong>Driver:</strong> {selectedTrip.driver ? `${selectedTrip.driver.firstName} ${selectedTrip.driver.lastName}` : '—'}</div>
                <div style={{ fontSize: '0.9em' }}><strong>Completed:</strong> {selectedTrip.completedAt ? new Date(selectedTrip.completedAt).toLocaleString() : '—'}</div>
              </div>

              <div style={{ height: 1, background: 'var(--border)', marginBottom: 16 }} />
              <div style={{ fontSize: '0.75em', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--t3)', marginBottom: 12 }}>Stop Mileage Comparison</div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {(selectedTrip.stops || []).map((stop) => {
                  const isExpanded = expandedStop === stop.id;
                  const diffColor = getMileageDiffColor(stop.driverMileage, stop.gpsMileage);
                  const diffBg = { success: 'var(--success-bg)', warning: 'var(--warning-bg)', error: 'var(--error-bg)', default: '#F1F5F9' }[diffColor] || '#F1F5F9';
                  const diffText = { success: 'var(--success-text)', warning: 'var(--warning-text)', error: 'var(--error-text)', default: 'var(--t2)' }[diffColor] || 'var(--t2)';
                  return (
                    <div key={stop.id} style={{ border: '1px solid var(--border)', borderRadius: 10, padding: '12px 16px', cursor: 'pointer' }}
                      onClick={() => setExpandedStop(isExpanded ? null : stop.id)}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 600, fontSize: '0.9em' }}>{stop.sequenceNo}. {stop.locationName}</span>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          {stop.driverMileage != null && stop.gpsMileage != null && (
                            <span className={`badge badge-${diffColor}`}>{getMileageDiffLabel(stop.driverMileage, stop.gpsMileage)}</span>
                          )}
                          {isExpanded ? <ChevUpIcon /> : <ChevDownIcon />}
                        </div>
                      </div>
                      {isExpanded && (
                        <div style={{ display: 'flex', gap: 10, marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border)', flexWrap: 'wrap' }}>
                          {[
                            { label: 'Driver', value: stop.driverMileage != null ? `${stop.driverMileage} km` : '—', bg: '#F8FAFC' },
                            { label: 'GPS', value: stop.gpsMileage != null ? `${stop.gpsMileage} km` : '—', bg: 'var(--success-bg)' },
                            { label: 'Diff', value: getMileageDiffLabel(stop.driverMileage, stop.gpsMileage), bg: diffBg, color: diffText },
                          ].map(({ label, value, bg, color }) => (
                            <div key={label} style={{ flex: 1, minWidth: 80, background: bg, border: '1px solid var(--border)', borderRadius: 8, padding: '10px', textAlign: 'center' }}>
                              <div style={{ fontSize: '0.75em', color: 'var(--t3)', marginBottom: 4 }}>{label}</div>
                              <div style={{ fontSize: '1.1em', fontWeight: 700, color: color || 'var(--t1)' }}>{value}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Reject Dialog */}
          {rejectDialogOpen && (
            <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) { setRejectDialogOpen(false); setRejectionReason(''); } }}>
              <div className="modal-box">
                <div className="modal-head">
                  <span className="modal-title">Reject Trip</span>
                  <button type="button" className="modal-close" onClick={() => { setRejectDialogOpen(false); setRejectionReason(''); }}>✕</button>
                </div>
                <div className="modal-divider" />
                <div className="modal-body">
                  <p style={{ marginBottom: 12, color: 'var(--t2)' }}>Provide a reason for rejecting trip <strong>{rejectTarget?.tripNumber}</strong>.</p>
                  <textarea
                    className="field-textarea"
                    rows={3}
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="e.g. Mileage discrepancy exceeds acceptable threshold"
                  />
                </div>
                <div className="modal-divider" />
                <div className="modal-foot">
                  <button type="button" className="btn btn-secondary" onClick={() => { setRejectDialogOpen(false); setRejectionReason(''); }}>Cancel</button>
                  <button type="button" className="btn btn-danger" onClick={handleReject} disabled={approveTrip.isPending}>
                    {approveTrip.isPending ? 'Rejecting…' : 'Reject Trip'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function SearchIcon()     { return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>; }
function EyeIcon()        { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>; }
function CheckIcon()      { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>; }
function XIcon()          { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>; }
function TruckIcon()      { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h11v10H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>; }
function RouteIcon()      { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/></svg>; }
function PersonIcon()     { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>; }
function CalIcon()        { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>; }
function SpeedIcon()      { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 2a10 10 0 1 0 10 10"/><path d="M12 12l3.09-7.09"/></svg>; }
function HistoryIcon({ size=16 }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>; }
function DownloadIcon()   { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>; }
function ChevDownIcon()   { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>; }
function ChevUpIcon()     { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M18 15l-6-6-6 6"/></svg>; }
