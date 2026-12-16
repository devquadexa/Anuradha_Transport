import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSnackbar } from 'notistack';
import PageHeader from '../../../components/layout-elements/PageHeader';
import DataTable from '../../../components/data-table/DataTable';
import ConfirmDialog from '../../../components/feedback/ConfirmDialog';
import TripFormDialog from '../components/TripFormDialog';
import AssignDriverDialog from '../components/AssignDriverDialog';
import TripDetailDrawer from '../components/TripDetailDrawer';
import TripInvoiceDialog from '../components/TripInvoiceDialog';
import DriverTripCard from '../components/DriverTripCard';
import {
  useTripsList,
  useCreateTrip,
  useUpdateTrip,
  useAssignTrip,
  useUpdateTripStatus,
  useUpdateTripDriverDetails,
  useDeleteTrip,
  useSetEmergencyStop,
  useReorderStops,
} from '../hooks/useTrips';
import { useAuth } from '../../../context/AuthContext';

const TRIP_STATUS_COLORS = {
  pending: 'default',
  assigned: 'info',
  in_progress: 'warning',
  completed: 'success',
  cancelled: 'error',
};

const STATUS_OPTIONS = ['pending', 'assigned', 'in_progress', 'completed', 'cancelled'];

const moneyFmt = new Intl.NumberFormat('en-LK', { style: 'currency', currency: 'LKR', minimumFractionDigits: 2 });
const formatMoney = (v) => moneyFmt.format(v);

