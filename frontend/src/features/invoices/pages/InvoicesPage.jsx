import { useState, useRef, useCallback } from 'react';
import PageHeader from '../../../components/layout-elements/PageHeader';
import { useTripsList } from '../../trips/hooks/useTrips';

export default function InvoicesPage() {
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [expandedTrip, setExpandedTrip] = useState(null);

  const params = {
    page,
    pageSize: 10,
    status: 'completed',
    approvalStatus: 'approved',
    sortBy: 'completedAt',
    sortOrder: 'DESC',
    ...(search && { search }),
    ...(dateFrom && { dateFrom }),
    ...(dateTo && { dateTo }),
  };

  const { data, isLoading, isError } = useTripsList(params);
  const trips = data?.data || [];
  const meta = data?.meta || {};
  const totalPages = meta.totalPages || 1;

  return (
    <div className="page">
      <PageHeader
        icon={<ReceiptIcon size={22} />}
        title="Invoices"
        description="Completed and approved trips ready for invoicing."
      />

      {/* Filters */}
      <div className="filter-row" style={{ flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
        <div className="search-wrap" style={{ flex: '1 1 240px', maxWidth: 320 }}>
          <span className="search-icon"><SearchIcon /></span>
          <input
            className="field-input"
            type="search"
            placeholder="Search by trip number…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <div>
            <label style={{ fontSize: '0.78em', color: 'var(--t3)', display: 'block', marginBottom: 2 }}>From</label>
            <input
              type="date"
              className="field-input"
              style={{ width: 160 }}
              value={dateFrom}
              onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
            />
          </div>
          <div>
            <label style={{ fontSize: '0.78em', color: 'var(--t3)', display: 'block', marginBottom: 2 }}>To</label>
            <input
              type="date"
              className="field-input"
              style={{ width: 160 }}
              value={dateTo}
              onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
            />
          </div>
        </div>
      </div>

      {/* Loading */}
      {isLoading && (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '48px 0' }}>
          <div className="dt-spinner" role="status" aria-label="Loading" />
        </div>
      )}

      {/* Error */}
      {isError && (
        <div className="card" style={{ color: 'var(--error)', background: 'var(--error-bg)', borderColor: 'var(--error)', padding: '14px 18px' }}>
          Failed to load invoices. Please try again.
        </div>
      )}

      {/* Empty */}
      {!isLoading && !isError && trips.length === 0 && (
        <div className="card" style={{ textAlign: 'center', padding: '48px 24px', color: 'var(--t3)' }}>
          No completed and approved trips found.
        </div>
      )}

      {/* Invoice cards */}
      {!isLoading && trips.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {trips.map((trip) => (
            <TripInvoiceCard
              key={trip.id}
              trip={trip}
              expanded={expandedTrip === trip.id}
              onToggle={() => setExpandedTrip((prev) => prev === trip.id ? null : trip.id)}
            />
          ))}

          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 6, paddingTop: 8 }}>
              <button className="dt-pager-btn" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>‹</button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                <button key={n} className={`dt-pager-btn${n === page ? ' active' : ''}`} onClick={() => setPage(n)}>{n}</button>
              ))}
              <button className="dt-pager-btn" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>›</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function TripInvoiceCard({ trip, expanded, onToggle }) {
  const invoiceRef = useRef(null);

  const handlePrint = useCallback(() => {
    const content = invoiceRef.current;
    if (!content) return;
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>Invoice - ${trip.tripNumber}</title>
          <style>
            body { font-family: 'Instrument Sans', Arial, sans-serif; padding: 32px; color: #333; }
            .invoice-header { border-bottom: 2px solid #1E3A8A; padding-bottom: 16px; margin-bottom: 16px; }
            .invoice-title { font-size: 24px; font-weight: 700; color: #1E3A8A; margin: 0; }
            .trip-number { font-size: 14px; color: #666; }
            .detail-row { margin-bottom: 6px; font-size: 14px; }
            .detail-label { font-weight: 600; }
            table { width: 100%; border-collapse: collapse; margin-top: 16px; }
            th, td { border: 1px solid #ddd; padding: 10px 12px; text-align: left; font-size: 13px; }
            th { background-color: #f5f5f5; font-weight: 600; }
            .total-row { font-weight: 700; background-color: #EEF2FF; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>${content.innerHTML}</body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    printWindow.close();
  }, [trip.tripNumber]);

  const totalMileage = (trip.stops || []).reduce((sum, s) => sum + (s.driverMileage || 0), 0);
  const driverName = trip.driver ? `${trip.driver.firstName} ${trip.driver.lastName}` : 'N/A';

  return (
    <div className="card" style={{ overflow: 'hidden', padding: 0 }}>
      {/* Summary row */}
      <div
        style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 18px', cursor: 'pointer' }}
        onClick={onToggle}
      >
        <button type="button" className="btn-icon sm" aria-expanded={expanded}>
          {expanded ? <ChevronUpIcon /> : <ChevronDownIcon />}
        </button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 700, color: 'var(--t1)' }}>{trip.tripNumber}</span>
            <span className="badge badge-primary">{trip.customer?.companyName || 'Unknown'}</span>
            <span style={{ color: 'var(--t3)', fontSize: '0.88em' }}>{trip.origin} → {trip.destination}</span>
          </div>
          <div style={{ fontSize: '0.8em', color: 'var(--t3)', marginTop: 2 }}>
            {trip.scheduledDate ? new Date(trip.scheduledDate).toLocaleDateString() : ''}
            {' · '}Driver: {driverName}
            {' · '}Total: {totalMileage.toFixed(1)} km
          </div>
        </div>
        {expanded && (
          <button
            type="button"
            className="btn-icon sm"
            title="Print Invoice"
            onClick={(e) => { e.stopPropagation(); handlePrint(); }}
          >
            <PrintIcon />
          </button>
        )}
      </div>

      {/* Expanded invoice */}
      {expanded && (
        <>
          <div style={{ height: 1, background: 'var(--border)' }} />
          <div ref={invoiceRef} style={{ padding: '20px 24px' }}>
            <div className="invoice-header" style={{ borderBottom: '2px solid var(--navy)', paddingBottom: 14, marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="invoice-title" style={{ fontSize: '1.4em', fontWeight: 700, color: 'var(--navy)' }}>INVOICE</span>
              <span className="trip-number" style={{ color: 'var(--t3)', fontWeight: 600 }}>{trip.tripNumber}</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 20 }}>
              {[
                ['Date', trip.scheduledDate ? new Date(trip.scheduledDate).toLocaleDateString() : 'N/A'],
                ['Customer', trip.customer?.companyName || 'N/A'],
                ['Driver', driverName + (trip.driver?.vehicleNumber ? ` | Vehicle: ${trip.driver.vehicleNumber}` : '')],
                ['Route', `${trip.origin} → ${trip.destination}`],
              ].map(([label, value]) => (
                <div key={label} className="detail-row" style={{ fontSize: '0.9em' }}>
                  <span className="detail-label" style={{ fontWeight: 600 }}>{label}: </span>
                  <span>{value}</span>
                </div>
              ))}
            </div>

            <div className="dt-table-wrap">
              <table className="dt-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Location</th>
                    <th>Mileage</th>
                    <th>Invoice Numbers</th>
                  </tr>
                </thead>
                <tbody>
                  {(trip.stops || []).map((stop, i) => (
                    <tr key={stop.id || i}>
                      <td>{i + 1}</td>
                      <td>{stop.locationName || 'N/A'}</td>
                      <td>{stop.driverMileage != null ? `${stop.driverMileage.toFixed(1)} km` : '—'}</td>
                      <td>{stop.invoices?.length > 0 ? stop.invoices.join(', ') : '—'}</td>
                    </tr>
                  ))}
                  <tr className="total-row" style={{ background: 'var(--navy-muted)', fontWeight: 700 }}>
                    <td colSpan={2}>TOTAL MILEAGE</td>
                    <td>{totalMileage.toFixed(1)} km</td>
                    <td />
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function SearchIcon()         { return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>; }
function ReceiptIcon({ size=16 }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>; }
function PrintIcon()          { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>; }
function ChevronDownIcon()    { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>; }
function ChevronUpIcon()      { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M18 15l-6-6-6 6"/></svg>; }
