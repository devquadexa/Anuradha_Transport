import { useState, useRef, useEffect } from 'react';
import { useSnackbar } from 'notistack';
import apiClient from '../../../api/client';
import PageHeader from '../../../components/layout-elements/PageHeader';
import DataTable from '../../../components/data-table/DataTable';
import MobileCard from '../../../components/data-table/MobileCard';
import FilterChips from '../../../components/data-table/FilterChips';
import ConfirmDialog from '../../../components/feedback/ConfirmDialog';
import StatusChip from '../../../components/feedback/StatusChip';
import CustomerFormDialog from '../components/CustomerFormDialog';
import LocationFormDialog from '../../locations/components/LocationFormDialog';
import { useCustomersList, useCreateCustomer, useUpdateCustomer, useDeleteCustomer } from '../hooks/useCustomers';
import { useActiveLocations, useCreateLocation, useUpdateLocation, useDeleteLocation } from '../../locations/hooks/useLocations';
import { useAuth } from '../../../context/AuthContext';

const primaryContact = (row) => row.contactPersons?.[0]?.name || row.contactPerson || '';
const STATUS_OPTS = [
  { value: '', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

export default function CustomersListPage() {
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
  const [expandedCustomer, setExpandedCustomer] = useState(null);
  const [locationFormOpen, setLocationFormOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState(null);
  const [locationCustomerId, setLocationCustomerId] = useState(null);
  const [locationCustomer, setLocationCustomer] = useState(null);
  const [deleteLocationTarget, setDeleteLocationTarget] = useState(null);
  const [geocodeDialogOpen, setGeocodeDialogOpen] = useState(false);

  const params = { page, pageSize, search: search || undefined, status: status || undefined, sortBy, sortOrder };
  const { data, isLoading } = useCustomersList(params);
  const { data: allLocations = [] } = useActiveLocations();
  const createCustomer = useCreateCustomer();
  const updateCustomer = useUpdateCustomer();
  const deleteCustomer = useDeleteCustomer();
  const createLocation = useCreateLocation();
  const updateLocation = useUpdateLocation();
  const deleteLocation = useDeleteLocation();

  const handleSortChange = (field) => {
    if (sortBy === field) setSortOrder((p) => p === 'ASC' ? 'DESC' : 'ASC');
    else { setSortBy(field); setSortOrder('ASC'); }
  };

  const openAddLocation = (row) => {
    setLocationCustomerId(row.id); setLocationCustomer(row);
    setEditingLocation(null); setLocationFormOpen(true);
  };

  const handleLocationSubmit = async (values) => {
    try {
      const payload = { ...values, customerId: locationCustomerId };
      if (editingLocation) {
        await updateLocation.mutateAsync({ id: editingLocation.id, payload });
        enqueueSnackbar('Location updated', { variant: 'success' });
      } else {
        await createLocation.mutateAsync(payload);
        enqueueSnackbar('Location created', { variant: 'success' });
      }
      setLocationFormOpen(false); setEditingLocation(null); setLocationCustomer(null);
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Failed to save location', { variant: 'error' });
    }
  };

  const columns = [
    {
      field: 'companyName', headerName: 'Company', sortable: true,
      render: (row) => {
        const customerLocations = allLocations.filter((l) => l.customerId === row.id);
        const isExpanded = expandedCustomer === row.id;
        const canEdit = hasPermission('customers:update');
        const canDelete = hasPermission('customers:delete');
        const canCreate = hasPermission('customers:create');

        return (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{
                width: 34, height: 34, borderRadius: 8, flexShrink: 0,
                background: 'var(--navy)', color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <BizIcon />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, color: 'var(--t1)' }}>{row.companyName}</div>
                {primaryContact(row) && <div style={{ fontSize: '0.8em', color: 'var(--t3)' }}>{primaryContact(row)}</div>}
              </div>
              {customerLocations.length > 0 ? (
                <button
                  type="button"
                  className="btn-icon sm"
                  onClick={(e) => { e.stopPropagation(); setExpandedCustomer(isExpanded ? null : row.id); }}
                  title={isExpanded ? 'Collapse' : 'Show locations'}
                  style={{ gap: 4, fontSize: '0.8em' }}
                >
                  <PinIcon />
                  <span style={{ fontWeight: 600 }}>{customerLocations.length}</span>
                  {isExpanded ? <ChevronUpIcon /> : <ChevronDownIcon />}
                </button>
              ) : canCreate && (
                <button
                  type="button"
                  className="btn-icon sm"
                  title="Add location"
                  onClick={(e) => { e.stopPropagation(); openAddLocation(row); }}
                >
                  <PlusIcon />
                </button>
              )}
            </div>
            {isExpanded && (
              <div style={{ marginTop: 8, marginLeft: 44 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {customerLocations.map((loc) => (
                    <div key={loc.id} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ color: 'var(--navy)', flexShrink: 0 }}><PinIcon /></span>
                      <span style={{ fontWeight: 500, fontSize: '0.85em', flex: 1, minWidth: 0 }}>{loc.name}</span>
                      {canEdit && (
                        <button type="button" className="btn-icon sm" title="Edit" onClick={(e) => { e.stopPropagation(); setEditingLocation(loc); setLocationCustomerId(row.id); setLocationCustomer(row); setLocationFormOpen(true); }}>
                          <EditIcon size={12} />
                        </button>
                      )}
                      {canDelete && (
                        <button type="button" className="btn-icon sm danger" title="Delete location" onClick={(e) => { e.stopPropagation(); setDeleteLocationTarget(loc); }}>
                          <TrashIcon size={12} />
                        </button>
                      )}
                    </div>
                  ))}
                  {canCreate && (
                    <button type="button" className="btn btn-secondary" style={{ alignSelf: 'flex-start', marginTop: 4, fontSize: '0.82em', padding: '4px 10px', height: 'auto' }}
                      onClick={(e) => { e.stopPropagation(); openAddLocation(row); }}>
                      <PlusIcon /> Add Location
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      },
    },
    { field: 'phone', headerName: 'Phone', render: (row) => row.phone || '—' },
    {
      field: 'address', headerName: 'Address',
      render: (row) => {
        const parts = [row.addressLine1, row.addressLine2, row.city, row.country].filter(Boolean);
        const fullAddress = parts.join(', ');
        if (!fullAddress) return '—';
        const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress)}`;
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, maxWidth: 240 }}>
            <span style={{ fontSize: '0.88em', flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={fullAddress}>{fullAddress}</span>
            <a href={mapsUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="btn-icon sm" title="Open in Google Maps">
              <MapIcon />
            </a>
          </div>
        );
      },
    },
    { field: 'city', headerName: 'City', sortable: true, render: (row) => row.city || '—' },
    { field: 'status', headerName: 'Status', sortable: true, render: (row) => <StatusChip status={row.status} /> },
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

  const renderMobileCard = (row) => {
    const customerLocations = allLocations.filter((l) => l.customerId === row.id);
    const isExpanded = expandedCustomer === row.id;
    const fullAddress = [row.addressLine1, row.addressLine2, row.city, row.country].filter(Boolean).join(', ');
    const mapsUrl = fullAddress ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress)}` : null;
    const canEdit = hasPermission('customers:update');
    const canDelete = hasPermission('customers:delete');
    const canCreate = hasPermission('customers:create');

    return (
      <MobileCard
        accent={row.status === 'active' ? 'success' : 'default'}
        icon={<BizIcon />}
        title={row.companyName}
        subtitle={primaryContact(row)}
        badge={<StatusChip status={row.status} />}
        lines={[
          row.phone && { icon: <PhoneIcon />, content: <a href={`tel:${row.phone}`} style={{ color: 'inherit', textDecoration: 'none' }}>{row.phone}</a> },
          fullAddress && {
            icon: <PinIcon />,
            content: fullAddress,
            trailing: mapsUrl && (
              <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="btn-icon sm" style={{ padding: 2 }} title="Maps">
                <MapIcon />
              </a>
            ),
          },
        ]}
        footer={
          customerLocations.length > 0 ? (
            <button type="button" className="btn-icon sm" style={{ gap: 4, fontSize: '0.82em' }}
              onClick={() => setExpandedCustomer(isExpanded ? null : row.id)}>
              <PinIcon />
              <span style={{ fontWeight: 600 }}>{customerLocations.length} location{customerLocations.length !== 1 ? 's' : ''}</span>
              {isExpanded ? <ChevronUpIcon /> : <ChevronDownIcon />}
            </button>
          ) : canCreate && (
            <button type="button" className="btn btn-secondary" style={{ fontSize: '0.82em', padding: '4px 10px', height: 'auto' }}
              onClick={() => openAddLocation(row)}>
              <PlusIcon /> Add Location
            </button>
          )
        }
        actions={
          <div style={{ display: 'flex', gap: 6 }}>
            {canEdit && <button type="button" className="btn-icon sm" title="Edit" onClick={() => { setEditing(row); setFormOpen(true); }}><EditIcon /></button>}
            {canDelete && <button type="button" className="btn-icon sm danger" title="Delete" onClick={() => setDeleteTarget(row)}><TrashIcon /></button>}
          </div>
        }
      >
        {isExpanded && (
          <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 4 }}>
            {customerLocations.map((loc) => (
              <div key={loc.id} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ color: 'var(--navy)', flexShrink: 0 }}><PinIcon /></span>
                <span style={{ fontWeight: 500, fontSize: '0.85em', flex: 1, minWidth: 0 }}>{loc.name}</span>
                {canEdit && <button type="button" className="btn-icon sm" title="Edit location" onClick={() => { setEditingLocation(loc); setLocationCustomerId(row.id); setLocationCustomer(row); setLocationFormOpen(true); }}><EditIcon size={12} /></button>}
                {canDelete && <button type="button" className="btn-icon sm danger" title="Delete location" onClick={() => setDeleteLocationTarget(loc)}><TrashIcon size={12} /></button>}
              </div>
            ))}
            {canCreate && (
              <button type="button" className="btn btn-secondary" style={{ alignSelf: 'flex-start', fontSize: '0.82em', padding: '4px 10px', height: 'auto', marginTop: 4 }}
                onClick={() => openAddLocation(row)}>
                <PlusIcon /> Add Location
              </button>
            )}
          </div>
        )}
      </MobileCard>
    );
  };

  return (
    <div className="page">
      <PageHeader
        icon={<BizIcon size={22} />}
        title="Customer Management"
        description="Manage client companies your transport operations serve."
        actions={
          <div style={{ display: 'flex', gap: 8 }}>
            {hasPermission('customers:update') && (
              <button type="button" className="btn btn-secondary" onClick={() => setGeocodeDialogOpen(true)}>
                <PinIcon /> Add Map Locations
              </button>
            )}
            {hasPermission('customers:create') && (
              <button type="button" className="btn btn-primary" onClick={() => { setEditing(null); setFormOpen(true); }}>
                <PlusIcon /> New Customer
              </button>
            )}
          </div>
        }
      />

      <div className="filter-row">
        <div className="search-wrap" style={{ flex: 1, maxWidth: 420 }}>
          <span className="search-icon"><SearchIcon /></span>
          <input
            className="field-input"
            type="search"
            placeholder="Search by company, contact, phone or email…"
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
        emptyMessage="No customers found. Create your first customer to get started."
      />

      <CustomerFormDialog
        open={formOpen}
        customer={editing}
        submitting={createCustomer.isPending || updateCustomer.isPending}
        onSubmit={async (values) => {
          try {
            if (editing) {
              await updateCustomer.mutateAsync({ id: editing.id, payload: values });
              enqueueSnackbar('Customer updated successfully', { variant: 'success' });
            } else {
              await createCustomer.mutateAsync(values);
              enqueueSnackbar('Customer created successfully', { variant: 'success' });
            }
            setFormOpen(false); setEditing(null);
          } catch (err) {
            enqueueSnackbar(err.response?.data?.message || 'Something went wrong', { variant: 'error' });
          }
        }}
        onClose={() => { setFormOpen(false); setEditing(null); }}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete customer"
        message={`Delete ${deleteTarget?.companyName}? This action cannot be undone.`}
        loading={deleteCustomer.isPending}
        onConfirm={async () => {
          try {
            await deleteCustomer.mutateAsync(deleteTarget.id);
            enqueueSnackbar('Customer deleted successfully', { variant: 'success' });
            setDeleteTarget(null);
          } catch (err) {
            enqueueSnackbar(err.response?.data?.message || 'Failed to delete customer', { variant: 'error' });
          }
        }}
        onClose={() => setDeleteTarget(null)}
      />

      <LocationFormDialog
        open={locationFormOpen}
        location={editingLocation ? { ...editingLocation, customerId: locationCustomerId } : null}
        customer={locationCustomer}
        submitting={createLocation.isPending || updateLocation.isPending}
        onSubmit={handleLocationSubmit}
        onClose={() => { setLocationFormOpen(false); setEditingLocation(null); setLocationCustomer(null); }}
      />

      <ConfirmDialog
        open={!!deleteLocationTarget}
        title="Delete location"
        message={`Delete "${deleteLocationTarget?.name}"? This cannot be undone.`}
        loading={deleteLocation.isPending}
        onConfirm={async () => {
          try {
            await deleteLocation.mutateAsync(deleteLocationTarget.id);
            enqueueSnackbar('Location deleted', { variant: 'success' });
            setDeleteLocationTarget(null);
          } catch (err) {
            enqueueSnackbar(err.response?.data?.message || 'Failed to delete location', { variant: 'error' });
          }
        }}
        onClose={() => setDeleteLocationTarget(null)}
      />

      <GeocodeBatchDialog
        open={geocodeDialogOpen}
        onClose={() => setGeocodeDialogOpen(false)}
        onDone={() => { setGeocodeDialogOpen(false); enqueueSnackbar('Map locations added successfully', { variant: 'success' }); }}
      />
    </div>
  );
}

function PlusIcon()           { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>; }
function SearchIcon()         { return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>; }
function EditIcon({ size=15 }){ return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z"/></svg>; }
function TrashIcon({ size=15 }){ return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M19 6l-1 14H6L5 6M10 11v6M14 11v6M9 6V4h6v2"/></svg>; }
function BizIcon({ size=16 }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/><line x1="12" y1="12" x2="12" y2="12.01"/></svg>; }
function PinIcon()            { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>; }
function MapIcon()            { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>; }
function PhoneIcon()          { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c1 .3 1.9.6 2.9.7A2 2 0 0 1 22 16.9z"/></svg>; }
function ChevronDownIcon()    { return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>; }
function ChevronUpIcon()      { return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M18 15l-6-6-6 6"/></svg>; }
function SpinIcon()           { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true" style={{ animation: 'spin 0.8s linear infinite' }}><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>; }

function GeocodeBatchDialog({ open, onClose, onDone }) {
  const [step, setStep] = useState('idle'); // idle | preparing | running | done | stopped
  const [totalCustomers, setTotalCustomers] = useState(0);
  const [toProcess, setToProcess] = useState([]);
  const [progress, setProgress] = useState({ current: 0, currentName: '', success: 0, failed: 0 });
  const stopRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    setStep('preparing');
    setToProcess([]);
    setTotalCustomers(0);
    setProgress({ current: 0, currentName: '', success: 0, failed: 0 });
    stopRef.current = false;

    const prepare = async () => {
      try {
        // Fetch all customers across all pages
        let page = 1;
        let customers = [];
        while (true) {
          const res = await apiClient.get('/customers', { params: { page, pageSize: 100 } });
          const rows = res.data.data || [];
          customers = [...customers, ...rows];
          const total = res.data.meta?.total ?? 0;
          if (customers.length >= total || rows.length < 100) break;
          page++;
        }

        // Fetch all existing locations to know which customers already have one
        const locRes = await apiClient.get('/locations/active');
        const locations = locRes.data.data || [];
        const customerIdsWithLocation = new Set(locations.map((l) => l.customerId).filter(Boolean));

        // Keep only customers that have an address but no location yet
        const need = customers.filter(
          (c) => (c.addressLine1 || c.city) && !customerIdsWithLocation.has(c.id)
        );

        setTotalCustomers(customers.length);
        setToProcess(need);
        setStep('idle');
      } catch {
        setStep('idle');
      }
    };

    prepare();
  }, [open]);

  const handleStart = async () => {
    if (toProcess.length === 0) return;
    setStep('running');
    stopRef.current = false;

    for (let i = 0; i < toProcess.length; i++) {
      if (stopRef.current) { setStep('stopped'); return; }

      const customer = toProcess[i];
      setProgress((p) => ({ ...p, current: i + 1, currentName: customer.companyName }));

      const addressParts = [customer.addressLine1, customer.addressLine2, customer.city, customer.country || 'Sri Lanka'].filter(Boolean);
      const addressStr = addressParts.join(', ');

      const nominatimFetch = async (query) => {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1&countrycodes=lk`,
          { headers: { 'User-Agent': 'AnutadhaTMS/1.0' } }
        );
        const data = await res.json();
        return Array.isArray(data) && data.length > 0 ? data[0] : null;
      };

      const createLocation = async (hit, usedCity) => {
        const lat = parseFloat(hit.lat);
        const lng = parseFloat(hit.lon);
        const locationName = [customer.companyName, customer.city].filter(Boolean).join(', ').substring(0, 150);
        await apiClient.post('/locations', {
          customerId: customer.id,
          name: locationName,
          address: (usedCity ? customer.city : addressStr).substring(0, 255),
          latitude: lat,
          longitude: lng,
          contactName: (customer.contactPersons?.[0]?.name || customer.contactPerson || null),
          contactPhone: (customer.contactPersons?.[0]?.phone || customer.phone || null),
          isActive: true,
        });
        setProgress((p) => ({ ...p, success: p.success + 1 }));
      };

      try {
        // Attempt 1: full address
        const q1 = addressStr.toLowerCase().includes('sri lanka') ? addressStr : `${addressStr}, Sri Lanka`;
        let hit = await nominatimFetch(q1);

        if (hit) {
          await createLocation(hit, false);
        } else if (customer.city) {
          // Attempt 2: city name only (rate-limit pause before second request)
          await new Promise((r) => setTimeout(r, 1100));
          if (!stopRef.current) {
            hit = await nominatimFetch(`${customer.city}, Sri Lanka`);
            if (hit) {
              await createLocation(hit, true);
            } else {
              setProgress((p) => ({ ...p, failed: p.failed + 1 }));
            }
          }
        } else {
          setProgress((p) => ({ ...p, failed: p.failed + 1 }));
        }
      } catch {
        setProgress((p) => ({ ...p, failed: p.failed + 1 }));
      }

      // Nominatim rate limit: 1 req/sec
      if (i < toProcess.length - 1 && !stopRef.current) {
        await new Promise((r) => setTimeout(r, 1100));
      }
    }

    if (!stopRef.current) setStep('done');
  };

  if (!open) return null;

  const pct = toProcess.length > 0 ? Math.round((progress.current / toProcess.length) * 100) : 0;
  // Each customer needs 1 request; if address fails it needs a 2nd (city fallback) → worst case 2.2s each
  const estSec = Math.ceil(toProcess.length * 2.2);

  return (
    <div
      role="dialog"
      aria-modal="true"
      style={{ position: 'fixed', inset: 0, zIndex: 1300, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
      onClick={step === 'running' ? undefined : onClose}
    >
      <div
        style={{ background: 'var(--surface)', borderRadius: 'var(--r-lg)', boxShadow: '0 8px 40px rgba(0,0,0,0.22)', width: '100%', maxWidth: 480, overflow: 'hidden' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 20px 14px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700, fontSize: '1em', color: 'var(--t1)' }}>
            <span style={{ color: 'var(--navy)' }}><PinIcon /></span>
            Add Map Locations to Customers
          </div>
          {step !== 'running' && (
            <button className="btn-icon sm" onClick={onClose} aria-label="Close" style={{ fontSize: '1.2em', lineHeight: 1 }}>✕</button>
          )}
        </div>

        {/* Body */}
        <div style={{ padding: '20px 20px 8px' }}>
          {step === 'preparing' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--t3)', padding: '12px 0' }}>
              <SpinIcon /> Loading customers…
            </div>
          )}

          {step === 'idle' && toProcess.length === 0 && totalCustomers > 0 && (
            <div style={{ textAlign: 'center', padding: '12px 0' }}>
              <div style={{ fontSize: '2em', marginBottom: 6 }}>✅</div>
              <div style={{ fontWeight: 700, color: 'var(--t1)', marginBottom: 4 }}>All customers already have map locations</div>
              <div style={{ color: 'var(--t3)', fontSize: '0.88em' }}>
                All {totalCustomers} customers with addresses have map pins. Nothing to do.
              </div>
            </div>
          )}

          {step === 'idle' && toProcess.length > 0 && (
            <div>
              <div style={{ marginBottom: 14 }}>
                <span style={{ fontWeight: 700, color: 'var(--navy)', fontSize: '1.15em' }}>{toProcess.length}</span>
                {' '}of{' '}
                <span style={{ fontWeight: 600 }}>{totalCustomers}</span>
                {' '}customers need a map location.
              </div>
              <div style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 'var(--r-md)', padding: '12px 14px', fontSize: '0.85em', color: 'var(--t3)', lineHeight: 1.5 }}>
                Each customer's address is geocoded via OpenStreetMap (Nominatim). If the full address isn't found, it automatically retries using just the city name.
                Rate-limited to 1 request/second — worst-case approximately{' '}
                <strong style={{ color: 'var(--t1)' }}>{Math.floor(estSec / 60)} min {estSec % 60} sec</strong>.
              </div>
            </div>
          )}

          {step === 'running' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84em', color: 'var(--t3)', marginBottom: 6 }}>
                <span>Processing {progress.current} of {toProcess.length}</span>
                <span style={{ fontWeight: 600 }}>{pct}%</span>
              </div>
              <div style={{ background: 'var(--border)', borderRadius: 100, height: 7, overflow: 'hidden', marginBottom: 12 }}>
                <div style={{ background: 'var(--navy)', height: '100%', width: `${pct}%`, transition: 'width 0.4s ease', borderRadius: 100 }} />
              </div>
              <div style={{ fontSize: '0.88em', color: 'var(--t1)', fontWeight: 500, marginBottom: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {progress.currentName}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <span style={{ background: '#dcfce7', color: '#166534', borderRadius: 6, padding: '2px 10px', fontSize: '0.82em', fontWeight: 600 }}>
                  ✓ {progress.success} located
                </span>
                {progress.failed > 0 && (
                  <span style={{ background: '#fee2e2', color: '#991b1b', borderRadius: 6, padding: '2px 10px', fontSize: '0.82em', fontWeight: 600 }}>
                    ✗ {progress.failed} not found
                  </span>
                )}
              </div>
            </div>
          )}

          {(step === 'done' || step === 'stopped') && (
            <div>
              <div style={{ fontWeight: 700, fontSize: '1em', color: step === 'done' ? 'var(--success)' : 'var(--warning)', marginBottom: 12 }}>
                {step === 'done' ? '✓ Completed!' : `⏸ Stopped at ${progress.current} of ${toProcess.length}`}
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ background: '#dcfce7', color: '#166534', borderRadius: 6, padding: '3px 12px', fontSize: '0.85em', fontWeight: 600 }}>
                  ✓ {progress.success} located
                </span>
                {progress.failed > 0 && (
                  <span style={{ background: '#fee2e2', color: '#991b1b', borderRadius: 6, padding: '3px 12px', fontSize: '0.85em', fontWeight: 600 }}>
                    ✗ {progress.failed} could not geocode
                  </span>
                )}
              </div>
              {progress.failed > 0 && (
                <div style={{ marginTop: 10, fontSize: '0.82em', color: 'var(--t3)' }}>
                  Customers that could not be geocoded may have vague or unrecognised addresses.
                  You can add their locations manually using the + button on each customer row.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '14px 20px 18px', borderTop: '1px solid var(--border)', marginTop: 16 }}>
          {step !== 'running' && (
            <button className="btn btn-secondary" onClick={step === 'done' ? onDone : onClose}>
              {step === 'done' ? 'Done' : 'Close'}
            </button>
          )}
          {step === 'idle' && toProcess.length > 0 && (
            <button className="btn btn-primary" onClick={handleStart}>
              <PinIcon /> Start Geocoding
            </button>
          )}
          {step === 'running' && (
            <button className="btn btn-secondary" style={{ color: 'var(--error)', borderColor: 'var(--error)' }} onClick={() => { stopRef.current = true; setStep('stopped'); }}>
              Stop
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
