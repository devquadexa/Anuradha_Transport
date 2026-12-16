import { useState } from 'react';
import { useSnackbar } from 'notistack';
import DataTable from '../../../components/data-table/DataTable';
import MobileCard from '../../../components/data-table/MobileCard';
import ConfirmDialog from '../../../components/feedback/ConfirmDialog';
import StatusChip from '../../../components/feedback/StatusChip';
import VehicleSizeFormDialog from './VehicleSizeFormDialog';
import { useVehicleSizesList, useCreateVehicleSize, useUpdateVehicleSize, useDeleteVehicleSize } from '../hooks/useVehicleSizes';
import { useAuth } from '../../../context/AuthContext';

const money = new Intl.NumberFormat('en-LK', { style: 'currency', currency: 'LKR', minimumFractionDigits: 2 });
const formatCost = (v) => `${money.format(v ?? 0)} / km`;

/**
 * Settings -> Vehicle Sizes. Define each size once with its cost per km; the
 * vehicle form then offers these sizes and takes the cost from them.
 */
export default function VehicleSizesSettings() {
  const { hasPermission } = useAuth();
  const { enqueueSnackbar } = useSnackbar();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('ASC');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data, isLoading } = useVehicleSizesList({ page, pageSize, search: search || undefined, sortBy, sortOrder });
  const createSize = useCreateVehicleSize();
  const updateSize = useUpdateVehicleSize();
  const deleteSize = useDeleteVehicleSize();

  const canCreate = hasPermission('vehicles:create');
  const canUpdate = hasPermission('vehicles:update');
  const canDelete = hasPermission('vehicles:delete');

  const handleSortChange = (field) => {
    if (sortBy === field) setSortOrder((p) => (p === 'ASC' ? 'DESC' : 'ASC'));
    else { setSortBy(field); setSortOrder('ASC'); }
  };

  const handleSubmit = async (values) => {
    try {
      if (editing) {
        await updateSize.mutateAsync({ id: editing.id, payload: values });
        enqueueSnackbar('Vehicle size updated', { variant: 'success' });
      } else {
        await createSize.mutateAsync(values);
        enqueueSnackbar('Vehicle size created', { variant: 'success' });
      }
      setFormOpen(false); setEditing(null);
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Something went wrong', { variant: 'error' });
    }
  };

  const handleDelete = async () => {
    try {
      await deleteSize.mutateAsync(deleteTarget.id);
      enqueueSnackbar('Vehicle size deleted', { variant: 'success' });
      setDeleteTarget(null);
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Failed to delete vehicle size', { variant: 'error' });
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
        <button
          type="button"
          className="btn-icon sm danger"
          title={row.vehicleCount > 0 ? `Used by ${row.vehicleCount} vehicle(s) - mark it inactive instead` : 'Delete'}
          disabled={row.vehicleCount > 0}
          onClick={() => setDeleteTarget(row)}
        >
          <TrashIcon />
        </button>
      )}
    </div>
  );

  const columns = [
    {
      field: 'name', headerName: 'Size', sortable: true,
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600, color: 'var(--t1)' }}>{row.name}</div>
          {row.description && <div style={{ fontSize: '0.8em', color: 'var(--t3)' }}>{row.description}</div>}
        </div>
      ),
    },
    { field: 'costPerKm', headerName: 'Cost', sortable: true, render: (row) => <strong>{formatCost(row.costPerKm)}</strong> },
    { field: 'vehicleCount', headerName: 'Vehicles', render: (row) => row.vehicleCount },
    { field: 'isActive', headerName: 'Status', render: (row) => <StatusChip status={row.isActive ? 'active' : 'inactive'} /> },
    { field: 'actions', headerName: '', render: renderActions },
  ];

  const renderMobileCard = (row) => (
    <MobileCard
      accent={row.isActive ? 'success' : null}
      icon={<RulerIcon />}
      title={row.name}
      subtitle={row.description}
      badge={<StatusChip status={row.isActive ? 'active' : 'inactive'} />}
      lines={[
        { icon: <CoinIcon />, content: formatCost(row.costPerKm) },
        { icon: <TruckIcon />, content: `${row.vehicleCount} ${row.vehicleCount === 1 ? 'vehicle' : 'vehicles'}` },
      ]}
      actions={renderActions(row)}
    />
  );

  return (
    <section>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
        <div style={{ minWidth: 0 }}>
          <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: 'var(--t1)' }}>Vehicle Sizes</h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--t3)' }}>
            Define each size once with its cost per km. When you add a vehicle, you pick a size and the cost comes from here.
          </p>
        </div>
        {canCreate && (
          <button type="button" className="btn btn-primary" onClick={() => { setEditing(null); setFormOpen(true); }}>
            <PlusIcon /> New Size
          </button>
        )}
      </div>

      <div className="filter-row">
        <div className="search-wrap" style={{ flex: 1, maxWidth: 420 }}>
          <span className="search-icon"><SearchIcon /></span>
          <input
            className="field-input"
            type="search"
            placeholder="Search sizes…"
            value={search}
            onChange={(e) => { setPage(1); setSearch(e.target.value); }}
          />
        </div>
      </div>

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
        emptyMessage="No vehicle sizes yet. Add your first size so it can be picked when adding vehicles."
      />

      <VehicleSizeFormDialog
        open={formOpen}
        size={editing}
        submitting={createSize.isPending || updateSize.isPending}
        onSubmit={handleSubmit}
        onClose={() => { setFormOpen(false); setEditing(null); }}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete vehicle size"
        message={`Delete the size "${deleteTarget?.name}"? This action cannot be undone.`}
        loading={deleteSize.isPending}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </section>
  );
}

function PlusIcon()   { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>; }
function SearchIcon() { return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>; }
function EditIcon()   { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z"/></svg>; }
function TrashIcon()  { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M19 6l-1 14H6L5 6M10 11v6M14 11v6M9 6V4h6v2"/></svg>; }
function RulerIcon()  { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 17 17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/></svg>; }
function CoinIcon()   { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M14.5 9a2.5 2.5 0 0 0-2.5-1.5c-1.4 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2A2.5 2.5 0 0 1 9.5 15M12 6v1.5M12 16.5V18"/></svg>; }
function TruckIcon()  { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h11v10H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>; }
