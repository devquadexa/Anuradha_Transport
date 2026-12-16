import { useState } from 'react';
import { useSnackbar } from 'notistack';
import PageHeader from '../../../components/layout-elements/PageHeader';
import DataTable from '../../../components/data-table/DataTable';
import MobileCard from '../../../components/data-table/MobileCard';
import { usePendingApprovals, useApproveTrip } from '../hooks/useTrips';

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

export default function TripApprovalsPage() {
  const { enqueueSnackbar } = useSnackbar();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [expandedStop, setExpandedStop] = useState(null);

  const params = { page, pageSize };
  const { data, isLoading } = usePendingApprovals(params);
  const approveTrip = useApproveTrip();

  const handleApprove = async (tripId) => {
    try {
      await approveTrip.mutateAsync({ id: tripId, payload: { approved: true } });
      enqueueSnackbar('Trip approved', { variant: 'success' });
      if (selectedTrip?.id === tripId) setSelectedTrip(null);
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Failed to approve trip', { variant: 'error' });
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
      enqueueSnackbar(err.response?.data?.message || 'Failed to reject trip', { variant: 'error' });
    }
  };

  const renderRowActions = (row) => (
    <div style={{ display: 'flex', gap: 4 }}>
      <button type="button" className="btn-icon sm" onClick={() => setSelectedTrip(row)} title="Review"><EyeIcon /></button>
      <button type="button" className="btn-icon sm" style={{ color: 'var(--success)' }} onClick={() => handleApprove(row.id)} disabled={approveTrip.isPending} title="Approve"><CheckIcon /></button>
      <button type="button" className="btn-icon sm danger" onClick={() => { setRejectTarget(row); setRejectDialogOpen(true); }} title="Reject"><XIcon /></button>
    </div>
  );

  const columns = [
    { field: 'tripNumber', headerName: 'Trip #', render: (row) => <span style={{ fontWeight: 700 }}>{row.tripNumber}</span> },
    { field: 'route', headerName: 'Route', render: (row) => <span>{row.origin} → {row.destination}</span> },
    { field: 'driver', headerName: 'Driver', render: (row) => row.driver ? `${row.driver.firstName} ${row.driver.lastName}` : '—' },
    { field: 'completedAt', headerName: 'Completed', render: (row) => row.completedAt ? new Date(row.completedAt).toLocaleDateString() : '—' },
    { field: 'actions', headerName: '', render: renderRowActions },
  ];

  const renderMobileCard = (row) => (
    <MobileCard
      accent="warning"
      icon={<TruckIcon />}
      title={row.tripNumber}
      lines={[
        { icon: <RouteIcon />, content: `${row.origin} → ${row.destination}` },
        row.driver && { icon: <PersonIcon />, content: `${row.driver.firstName} ${row.driver.lastName}` },
        row.completedAt && { icon: <CalIcon />, content: new Date(row.completedAt).toLocaleDateString() },
      ]}
      actions={renderRowActions(row)}
    />
  );

  return (
    <div className="page">
      <PageHeader
        icon={<GpsIcon size={22} />}
        title="Trip Approvals"
        description="Review completed trips and approve or reject them based on mileage verification."
      />

      <DataTable
        columns={columns}
        rows={data?.data || []}
        totalCount={data?.meta?.total || 0}
        page={page}
        pageSize={pageSize}
        isLoading={isLoading}
        onPageChange={setPage}
        onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
        renderMobileCard={renderMobileCard}
        emptyMessage="No trips pending approval."
      />

      {/* Trip Detail Review Panel */}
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
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontWeight: 600, fontSize: '0.9em' }}>{stop.sequenceNo}. {stop.locationName}</span>
                      <span className={`badge badge-${stop.status === 'delivered' ? 'success' : 'default'}`}>{stop.status}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      {stop.driverMileage != null && stop.gpsMileage != null && (
                        <span className={`badge badge-${diffColor}`}>{getMileageDiffLabel(stop.driverMileage, stop.gpsMileage)}</span>
                      )}
                      {isExpanded ? <ChevUpIcon /> : <ChevDownIcon />}
                    </div>
                  </div>

                  {isExpanded && (
                    <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
                      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
                        {[
                          { label: 'Driver Mileage', value: stop.driverMileage != null ? `${stop.driverMileage} km` : '—', bg: '#F8FAFC', color: 'var(--t1)' },
                          { label: 'GPS Mileage', value: stop.gpsMileage != null ? `${stop.gpsMileage} km` : '—', bg: 'var(--success-bg)', color: 'var(--success-text)' },
                          { label: 'Difference', value: getMileageDiffLabel(stop.driverMileage, stop.gpsMileage), bg: diffBg, color: diffText },
                        ].map(({ label, value, bg, color }) => (
                          <div key={label} style={{ flex: 1, minWidth: 80, background: bg, border: '1px solid var(--border)', borderRadius: 8, padding: '10px', textAlign: 'center' }}>
                            <div style={{ fontSize: '0.75em', color: 'var(--t3)', marginBottom: 4 }}>{label}</div>
                            <div style={{ fontSize: '1.1em', fontWeight: 700, color }}>{value}</div>
                          </div>
                        ))}
                      </div>
                      {stop.gpsLocationName && (
                        <div style={{ marginBottom: 10 }}>
                          <div style={{ fontSize: '0.78em', color: 'var(--t3)', marginBottom: 2 }}>GPS Location</div>
                          <div style={{ fontWeight: 500, fontSize: '0.9em' }}>{stop.gpsLocationName}</div>
                        </div>
                      )}
                      {stop.invoices?.length > 0 && (
                        <div>
                          <div style={{ fontSize: '0.78em', color: 'var(--t3)', marginBottom: 6 }}>Invoices</div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {stop.invoices.map((inv, i) => (
                              <span key={i} className="badge badge-default">{inv}</span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Rejection Reason Dialog */}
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
    </div>
  );
}

function EyeIcon()        { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>; }
function CheckIcon()      { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>; }
function XIcon()          { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>; }
function TruckIcon()      { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h11v10H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>; }
function RouteIcon()      { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/></svg>; }
function PersonIcon()     { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>; }
function CalIcon()        { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>; }
function GpsIcon({ size=16 }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3"/></svg>; }
function ChevDownIcon()   { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>; }
function ChevUpIcon()     { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M18 15l-6-6-6 6"/></svg>; }
