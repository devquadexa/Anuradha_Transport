import { Link } from 'react-router-dom';

/**
 * Consistent page header — custom design system (no MUI).
 * Props: title, description, breadcrumbs, actions, icon
 */
export default function PageHeader({ title, description, breadcrumbs = [], actions = null, icon = null }) {
  return (
    <div className="ph-root">
      {breadcrumbs.length > 0 && (
        <nav className="ph-breadcrumb" aria-label="Breadcrumb">
          {breadcrumbs.map((bc, i) => (
            <span key={bc.label} style={{ display: 'contents' }}>
              {i > 0 && <span style={{ color: 'var(--t4)' }}>›</span>}
              {bc.path ? (
                <Link to={bc.path}>{bc.label}</Link>
              ) : (
                <span style={{ color: 'var(--t1)', fontWeight: 600 }}>{bc.label}</span>
              )}
            </span>
          ))}
        </nav>
      )}

      <div className="ph-row">
        <div className="ph-left">
          {icon && <div className="ph-icon">{icon}</div>}
          <div style={{ minWidth: 0 }}>
            <h1 className="ph-title">{title}</h1>
            {description && <p className="ph-desc">{description}</p>}
          </div>
        </div>
        {actions && <div style={{ flexShrink: 0 }}>{actions}</div>}
      </div>
    </div>
  );
}
