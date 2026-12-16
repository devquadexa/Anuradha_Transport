import { useState, useEffect } from 'react';

/**
 * Generic paginated data table — custom design system (no MUI).
 * columns: [{ field, headerName, sortable?, render?(row) }]
 * On narrow screens (<700px) renders mobile cards instead of a table row.
 * Pass renderMobileCard(row, index) for a custom card layout (MobileCard).
 */
export default function DataTable({
  columns,
  rows,
  totalCount,
  page,
  pageSize,
  sortBy,
  sortOrder,
  isLoading,
  onPageChange,
  onPageSizeChange,
  onSortChange,
  getRowId = (row) => row.id,
  emptyMessage = 'No records found.',
  renderMobileCard,
}) {
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  // Page numbers: show up to 5 around current
  function pageNums() {
    const nums = [];
    const start = Math.max(1, page - 2);
    const end = Math.min(totalPages, page + 2);
    for (let i = start; i <= end; i++) nums.push(i);
    return nums;
  }

  const renderCell = (col, row) => (col.render ? col.render(row) : row[col.field] ?? '—');

  const sortIcon = (field) => {
    if (sortBy !== field) return <span className="dt-sort-arrow">↕</span>;
    return <span className="dt-sort-arrow" style={{ color: 'var(--navy)' }}>{sortOrder === 'ASC' ? '↑' : '↓'}</span>;
  };

  /* ── Empty / loading state shared between views ── */
  const isEmpty = !isLoading && rows.length === 0;

  return (
    <div className="dt-root">
      <div className="dt-loading-wrap" style={{ minHeight: isEmpty ? 240 : undefined }}>
        {/* Loading overlay */}
        {isLoading && (
          <div className="dt-loading-overlay">
            <div className="dt-spinner" role="status" aria-label="Loading" />
          </div>
        )}

        {/* Empty state */}
        {isEmpty && (
          <div className="dt-empty">
            <div className="dt-empty-icon">
              <GridIcon />
            </div>
            <div className="dt-empty-title">No results</div>
            <div className="dt-empty-sub">{emptyMessage}</div>
          </div>
        )}

        {/* ── Desktop table ── */}
        {!isEmpty && (
          <div className="dt-table-wrap">
            <table className="dt-table">
              <thead>
                <tr>
                  {columns.map((col) => (
                    <th key={col.field}>
                      {col.sortable ? (
                        <button
                          type="button"
                          className={`dt-sort-btn${sortBy === col.field ? ' active' : ''}`}
                          onClick={() => onSortChange?.(col.field)}
                        >
                          {col.headerName}
                          {sortIcon(col.field)}
                        </button>
                      ) : col.headerName}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={getRowId(row)}>
                    {columns.map((col) => (
                      <td key={col.field}>{renderCell(col, row)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Mobile cards ── */}
        {!isEmpty && (
          <div className="dt-cards dt-mobile-only">
            {rows.map((row, idx) => (
              <div key={getRowId(row)}>
                {renderMobileCard ? (
                  renderMobileCard(row, idx)
                ) : (
                  <DefaultCard row={row} columns={columns} />
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalCount > 0 && (
        <div className="dt-pagination">
          <div className="dt-page-size">
            <span>Rows:</span>
            <select value={pageSize} onChange={(e) => onPageSizeChange?.(parseInt(e.target.value, 10))}>
              {[10, 20, 50].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className="dt-pager-info">
              {((page - 1) * pageSize) + 1}–{Math.min(page * pageSize, totalCount)} of {totalCount}
            </span>
            <div className="dt-pager-controls">
              <button className="dt-pager-btn" disabled={page <= 1} onClick={() => onPageChange?.(1)} aria-label="First page">«</button>
              <button className="dt-pager-btn" disabled={page <= 1} onClick={() => onPageChange?.(page - 1)} aria-label="Previous page">‹</button>
              {pageNums().map((n) => (
                <button
                  key={n}
                  className={`dt-pager-btn${n === page ? ' active' : ''}`}
                  onClick={() => onPageChange?.(n)}
                  aria-current={n === page ? 'page' : undefined}
                >
                  {n}
                </button>
              ))}
              <button className="dt-pager-btn" disabled={page >= totalPages} onClick={() => onPageChange?.(page + 1)} aria-label="Next page">›</button>
              <button className="dt-pager-btn" disabled={page >= totalPages} onClick={() => onPageChange?.(totalPages)} aria-label="Last page">»</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* Default auto-generated mobile card when no renderMobileCard is provided */
function DefaultCard({ row, columns }) {
  const labelled   = columns.filter((c) => c.headerName);
  const unlabelled = columns.filter((c) => !c.headerName);
  const renderCell = (col) => (col.render ? col.render(row) : row[col.field] ?? '—');

  return (
    <div className="dt-card">
      <div className="dt-card-body" style={{ padding: '12px 14px' }}>
        {labelled.map((col) => (
          <div key={col.field} className="dt-card-row">
            <span className="dt-card-label">{col.headerName}</span>
            <span className="dt-card-val">{renderCell(col)}</span>
          </div>
        ))}
      </div>
      {unlabelled.length > 0 && (
        <div className="dt-card-foot">
          {unlabelled.map((col) => <span key={col.field}>{renderCell(col)}</span>)}
        </div>
      )}
    </div>
  );
}

function GridIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" />
    </svg>
  );
}
