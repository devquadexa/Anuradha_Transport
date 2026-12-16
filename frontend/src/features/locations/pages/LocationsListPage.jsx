import { useState } from 'react';
import { useSnackbar } from 'notistack';
import PageHeader from '../../../components/layout-elements/PageHeader';
import DataTable from '../../../components/data-table/DataTable';
import MobileCard from '../../../components/data-table/MobileCard';
import ConfirmDialog from '../../../components/feedback/ConfirmDialog';
import LocationFormDialog from '../components/LocationFormDialog';
import { useLocationsList, useCreateLocation, useUpdateLocation, useDeleteLocation } from '../hooks/useLocations';
import { useAuth } from '../../../context/AuthContext';

export default function LocationsListPage() {
  const { hasPermission } = useAuth();
  const { enqueueSnackbar } = useSnackbar();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('DESC');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const params = { page, pageSize, search: search || undefined, sortBy, sortOrder };
  const { data, isLoading } = useLocationsList(params);
  const createLocation = useCreateLocation();
  const updateLocation = useUpdateLocation();
  const deleteLocation = useDeleteLocation();

  const handleSortChange = (field) => {
    if (sortBy === field) setSortOrder((p) => p === 'ASC' ? 'DESC' : 'ASC');
    else { setSortBy(field); setSortOrder('ASC'); }
  };

  const handleFormSubmit = async (values) => {
    try {
      if (editing) {
        await updateLocation.mutateAsync({ id: editing.id, payload: values });
        enqueueSnackbar('Location updated successfully', { variant: 'success' });
      } else {
        await createLocation.mutateAsync(values);
        enqueueSnackbar('Location created successfully', { variant: 'success' });
      }
      setFormOpen(false); setEditing(null);
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Something went wrong', { variant: 'error' });
    }
  };

  const handleDelete = async () => {
    try {
      await deleteLocation.mutateAsync(deleteTarget.id);
      enqueueSnackbar('Location deleted successfully', { variant: 'success' });
      setDeleteTarget(null);
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Failed to delete location', { variant: 'error' });
    }
  };

  const columns = [
    {
      field: 'name', headerName: 'Location', sortable: true,
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
          <span style={{ color: 'var(--navy)', marginTop: 2, flexShrink: 0 }}><PinIcon size={16} /></span>
          <div>
            <div style={{ fontWeight: 600, color: 'var(--t1)' }}>{row.name}</div>
            {row.address && <div style={{ fontSize: '0.8em', color: 'var(--t3)' }}>{row.address}</div>}
          </div>
        </div>
      ),
    },
    { field: 'customer', headerName: 'Customer', render: (row) => row.customer?.companyName || '—' },
    {
      field: 'contactName', headerName: 'Contact',
      render: (row) => row.contactName ? `${row.contactName}${row.contactPhone ? ` • ${row.contactPhone}` : ''}` : '—',
    },
    {
      field: 'actions', headerName: '',
      render: (row) => (
        <div style={{ display: 'flex', gap: 6 }}>
          {hasPermission('customers:update') && (
            <button type="button" className="btn-icon sm" title="Edit" onClick={() => { setEditing(row); setFormOpen(true); }}>
              <EditIcon />
            </button>
          )}
          {hasPermission('customers:delete') && (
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
      icon={<PinIcon size={18} />}
      title={row.name}
      subtitle={row.customer?.companyName}
      lines={[
        row.address && { icon: <PlaceIcon />, content: row.address },
        row.contactName && { icon: <PersonIcon />, content: `${row.contactName}${row.contactPhone ? ` • ${row.contactPhone}` : ''}` },
      ]}
      actions={
        <div style={{ display: 'flex', gap: 6 }}>
          {hasPermission('customers:update') && (
            <button type="button" className="btn-icon sm" title="Edit" onClick={() => { setEditing(row); setFormOpen(true); }}>
              <EditIcon />
            </button>
          )}
          {hasPermission('customers:delete') && (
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
        icon={<PinIcon size={22} />}
        title="Locations"
        description="Manage transport locations for customers."
        actions={
          hasPermission('customers:create') && (
            <button type="button" className="btn btn-primary" onClick={() => { setEditing(null); setFormOpen(true); }}>
              <PlusIcon /> New Location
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
            placeholder="Search by name or address…"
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
        emptyMessage="No locations found. Add your first location to get started."
      />

      <LocationFormDialog
        open={formOpen}
        location={editing}
        submitting={createLocation.isPending || updateLocation.isPending}
        onSubmit={handleFormSubmit}
        onClose={() => { setFormOpen(false); setEditing(null); }}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete location"
        message={`Delete "${deleteTarget?.name}"? This action cannot be undone.`}
        loading={deleteLocation.isPending}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function PlusIcon()           { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>; }
function SearchIcon()         { return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>; }
function EditIcon()           { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z"/></svg>; }
function TrashIcon()          { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M19 6l-1 14H6L5 6M10 11v6M14 11v6M9 6V4h6v2"/></svg>; }
function PinIcon({ size=15 }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>; }
function PlaceIcon()          { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/></svg>; }
function PersonIcon()         { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>; }
