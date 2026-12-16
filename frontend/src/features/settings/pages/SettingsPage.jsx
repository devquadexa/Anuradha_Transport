import { useState } from 'react';
import PageHeader from '../../../components/layout-elements/PageHeader';
import VehicleSizesSettings from '../components/VehicleSizesSettings';
import TripCostSettings from '../components/TripCostSettings';
import { useAuth } from '../../../context/AuthContext';

/**
 * Settings hub. Each section is a self-contained component gated by a
 * permission; add future settings (rates, defaults, ...) by appending here.
 */
const SECTIONS = [
  { id: 'vehicle-sizes', label: 'Vehicle Sizes', permission: 'vehicles:read', Component: VehicleSizesSettings },
  { id: 'trip-cost', label: 'Trip Cost', permission: 'vehicles:read', Component: TripCostSettings },
];

export default function SettingsPage() {
  const { hasPermission } = useAuth();
  const sections = SECTIONS.filter((s) => !s.permission || hasPermission(s.permission));
  const [activeId, setActiveId] = useState(sections[0]?.id);
  const active = sections.find((s) => s.id === activeId) || sections[0];

  return (
    <div className="page">
      <PageHeader
        icon={<GearIcon />}
        title="Settings"
        description="Configure reference data used across the system."
      />

      {sections.length > 1 && (
        <div className="filter-chips" role="tablist" aria-label="Settings sections">
          {sections.map((s) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={s.id === active?.id}
              className={`filter-chip${s.id === active?.id ? ' active' : ''}`}
              onClick={() => setActiveId(s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>
      )}

      {active ? <active.Component /> : <p style={{ color: 'var(--t3)' }}>You don't have access to any settings.</p>}
    </div>
  );
}

function GearIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </svg>
  );
}
