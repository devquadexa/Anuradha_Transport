import { useState } from 'react';
import { useSnackbar } from 'notistack';
import PageHeader from '../../../components/layout-elements/PageHeader';
import DataTable from '../../../components/data-table/DataTable';
import MobileCard from '../../../components/data-table/MobileCard';
import FilterChips from '../../../components/data-table/FilterChips';
import ConfirmDialog from '../../../components/feedback/ConfirmDialog';
import StatusChip from '../../../components/feedback/StatusChip';
import VehicleFormDialog from '../components/VehicleFormDialog';
import { useVehiclesList, useCreateVehicle, useUpdateVehicle, useDeleteVehicle } from '../hooks/useVehicles';
import { useAuth } from '../../../context/AuthContext';

const money = new Intl.NumberFormat('en-LK', { style: 'currency', currency: 'LKR', minimumFractionDigits: 2 });
const formatCost = (v) => `${money.format(v ?? 0)} / km`;

const STATUS_OPTS = [
  { value: '', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'maintenance', label: 'Maintenance' },
];
const VEHICLE_STATUS_COLORS = { active: 'success', inactive: 'default', maintenance: 'warning' };

export default function VehiclesListPage() {
  const { hasPermission } = useAuth();
  const { enqueueSnackbar } = useSnackbar();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [sortBy, setSortBy] = useState('plateNumber');
  const [sortOrder, setSortOrder] = useState('ASC');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const params = { page, pageSize, search: search || undefined, status: status || undefined, sortBy, sortOrder };
  const { data, isLoading } = useVehiclesList(params);
  const createVehicle = useCreateVehicle();
  const updateVehicle = useUpdateVehicle();
  const deleteVehicle = useDeleteVehicle();

  const canUpdate = hasPermission('vehicles:update');
  const canDelete = hasPermission('vehicles:delete');

  const handleSortChange = (field) => {
    if (sortBy === field) setSortOrder((p) => (p === 'ASC' ? 'DESC' : 'ASC'));
    else { setSortBy(field); setSortOrder('ASC'); }
  };

  const handleFormSubmit = async (values) => {
    try {
      if (editing) {
        await updateVehicle.mutateAsync({ id: editing.id, payload: values });
        enqueueSnackbar('Vehicle updated successfully', { variant: 'success' });
      } else {
        await createVehicle.mutateAsync(values);
        enqueueSnackbar('Vehicle created successfully', { variant: 'success' });
      }
      setFormOpen(false); setEditing(null);
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Something went wrong', { variant: 'error' });
    }
  };

  const handleDelete = async () => {
    try {
      await deleteVehicle.mutateAsync(deleteTarget.id);
      enqueueSnackbar('Vehicle deleted successfully', { variant: 'success' });
      setDeleteTarget(null);
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Failed to delete vehicle', { variant: 'error' });
    }
  };

  const renderActions = (row) => (
    <div style={{ display: 'flex', gap: 6 }}>
      {canUpdate && (
        <button type="button" className="btn-icon sm" title="Edit" onClick={() => { setEditing(row); setFormOpen(true); }}>
          <EditIcon />
        </button>
      )}
      {canDelete && (
        <button type="button" className="btn-icon sm danger" title="Delete" onClick={() => setDeleteTarget(row)}>
          <TrashIcon />
        </button>
      )}
    </div>
  );

  const columns = [
    {
      field: 'plateNumber', headerName: 'Plate No.', sortable: true,
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ color: 'var(--navy)', flexShrink: 0 }}><TruckIcon size={16} /></span>
          <span style={{ fontWeight: 600, color: 'var(--t1)' }}>{row.plateNumber}</span>
        </div>
      ),
    },
    { field: 'vehicleType', headerName: 'Type', sortable: true },
    { field: 'size', headerName: 'Size', sortable: true, render: (row) => row.size || '—' },
    { field: 'costPerKm', headerName: 'Cost', sortable: true, render: (row) => <strong>{formatCost(row.costPerKm)}</strong> },
    { field: 'status', headerName: 'Status', sortable: true, render: (row) => <StatusChip status={row.status} colorMap={VEHICLE_STATUS_COLORS} /> },
    { field: 'actions', headerName: '', render: renderActions },
  ];

  const renderMobileCard = (row) => (
    <MobileCard
      accent={VEHICLE_STATUS_COLORS[row.status] === 'default' ? null : VEHICLE_STATUS_COLORS[row.status]}
      icon={<TruckIcon size={18} />}
      title={row.plateNumber}
      subtitle={[row.vehicleType, row.size].filter(Boolean).join(' • ')}
      badge={<StatusChip status={row.status} colorMap={VEHICLE_STATUS_COLORS} />}
      lines={[
        { icon: <CoinIcon />, content: formatCost(row.costPerKm) },
        row.capacityKg != null && { icon: <WeightIcon />, content: `${row.capacityKg.toLocaleString()} kg capacity` },
      ]}
      actions={renderActions(row)}
    />
  );

  return (
    <div className="page">
      <PageHeader
        icon={<TruckIcon size={22} />}
        title="Vehicle Management"
        description="Manage your fleet: vehicle type, size and the cost charged per kilometre."
        actions={
          hasPermission('vehicles:create') && (
            <button type="button" className="btn btn-primary" onClick={() => { setEditing(null); setFormOpen(true); }}>
              <PlusIcon /> New Vehicle
            </button>
          )
        }
      />

      <div className="filter-row">
        <div className="search-wrap" style={{ flex: 1, maxWidth: 420 }}>
          <span className="search-icon"><SearchIcon /></span>
          <input
            className="field-input"
            type="search"
            placeholder="Search by plate number, type or size…"
            value={search}
            onChange={(e) => { setPage(1); setSearch(e.target.value); }}
          />
        </div>
        <div className="dt-cards-hidden" style={{ display: 'flex' }}>
          <select className="field-select" style={{ height: 44, width: 160 }} value={status}
            onChange={(e) => { setPage(1); setStatus(e.target.value); }}>
            {STATUS_OPTS.map((o) => <option key={String(o.value)} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      </div>
      <FilterChips options={STATUS_OPTS} value={status} onChange={(v) => { setPage(1); setStatus(v); }} />

      <DataTable
        columns={columns}
        rows={data?.data || []}
        totalCount={data?.meta?.total || 0}
        page={page}
        pageSize={pageSize}
        sortBy={sortBy}
        sortOrder={sortOrder}
        isLoading={isLoading}
        onPageChange={setPage}
        onPageSizeChange={(s) => { setPageSize(s); setPage(1); }}
        onSortChange={handleSortChange}
        renderMobileCard={renderMobileCard}
        emptyMessage="No vehicles found. Add your first vehicle to get started."
      />

      <VehicleFormDialog
        open={formOpen}
        vehicle={editing}
        submitting={createVehicle.isPending || updateVehicle.isPending}
        onSubmit={handleFormSubmit}
        onClose={() => { setFormOpen(false); setEditing(null); }}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete vehicle"
        message={`Delete vehicle ${deleteTarget?.plateNumber}? This action cannot be undone.`}
        loading={deleteVehicle.isPending}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function PlusIcon()   { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>; }
function SearchIcon() { return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>; }
function EditIcon()   { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z"/></svg>; }
function TrashIcon()  { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M19 6l-1 14H6L5 6M10 11v6M14 11v6M9 6V4h6v2"/></svg>; }
function TruckIcon({ size = 15 }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h11v10H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>; }
function CoinIcon()   { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M14.5 9a2.5 2.5 0 0 0-2.5-1.5c-1.4 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2A2.5 2.5 0 0 1 9.5 15M12 6v1.5M12 16.5V18"/></svg>; }
function WeightIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 8h12l2 12H4z"/><circle cx="12" cy="5" r="2"/></svg>; }
