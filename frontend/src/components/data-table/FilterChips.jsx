/**
 * Horizontally-scrolling filter pills — custom design system (no MUI).
 * Visible on mobile only (hidden on ≥700px where the select dropdown shows).
 * options: [{ value, label }]   value: current value
 */
export default function FilterChips({ options, value, onChange }) {
  return (
    <div className="filter-chips dt-mobile-only" style={{ marginBottom: 4 }}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          className={`filter-chip${value === o.value ? ' active' : ''}`}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
