import { useState } from 'react';
import { useSnackbar } from 'notistack';
import PageHeader from '../../../components/layout-elements/PageHeader';
import DataTable from '../../../components/data-table/DataTable';
import MobileCard from '../../../components/data-table/MobileCard';
import FilterChips from '../../../components/data-table/FilterChips';
import ConfirmDialog from '../../../components/feedback/ConfirmDialog';
import StatusChip from '../../../components/feedback/StatusChip';
import DriverFormDialog from '../components/DriverFormDialog';
import { useDriversList, useCreateDriver, useUpdateDriver, useDeleteDriver } from '../hooks/useDrivers';
import { useAuth } from '../../../context/AuthContext';

const DRIVER_STATUS_COLORS = { active: 'success', inactive: 'default', on_leave: 'warning', suspended: 'error' };
const STATUS_OPTS = [
  { value: '', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'on_leave', label: 'On Leave' },
  { value: 'suspended', label: 'Suspended' },
];

function daysUntil(d) {
  if (!d) return null;
  return Math.ceil((new Date(d).getTime() - Date.now()) / 86400000);
}

function ExpiryBadge({ date, label }) {
  const days = daysUntil(date);
  if (days == null) return <span style={{ color: 'var(--t4)' }}>—</span>;
  let cls = 'badge badge-valid', text = 'Valid';
  if (days < 0) { cls = 'badge badge-expired'; text = 'Expired'; }
  else if (days <= 30) { cls = 'badge badge-expiring'; text = `${days}d left`; }
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
      <span style={{ fontSize: '0.9em', color: 'var(--t2)' }}>{date}</span>
      <span className={cls} title={label}>{text}</span>
    </span>
  );
}

