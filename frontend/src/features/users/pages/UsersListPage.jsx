import { useState } from 'react';
import { useSnackbar } from 'notistack';
import PageHeader from '../../../components/layout-elements/PageHeader';
import DataTable from '../../../components/data-table/DataTable';
import MobileCard from '../../../components/data-table/MobileCard';
import ConfirmDialog from '../../../components/feedback/ConfirmDialog';
import StatusChip from '../../../components/feedback/StatusChip';
import UserFormDialog from '../components/UserFormDialog';
import { useUsersList, useCreateUser, useUpdateUser, useDeleteUser } from '../hooks/useUsers';
import { useAuth } from '../../../context/AuthContext';

export default function UsersListPage() {
  const { hasPermission } = useAuth();
  const { enqueueSnackbar } = useSnackbar();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('DESC');
  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const params = { page, pageSize, search: search || undefined, sortBy, sortOrder };
  const { data, isLoading } = useUsersList(params);
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const deleteUser = useDeleteUser();

  const handleSortChange = (field) => {
    if (sortBy === field) setSortOrder((p) => p === 'ASC' ? 'DESC' : 'ASC');
    else { setSortBy(field); setSortOrder('ASC'); }
  };

  const handleFormSubmit = async (values) => {
    try {
      if (editingUser) {
        await updateUser.mutateAsync({ id: editingUser.id, payload: values });
        enqueueSnackbar('User updated successfully', { variant: 'success' });
      } else {
        await createUser.mutateAsync(values);
        enqueueSnackbar('User created successfully', { variant: 'success' });
      }
      setFormOpen(false); setEditingUser(null);
    } catch (err) {
      const data = err.response?.data;
      const detailMsg = Array.isArray(data?.details)
        ? data.details.map((d) => (typeof d === 'string' ? d : d.message)).filter(Boolean).join(' • ')
        : null;
      enqueueSnackbar(detailMsg || data?.message || 'Something went wrong', { variant: 'error' });
    }
  };

  const handleDelete = async () => {
    try {
      await deleteUser.mutateAsync(deleteTarget.id);
      enqueueSnackbar('User deleted successfully', { variant: 'success' });
      setDeleteTarget(null);
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Failed to delete user', { variant: 'error' });
    }
  };

  const columns = [
    {
      field: 'fullName', headerName: 'Name', sortable: false,
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
            background: 'var(--navy-muted)', color: 'var(--navy)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 700, fontSize: '0.85em',
          }}>
            {row.fullName?.[0]?.toUpperCase() || '?'}
          </div>
          <div>
            <div style={{ fontWeight: 600, color: 'var(--t1)' }}>{row.fullName}</div>
            <div style={{ fontSize: '0.8em', color: 'var(--t3)' }}>{row.email}</div>
          </div>
        </div>
      ),
    },
    {
      field: 'roleName', headerName: 'Role', sortable: false,
      render: (row) => <span className="badge badge-primary">{row.roleName?.replace('_', ' ') || '—'}</span>,
    },
    { field: 'phone', headerName: 'Phone', sortable: false, render: (row) => row.phone || '—' },
    { field: 'email', headerName: 'Email', sortable: true },
    { field: 'status', headerName: 'Status', sortable: true, render: (row) => <StatusChip status={row.status} /> },
    {
      field: 'actions', headerName: '',
      render: (row) => (
        <div style={{ display: 'flex', gap: 6 }}>
          {hasPermission('users:update') && (
            <button type="button" className="btn-icon sm" title="Edit" onClick={() => { setEditingUser(row); setFormOpen(true); }}>
              <EditIcon />
            </button>
          )}
          {hasPermission('users:delete') && (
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
      accent={row.status === 'active' ? 'success' : 'default'}
      icon={row.fullName?.[0]?.toUpperCase() || '?'}
      title={row.fullName}
      subtitle={row.email}
      badge={<StatusChip status={row.status} />}
      lines={[
        { icon: <BadgeIcon />, content: <span className="badge badge-primary" style={{ textTransform: 'capitalize' }}>{row.roleName?.replace('_', ' ') || '—'}</span> },
        row.phone && { icon: <PhoneIcon />, content: <a href={`tel:${row.phone}`} style={{ color: 'inherit', textDecoration: 'none' }}>{row.phone}</a> },
      ]}
      actions={
        <div style={{ display: 'flex', gap: 6 }}>
          {hasPermission('users:update') && (
            <button type="button" className="btn-icon sm" title="Edit" onClick={() => { setEditingUser(row); setFormOpen(true); }}>
              <EditIcon />
            </button>
          )}
          {hasPermission('users:delete') && (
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
        icon={<PeopleIcon size={22} />}
        title="User Management"
        description="Manage system users, roles, and account access."
        actions={
          hasPermission('users:create') && (
            <button type="button" className="btn btn-primary" onClick={() => { setEditingUser(null); setFormOpen(true); }}>
              <PlusIcon /> New User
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
            placeholder="Search by name or email…"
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
        emptyMessage="No users found. Add your first user to get started."
      />

      <UserFormDialog
        open={formOpen}
        user={editingUser}
        submitting={createUser.isPending || updateUser.isPending}
        onSubmit={handleFormSubmit}
        onClose={() => { setFormOpen(false); setEditingUser(null); }}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete user"
        message={`Delete ${deleteTarget?.fullName}? This action cannot be undone.`}
        loading={deleteUser.isPending}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function PlusIcon()   { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>; }
function SearchIcon() { return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>; }
function EditIcon()   { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z"/></svg>; }
function TrashIcon()  { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M19 6l-1 14H6L5 6M10 11v6M14 11v6M9 6V4h6v2"/></svg>; }
function PeopleIcon({ size = 16 }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>; }
function BadgeIcon()  { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 7h6M9 11h6M9 15h4"/></svg>; }
function PhoneIcon()  { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c1 .3 1.9.6 2.9.7A2 2 0 0 1 22 16.9z"/></svg>; }
