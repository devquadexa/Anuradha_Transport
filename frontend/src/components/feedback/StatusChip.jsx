/**
 * Status badge — custom design system (no MUI).
 * colorMap maps status string to 'success'|'warning'|'error'|'info'|'primary'|'default'
 */
const DEFAULT_COLOR_MAP = {
  active:   'success',
  inactive: 'default',
  suspended:'error',
};

export default function StatusChip({ status, colorMap = DEFAULT_COLOR_MAP }) {
  const color = colorMap[status] || 'default';
  const label = String(status || '').replace(/_/g, ' ');
  return (
    <span className={`badge badge-${color}`}>{label}</span>
  );
}
