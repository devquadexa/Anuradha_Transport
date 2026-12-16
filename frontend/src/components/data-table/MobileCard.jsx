/**
 * Shared mobile list card — custom design system (no MUI).
 * accent: 'success'|'warning'|'error'|'info'|'primary'|null
 * icon: node or string (initials)
 * title, subtitle, badge, lines:[{icon,content,trailing}], footer, actions, children
 */
const VALID_ACCENTS = ['success', 'warning', 'error', 'info', 'primary'];

export default function MobileCard({ accent, icon, title, subtitle, badge, lines = [], footer, actions, children }) {
  const accentClass = VALID_ACCENTS.includes(accent) ? ` mc-${accent}` : '';
  return (
    <div className={`mc-root${accentClass}`}>
      {/* Head */}
      <div className="mc-head">
        <div className="mc-icon">{icon}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="mc-title truncate">{title}</div>
          {subtitle && <div className="mc-sub truncate">{subtitle}</div>}
        </div>
        {badge && <div style={{ flexShrink: 0 }}>{badge}</div>}
      </div>

      {/* Detail lines */}
      {lines.some(Boolean) && (
        <div className="mc-lines">
          {lines.filter((l) => l && l.content).map((l, i) => (
            <div key={i} className="mc-line">
              {l.icon && <span className="mc-line-icon">{l.icon}</span>}
              {typeof l.content === 'string'
                ? <span className="mc-line-text">{l.content}</span>
                : <div style={{ flex: 1, minWidth: 0 }}>{l.content}</div>}
              {l.trailing}
            </div>
          ))}
        </div>
      )}

      {/* Footer / actions */}
      {(footer || actions) && (
        <div className="mc-foot">
          <div>{footer}</div>
          <div className="mc-actions">{actions}</div>
        </div>
      )}

      {children}
    </div>
  );
}