export default function DriversListPage() {
  const { hasPermission } = useAuth();
  const { enqueueSnackbar } = useSnackbar();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('DESC');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const params = { page, pageSize, search: search || undefined, status: status || undefined, sortBy, sortOrder };
  const { data, isLoading } = useDriversList(params);
  const createDriver = useCreateDriver();
  const updateDriver = useUpdateDriver();
  const deleteDriver = useDeleteDriver();

  const handleSortChange = (field) => {
    if (sortBy === field) setSortOrder((p) => p === 'ASC' ? 'DESC' : 'ASC');
    else { setSortBy(field); setSortOrder('ASC'); }
  };

  const handleFormSubmit = async (values) => {
    try {
      if (editing) {
        await updateDriver.mutateAsync({ id: editing.id, payload: values });
        enqueueSnackbar('Driver updated', { variant: 'success' });
      } else {
        await createDriver.mutateAsync(values);
        enqueueSnackbar('Driver created', { variant: 'success' });
      }
      setFormOpen(false); setEditing(null);
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Something went wrong', { variant: 'error' });
    }
  };

  const handleDelete = async () => {
    try {
      await deleteDriver.mutateAsync(deleteTarget.id);
      enqueueSnackbar('Driver deleted', { variant: 'success' });
      setDeleteTarget(null);
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Failed to delete driver', { variant: 'error' });
    }
  };

  const columns = [
    {
      field: 'fullName', headerName: 'Driver', sortable: false,
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
            background: 'var(--navy-muted)', color: 'var(--navy)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 700, fontSize: '0.8em',
          }}>
            {(row.firstName?.[0] || '') + (row.lastName?.[0] || '')}
          </div>
          <div>
            <div style={{ fontWeight: 600, color: 'var(--t1)' }}>{row.fullName}</div>
            <div style={{ fontSize: '0.8em', color: 'var(--t3)' }}>{row.phone}</div>
          </div>
        </div>
      ),
    },
    { field: 'licenseNumber', headerName: 'License No.' },
    { field: 'licenseExpiry', headerName: 'License Expiry', sortable: true, render: (row) => <ExpiryBadge date={row.licenseExpiry} label="License" /> },
    { field: 'vehicleNumber', headerName: 'Vehicle', render: (row) => row.vehicleNumber || '—' },
    { field: 'insuranceExpiry', headerName: 'Insurance', render: (row) => <ExpiryBadge date={row.insuranceExpiry} label="Insurance" /> },
    { field: 'status', headerName: 'Status', sortable: true, render: (row) => <StatusChip status={row.status} colorMap={DRIVER_STATUS_COLORS} /> },
    {
      field: 'actions', headerName: '',
      render: (row) => (
        <div style={{ display: 'flex', gap: 6 }}>
          {hasPermission('drivers:update') && (
            <button type="button" className="btn-icon sm" title="Edit" onClick={() => { setEditing(row); setFormOpen(true); }}>
              <EditIcon />
            </button>
          )}
          {hasPermission('drivers:delete') && (
            <button type="button" className="btn-icon sm danger" title="Delete" onClick={() => setDeleteTarget(row)}>
              <TrashIcon />
            </button>
          )}
        </div>
      ),
    },
  ];

  const renderMobileCard = (row) => (
    <MobileCard
      accent={DRIVER_STATUS_COLORS[row.status]}
      icon={(row.firstName?.[0] || '') + (row.lastName?.[0] || '')}
      title={row.fullName}
      badge={<StatusChip status={row.status} colorMap={DRIVER_STATUS_COLORS} />}
      lines={[
        row.phone && { icon: <PhoneIcon />, content: row.phone },
        { icon: <TruckIcon />, content: [row.vehicleNumber, row.licenseNumber].filter(Boolean).join('  •  ') || '—' },
        { icon: <BadgeIcon />, content: <ExpiryBadge date={row.licenseExpiry} label="License" /> },
        { icon: <ShieldIcon />, content: <ExpiryBadge date={row.insuranceExpiry} label="Insurance" /> },
      ]}
      actions={
        <div style={{ display: 'flex', gap: 6 }}>
          {hasPermission('drivers:update') && (
            <button type="button" className="btn-icon sm" title="Edit" onClick={() => { setEditing(row); setFormOpen(true); }}>
              <EditIcon />
            </button>
          )}
          {hasPermission('drivers:delete') && (
            <button type="button" className="btn-icon sm danger" title="Delete" onClick={() => setDeleteTarget(row)}>
              <TrashIcon />
            </button>
          )}
        </div>
      }
    />
  );

  return (
    <div className="page">
      <PageHeader
        icon={<BadgeIcon size={22} />}
        title="Driver Management"
        description="Manage driver profiles, licenses, and availability."
        actions={
          hasPermission('drivers:create') && (
            <button type="button" className="btn btn-primary" onClick={() => { setEditing(null); setFormOpen(true); }}>
              <PlusIcon /> New Driver
            </button>
          )
        }
      />

      {/* Filters */}
      <div className="filter-row">
        <div className="search-wrap" style={{ flex: 1, maxWidth: 420 }}>
          <span className="search-icon"><SearchIcon /></span>
          <input
            className="field-input"
            type="search"
            placeholder="Search by name, phone, NIC or license…"
            value={search}
            onChange={(e) => { setPage(1); setSearch(e.target.value); }}
          />
        </div>
        <div className="dt-cards-hidden" style={{ display: 'flex' }}>
          <div className="select-wrap">
            <select
              className="field-select"
              style={{ height: 44, width: 160 }}
              value={status}
              onChange={(e) => { setPage(1); setStatus(e.target.value); }}
            >
              {STATUS_OPTS.map((o) => <option key={String(o.value)} value={o.value}>{o.label}</option>)}
            </select>
          </div>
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
        emptyMessage="No drivers found. Add your first driver to get started."
      />

      <DriverFormDialog
        open={formOpen}
        driver={editing}
        submitting={createDriver.isPending || updateDriver.isPending}
        onSubmit={handleFormSubmit}
        onClose={() => { setFormOpen(false); setEditing(null); }}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete driver"
        message={`Delete ${deleteTarget?.fullName}? This action cannot be undone.`}
        loading={deleteDriver.isPending}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

/* Icons */
function PlusIcon()   { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>; }
function SearchIcon() { return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>; }
function EditIcon()   { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z"/></svg>; }
function TrashIcon()  { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M19 6l-1 14H6L5 6M10 11v6M14 11v6M9 6V4h6v2"/></svg>; }
function PhoneIcon()  { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c1 .3 1.9.6 2.9.7A2 2 0 0 1 22 16.9z"/></svg>; }
function TruckIcon()  { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h11v10H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>; }
function BadgeIcon({ size = 16 }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 7h6M9 11h6M9 15h4"/></svg>; }
function ShieldIcon() { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>; }