export default function TripsListPage() {
  const { hasPermission, user } = useAuth();
  const isDriver = user?.role === 'DRIVER';
  const { enqueueSnackbar } = useSnackbar();
  const navigate = useNavigate();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [sortBy, setSortBy] = useState('scheduledDate');
  const [sortOrder, setSortOrder] = useState('DESC');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [assignTarget, setAssignTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [viewingTrip, setViewingTrip] = useState(null);
  const [invoiceTrip, setInvoiceTrip] = useState(null);

  const params = { page, pageSize, search: search || undefined, status: status || undefined, sortBy, sortOrder };
  const { data, isLoading } = useTripsList(params);

  const createTrip = useCreateTrip();
  const updateTrip = useUpdateTrip();
  const assignTrip = useAssignTrip();
  const updateStatus = useUpdateTripStatus();
  const updateDriverDetails = useUpdateTripDriverDetails();
  const deleteTrip = useDeleteTrip();
  const setEmergencyStop = useSetEmergencyStop();
  const reorderStops = useReorderStops();

  const handleSortChange = (field) => {
    if (sortBy === field) setSortOrder((prev) => (prev === 'ASC' ? 'DESC' : 'ASC'));
    else { setSortBy(field); setSortOrder('ASC'); }
  };

  const handleFormSubmit = async (values) => {
    try {
      if (editing) {
        await updateTrip.mutateAsync({ id: editing.id, payload: values });
        enqueueSnackbar('Trip updated successfully', { variant: 'success' });
      } else {
        await createTrip.mutateAsync(values);
        enqueueSnackbar('Trip created successfully', { variant: 'success' });
      }
      setFormOpen(false); setEditing(null);
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Something went wrong', { variant: 'error' });
    }
  };

  const handleAssign = async (driverId) => {
    try {
      await assignTrip.mutateAsync({ id: assignTarget.id, driverId });
      enqueueSnackbar('Driver assigned successfully', { variant: 'success' });
      setAssignTarget(null);
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Failed to assign driver', { variant: 'error' });
    }
  };

  const handleAdvanceStatus = async (nextStatus, gps, extra) => {
    try {
      const updated = await updateStatus.mutateAsync({ id: viewingTrip.id, status: nextStatus, gps: gps || {}, extra: extra || {} });
      enqueueSnackbar('Trip status updated', { variant: 'success' });
      setViewingTrip(updated);
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Failed to update trip status', { variant: 'error' });
    }
  };

  const handleSetEmergencyStop = async (active) => {
    try {
      const updated = await setEmergencyStop.mutateAsync({ id: viewingTrip.id, payload: { active } });
      enqueueSnackbar(active ? 'Emergency stop activated' : 'Emergency stop cleared', { variant: active ? 'warning' : 'success' });
      setViewingTrip(updated);
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Failed to update emergency stop', { variant: 'error' });
    }
  };

  const handleReorderStops = async (orderedStops) => {
    try {
      const updated = await reorderStops.mutateAsync({ id: viewingTrip.id, stops: orderedStops });
      enqueueSnackbar('Stops reordered by nearest distance', { variant: 'success' });
      setViewingTrip(updated);
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Failed to reorder stops', { variant: 'error' });
    }
  };

  const handleUpdateDriverDetails = async (stopId, payload) => {
    try {
      const updated = await updateDriverDetails.mutateAsync({ tripId: viewingTrip.id, stopId, payload });
      enqueueSnackbar('Stop details saved', { variant: 'success' });
      setViewingTrip(updated);
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Failed to save stop details', { variant: 'error' });
    }
  };

  const handleDelete = async () => {
    try {
      await deleteTrip.mutateAsync(deleteTarget.id);
      enqueueSnackbar('Trip deleted successfully', { variant: 'success' });
      setDeleteTarget(null);
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Failed to delete trip', { variant: 'error' });
    }
  };

  const adminColumns = [
    {
      field: 'tripNumber', headerName: 'Trip #', sortable: true,
      render: (row) => <span style={{ fontWeight: 700 }}>{row.tripNumber}</span>,
    },
    {
      field: 'route', headerName: 'Route',
      render: (row) => <span>{row.origin} → {row.destination}</span>,
    },
    { field: 'scheduledDate', headerName: 'Scheduled', sortable: true },
    { field: 'vehicle', headerName: 'Vehicle', render: (row) => row.vehicle?.plateNumber || '—' },
    {
      field: 'cost', headerName: 'Cost',
      // Final cost once completed, otherwise the estimate (prefixed ~). Drivers never receive costs.
      render: (row) => (row.totalCost != null
        ? <strong>{formatMoney(row.totalCost)}</strong>
        : row.estimatedCost != null ? <span title="Estimate" style={{ color: 'var(--t3)' }}>~ {formatMoney(row.estimatedCost)}</span> : '—'),
    },
    {
      field: 'driver', headerName: 'Driver',
      render: (row) => row.driver
        ? `${row.driver.firstName} ${row.driver.lastName}`
        : <span className="badge badge-default">Unassigned</span>,
    },
    {
      field: 'status', headerName: 'Status', sortable: true,
      render: (row) => <span className={`badge badge-${TRIP_STATUS_COLORS[row.status]}`}>{row.status.replace('_', ' ')}</span>,
    },
    {
      field: 'actions', headerName: '',
      render: (row) => (
        <div style={{ display: 'flex', gap: 4 }}>
          <button type="button" className="btn-icon sm" onClick={() => setViewingTrip(row)} title="View"><EyeIcon /></button>
          {row.status === 'completed' && (
            <button type="button" className="btn-icon sm" onClick={() => setInvoiceTrip(row)} title="View Invoice" style={{ color: 'var(--navy)' }}><ReceiptIcon /></button>
          )}
          {hasPermission('trips:update') && !isDriver && (
            <button type="button" className="btn-icon sm" onClick={() => { setEditing(row); setFormOpen(true); }} title="Edit"><EditIcon /></button>
          )}
          {hasPermission('trips:assign') && !row.driver && row.canBeAssigned !== false && ['pending', 'assigned'].includes(row.status) && (
            <button type="button" className="btn-icon sm" onClick={() => setAssignTarget(row)} title="Assign driver"><PersonAddIcon /></button>
          )}
          {hasPermission('trips:delete') && (
            <button type="button" className="btn-icon sm danger" onClick={() => setDeleteTarget(row)} title="Delete"><TrashIcon /></button>
          )}
        </div>
      ),
    },
  ];

  const trips = data?.data || [];
  const totalCount = data?.meta?.total || 0;
  const totalPages = Math.ceil(totalCount / pageSize);

  return (
    <div className="page">
      <PageHeader
        icon={<TruckIcon size={22} />}
        title={isDriver ? 'My Trips' : 'Trip Management'}
        description={
          isDriver
            ? 'Trips assigned to you, with delivery sequence and customer details.'
            : 'Create trips, assign drivers, and track delivery progress.'
        }
        actions={
          hasPermission('trips:create') && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                if (isDriver) navigate('/trips/new');
                else { setEditing(null); setFormOpen(true); }
              }}
            >
              <PlusIcon /> New Trip
            </button>
          )
        }
      />

      {/* Filter row — driver: search + status pill chips; admin: search + status select */}
      {isDriver ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="search-wrap" style={{ maxWidth: 480 }}>
            <span className="search-icon"><SearchIcon /></span>
            <input
              className="field-input"
              type="search"
              placeholder="Search by trip number, origin or destination…"
              value={search}
              onChange={(e) => { setPage(1); setSearch(e.target.value); }}
            />
          </div>
          <div className="filter-chips" style={{ display: 'flex', flexWrap: 'nowrap', overflowX: 'auto', gap: 6, paddingBottom: 2 }}>
            {[{ value: '', label: 'All' }, ...STATUS_OPTIONS.map((s) => ({ value: s, label: s.replace('_', ' ') }))].map(({ value: v, label }) => (
              <button
                key={v || 'all'}
                type="button"
                className={`filter-chip${status === v ? ' active' : ''}`}
                style={{ flexShrink: 0 }}
                onClick={() => { setPage(1); setStatus(v); }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="filter-row">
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
          <div className="dt-cards-hidden">
            <select className="field-select" style={{ width: 180, height: 48 }} value={status}
              onChange={(e) => { setPage(1); setStatus(e.target.value); }}>
              <option value="">All Statuses</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>{s.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Driver view: card grid */}
      {isDriver ? (
        <>
          {isLoading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '48px 0' }}>
              <div className="dt-spinner" role="status" aria-label="Loading" />
            </div>
          ) : trips.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '48px 24px', border: '1px dashed var(--border)' }}>
              <div style={{ marginBottom: 12, opacity: 0.2, display: 'flex', justifyContent: 'center' }}>
                <TruckIcon size={52} />
              </div>
              <div style={{ fontWeight: 700, fontSize: '1.05em', marginBottom: 6 }}>
                {search || status ? 'No trips match your filter' : 'No trips yet'}
              </div>
              <p style={{ color: 'var(--t3)', fontSize: '0.9em', marginBottom: 20, maxWidth: 280, margin: '0 auto 20px' }}>
                {search || status
                  ? 'Try adjusting your search or clearing the status filter.'
                  : 'Your assigned trips will appear here.'}
              </p>
              {(search || status) && (
                <button type="button" className="btn btn-secondary"
                  onClick={() => { setSearch(''); setStatus(''); setPage(1); }}>
                  Clear Filters
                </button>
              )}
              {!search && !status && hasPermission('trips:create') && (
                <button type="button" className="btn btn-primary" onClick={() => navigate('/trips/new')}>
                  <PlusIcon /> Create New Trip
                </button>
              )}
            </div>
          ) : (
            <>
              <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
                {trips.map((trip) => (
                  <DriverTripCard
                    key={trip.id}
                    trip={trip}
                    onView={() => setViewingTrip(trip)}
                    onViewInvoice={(t) => setInvoiceTrip(t)}
                  />
                ))}
              </div>
              {totalCount > pageSize && (
                <div style={{ display: 'flex', justifyContent: 'center', gap: 4, paddingTop: 8 }}>
                  <button className="dt-pager-btn" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>‹</button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                    <button key={n} className={`dt-pager-btn${n === page ? ' active' : ''}`} onClick={() => setPage(n)}>{n}</button>
                  ))}
                  <button className="dt-pager-btn" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>›</button>
                </div>
              )}
            </>
          )}
        </>
      ) : (
        /* Admin view: DataTable */
        <DataTable
          columns={adminColumns}
          rows={trips}
          totalCount={totalCount}
          page={page}
          pageSize={pageSize}
          sortBy={sortBy}
          sortOrder={sortOrder}
          isLoading={isLoading}
          onPageChange={setPage}
          onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
          onSortChange={handleSortChange}
          emptyMessage="No trips found. Create your first trip to get started."
        />
      )}

      {!isDriver && (
        <TripFormDialog
          open={formOpen}
          trip={editing}
          submitting={createTrip.isPending || updateTrip.isPending}
          onSubmit={handleFormSubmit}
          onClose={() => { setFormOpen(false); setEditing(null); }}
        />
      )}

      <AssignDriverDialog
        open={!!assignTarget}
        trip={assignTarget}
        submitting={assignTrip.isPending}
        onSubmit={handleAssign}
        onClose={() => setAssignTarget(null)}
      />

      <TripDetailDrawer
        open={!!viewingTrip}
        trip={viewingTrip}
        onClose={() => setViewingTrip(null)}
        onAdvanceStatus={handleAdvanceStatus}
        onUpdateStopDetails={handleUpdateDriverDetails}
        onSetEmergencyStop={handleSetEmergencyStop}
        onReorderStops={handleReorderStops}
        canAdvance={hasPermission('trips:update') || isDriver}
        canEditStops={isDriver || hasPermission('trips:update')}
        isDriver={isDriver}
        advancing={updateStatus.isPending}
        savingStop={updateDriverDetails.isPending}
        settingEmergency={setEmergencyStop.isPending}
        reordering={reorderStops.isPending}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete trip"
        message={`Are you sure you want to delete trip ${deleteTarget?.tripNumber}?`}
        loading={deleteTrip.isPending}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />

      <TripInvoiceDialog
        open={!!invoiceTrip}
        trip={invoiceTrip}
        onClose={() => setInvoiceTrip(null)}
      />
    </div>
  );
}

function PlusIcon()         { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>; }
function SearchIcon()       { return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>; }
function EyeIcon()          { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>; }
function EditIcon()         { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z"/></svg>; }
function TrashIcon()        { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M19 6l-1 14H6L5 6M10 11v6M14 11v6M9 6V4h6v2"/></svg>; }
function PersonAddIcon()    { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>; }
function ReceiptIcon()      { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>; }
function TruckIcon({ size = 15 }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h11v10H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>; }
