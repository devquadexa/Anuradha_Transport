import { useState, useRef, useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeModeContext';
import { useFontSize, FS_LEVELS } from '../contexts/FontSizeContext';
import './DashboardLayout.css';

const FONT = "'Instrument Sans', system-ui, sans-serif";

const ROLE_LABEL = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  DRIVER: 'Driver',
};

function initials(user) {
  if (!user) return '?';
  return ((user.firstName?.[0] || '') + (user.lastName?.[0] || '')).toUpperCase() || '?';
}

/* ── Icons ── */
function GridIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" />
    </svg>
  );
}
function TruckIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 6h11v10H3z" /><path d="M14 10h4l3 3v3h-7" />
      <circle cx="7" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" />
    </svg>
  );
}
function VehicleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      <path d="M2 7h12v9H2z" /><path d="M14 10h3.5L21 13v3h-7" />
      <circle cx="6.5" cy="17.5" r="1.8" /><circle cx="17.5" cy="17.5" r="1.8" />
      <path d="M5 10h6" />
    </svg>
  );
}
function PinIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="2.5" />
      <path d="M12 1v3M12 20v3M1 12h3M20 12h3" strokeLinecap="round" />
    </svg>
  );
}
function DriverIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <circle cx="10" cy="8" r="4" /><path d="M3 21c0-3.9 3.1-6 7-6s7 2.1 7 6" />
      <path d="M17 11l2 2 4-4" strokeLinecap="round" />
    </svg>
  );
}
function CustomersIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 7h2M14 7h2M8 11h2M14 11h2M8 15h2M14 15h2" />
    </svg>
  );
}
function ReportsIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
    </svg>
  );
}
function SettingsIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2.2" /><circle cx="8" cy="17" r="2.2" />
    </svg>
  );
}
function UsersIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" />
      <path d="M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14c1.8.8 3 2.7 3 5" />
    </svg>
  );
}
function ChevronDown() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M6 9l6 6 6-6" strokeLinecap="round" />
    </svg>
  );
}
function ChevronRight() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M9 6l6 6-6 6" strokeLinecap="round" />
    </svg>
  );
}
function BellIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" />
    </svg>
  );
}
function SunIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}
function MoonIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}
function SearchIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" />
    </svg>
  );
}
function GpsIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /><circle cx="12" cy="12" r="8" strokeDasharray="2 4" />
    </svg>
  );
}
function HamburgerIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M3 12h18M3 6h18M3 18h18" />
    </svg>
  );
}
function LogoutIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="M16 17l5-5-5-5M21 12H9" />
    </svg>
  );
}

export default function DashboardLayout() {
  const { user, logout, hasPermission } = useAuth();
  const { mode, toggleMode } = useThemeMode();
  const { level, change, levels } = useFontSize();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [tripsOpen, setTripsOpen] = useState(true);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [fsOpen, setFsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const fsRef = useRef(null);

  const handleLogout = async () => {
    setDropdownOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  // Close dropdowns on outside click
  useEffect(() => {
    function handler(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setDropdownOpen(false);
      if (fsRef.current && !fsRef.current.contains(e.target)) setFsOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const sidebar = (
    <aside
      className={`dl-sidebar${sidebarOpen ? ' dl-sidebar-open' : ''}`}
      style={S.sidebar}
    >
      {/* Brand */}
      <div style={S.brand}>
        <div style={S.brandIcon}>
          <TruckIcon />
        </div>
        <div>
          <div style={S.brandName}>Anuradha</div>
          <div style={S.brandSub}>Transport Management</div>
        </div>
      </div>

      {/* Nav */}
      <nav aria-label="Main navigation" style={S.nav}>
        {/* OPERATIONS */}
        <div style={S.navLabel}>Operations</div>

        <NavLink to="/" end className={({ isActive }) => `dl-nav-link${isActive ? ' active' : ''}`} style={S.navItem}>
          <GridIcon />
          Dashboard
        </NavLink>

        {hasPermission('trips:read') && (
          <>
            <button
              type="button"
              onClick={() => setTripsOpen((o) => !o)}
              className="dl-nav-link"
              style={{ ...S.navItem, border: 0, cursor: 'pointer', width: '100%', textAlign: 'left' }}
            >
              <TruckIcon />
              <span style={{ flex: 1 }}>Trips</span>
              {tripsOpen ? <ChevronDown /> : <ChevronRight />}
            </button>
            {tripsOpen && (
              <>
                <NavLink to="/trips" end className={({ isActive }) => `dl-sub-link${isActive ? ' active' : ''}`}>
                  All trips
                </NavLink>
                <NavLink to="/trips/schedule" className={({ isActive }) => `dl-sub-link${isActive ? ' active' : ''}`}>
                  Schedule
                </NavLink>
              </>
            )}
          </>
        )}

        {hasPermission('trips:update') && (
          <NavLink to="/live-tracking" className={({ isActive }) => `dl-nav-link${isActive ? ' active' : ''}`} style={S.navItem}>
            <PinIcon />
            <span style={{ flex: 1 }}>Live tracking</span>
            <span style={S.liveBadge}>LIVE</span>
          </NavLink>
        )}

        {hasPermission('trips:read') && (
          <NavLink to="/driver-tracking" className={({ isActive }) => `dl-nav-link${isActive ? ' active' : ''}`} style={S.navItem}>
            <GpsIcon />
            My GPS
          </NavLink>
        )}

        {hasPermission('drivers:read') && (
          <NavLink to="/driver-status" className={({ isActive }) => `dl-nav-link${isActive ? ' active' : ''}`} style={S.navItem}>
            <DriverIcon />
            Driver status
          </NavLink>
        )}

        {/* BUSINESS */}
        <div style={S.navLabel}>Business</div>

        {hasPermission('customers:read') && (
          <NavLink to="/customers" className={({ isActive }) => `dl-nav-link${isActive ? ' active' : ''}`} style={S.navItem}>
            <CustomersIcon />
            Customers
          </NavLink>
        )}

        {hasPermission('vehicles:read') && (
          <NavLink to="/vehicles" className={({ isActive }) => `dl-nav-link${isActive ? ' active' : ''}`} style={S.navItem}>
            <VehicleIcon />
            Vehicles
          </NavLink>
        )}

        {hasPermission('trips:read') && (
          <NavLink to="/business-trips" className={({ isActive }) => `dl-nav-link${isActive ? ' active' : ''}`} style={S.navItem}>
            <ReportsIcon />
            Reports
          </NavLink>
        )}

        {/* ADMINISTRATION */}
        {(hasPermission('users:read') || hasPermission('vehicles:read')) && (
          <>
            <div style={S.navLabel}>Administration</div>
            {hasPermission('users:read') && (
              <NavLink to="/users" className={({ isActive }) => `dl-nav-link${isActive ? ' active' : ''}`} style={S.navItem}>
                <UsersIcon />
                Users
              </NavLink>
            )}
            {hasPermission('vehicles:read') && (
              <NavLink to="/settings" className={({ isActive }) => `dl-nav-link${isActive ? ' active' : ''}`} style={S.navItem}>
                <SettingsIcon />
                Settings
              </NavLink>
            )}
          </>
        )}
      </nav>

      {/* User footer */}
      <div style={S.userFooter}>
        <div style={S.userAvatar}>{initials(user)}</div>
        <div style={S.userInfo}>
          <div style={S.userName}>{user?.fullName || 'User'}</div>
          <div style={S.userRole}>{ROLE_LABEL[user?.role] || user?.role}</div>
        </div>
        <button
          type="button"
          className="dl-nav-btn"
          onClick={handleLogout}
          aria-label="Sign out"
          style={{ width: 32, height: 32 }}
        >
          <LogoutIcon />
        </button>
      </div>
    </aside>
  );

  return (
    <div className="dl-root" style={S.root}>
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="dl-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {sidebar}

      {/* Workspace */}
      <div className="dl-workspace" style={S.workspace}>
        {/* Top bar */}
        <header className="dl-topbar" style={S.topbar}>
          {/* Hamburger (mobile) */}
          <button
            type="button"
            className="dl-hamburger dl-topbar-btn"
            onClick={() => setSidebarOpen((o) => !o)}
            aria-label="Open menu"
            style={{ marginRight: 8 }}
          >
            <HamburgerIcon />
          </button>

          {/* Mobile brand */}
          <div className="dl-topbar-brand" style={{ display: 'none', alignItems: 'center', gap: 8, marginRight: 12 }}>
            <div style={{ ...S.brandIcon, width: 28, height: 28 }}>
              <TruckIcon />
            </div>
            <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--t1)', fontFamily: FONT }}>Anuradha</span>
          </div>

          {/* Search */}
          <label style={S.searchWrap} className="dl-topbar-search">
            <span style={S.srOnly}>Search</span>
            <span style={S.searchIcon}><SearchIcon /></span>
            <input
              type="search"
              placeholder="Search trips, drivers, customers…"
              style={S.searchInput}
            />
            <kbd style={S.searchKbd}>⌘ K</kbd>
          </label>

          {/* Right actions */}
          <div style={S.topbarRight}>
            {/* Font size */}
            <div ref={fsRef} style={{ position: 'relative' }}>
              <button
                type="button"
                className="dl-topbar-btn"
                aria-label="Adjust text size"
                aria-expanded={fsOpen}
                onClick={() => setFsOpen((o) => !o)}
                title="Text size"
                style={{ fontSize: 13, fontWeight: 700, letterSpacing: 0.5, gap: 2, fontFamily: FONT }}
              >
                Aa
              </button>
              {fsOpen && (
                <div className="fs-panel">
                  <p className="fs-panel-title">Text size</p>
                  <div className="fs-options">
                    {FS_LEVELS.map((l, i) => (
                      <button
                        key={l.label}
                        type="button"
                        className={`fs-btn${level === i ? ' active' : ''}`}
                        onClick={() => { change(i); setFsOpen(false); }}
                        title={l.label}
                      >
                        <span className="fs-btn-letter" style={{ fontSize: l.size }}>{l.letter}</span>
                        <span className="fs-btn-label">{l.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Bell */}
            <button type="button" className="dl-topbar-btn" aria-label="Notifications" style={{ position: 'relative' }}>
              <BellIcon />
              <span style={S.notifDot} />
            </button>

            {/* Theme toggle */}
            <button type="button" className="dl-topbar-btn" aria-label="Toggle theme" onClick={toggleMode}>
              {mode === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>

            <div style={S.divider} />

            {/* Profile pill */}
            <div ref={dropdownRef} style={{ position: 'relative' }}>
              <button
                type="button"
                className="dl-profile-pill"
                onClick={() => setDropdownOpen((o) => !o)}
                aria-expanded={dropdownOpen}
              >
                <span style={S.topbarAvatar}>{initials(user)}</span>
                <span className="dl-profile-name" style={S.profileText}>
                  <span style={S.profileName}>{user?.fullName || 'User'}</span>
                  <span style={S.profileRole}>{ROLE_LABEL[user?.role] || user?.role}</span>
                </span>
                <ChevronDown />
              </button>

              {dropdownOpen && (
                <div className="dl-dropdown">
                  <div style={S.dropdownHeader}>
                    <span style={S.topbarAvatar}>{initials(user)}</span>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--t1)' }}>{user?.fullName}</div>
                      <div style={{ fontSize: 12, color: 'var(--t3)' }}>{user?.email}</div>
                    </div>
                  </div>
                  <div style={{ borderTop: '1px solid var(--border)' }} />
                  <button type="button" className="dl-dropdown-item danger" onClick={handleLogout}>
                    <LogoutIcon />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="dl-main" style={S.main}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

/* ── Styles ── */
const S = {
  root: {
    display: 'grid',
    gridTemplateColumns: '248px minmax(0,1fr)',
    // Pinned to the viewport and clipped (not just hidden) so nothing can scroll
    // the shell itself and shift the sidebar / top bar between pages.
    position: 'fixed',
    inset: 0,
    overflow: 'clip',
    background: 'var(--bg)',
    fontFamily: FONT,
  },
  sidebar: {
    background: '#0A0A0B',
    borderRight: '1px solid #1F1F23',
    display: 'flex',
    flexDirection: 'column',
    padding: '22px 14px',
    boxSizing: 'border-box',
    height: '100%',
    overflowY: 'auto',
  },
  brand: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '0 6px 6px',
  },
  brandIcon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    background: '#1E3A8A',
    border: '1px solid #3B5BDB',
    boxSizing: 'border-box',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#fff',
    flexShrink: 0,
  },
  brandName: {
    fontWeight: 700,
    fontSize: 13,
    letterSpacing: '1.8px',
    textTransform: 'uppercase',
    color: '#FFFFFF',
  },
  brandSub: {
    fontSize: 11,
    color: '#71717A',
    marginTop: 2,
  },
  nav: {
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
    flex: 1,
    overflowY: 'auto',
  },
  navLabel: {
    fontSize: 11,
    fontWeight: 600,
    letterSpacing: '1.6px',
    textTransform: 'uppercase',
    color: '#52525B',
    padding: '0 12px',
    marginTop: 22,
    marginBottom: 8,
  },
  navItem: {
    gap: 12,
  },
  liveBadge: {
    fontSize: 10,
    fontWeight: 700,
    letterSpacing: '0.6px',
    color: '#7DA2E8',
  },
  userFooter: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    background: '#111113',
    border: '1px solid #1F1F23',
    marginTop: 12,
  },
  userAvatar: {
    width: 36,
    height: 36,
    borderRadius: '50%',
    background: '#1E3A8A',
    color: '#FFFFFF',
    fontWeight: 700,
    fontSize: 14,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  userInfo: {
    flex: 1,
    minWidth: 0,
  },
  userName: {
    fontSize: 13,
    fontWeight: 600,
    color: '#F4F4F5',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  userRole: {
    fontSize: 12,
    color: '#71717A',
  },
  workspace: {
    display: 'flex',
    flexDirection: 'column',
    minWidth: 0,
    height: '100%',
    overflowY: 'auto',
  },
  topbar: {
    height: 72,
    background: 'var(--surface)',
    borderBottom: '1px solid var(--border)',
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    padding: '0 32px',
    boxSizing: 'border-box',
    position: 'sticky',
    top: 0,
    zIndex: 10,
  },
  searchWrap: {
    flex: 1,
    maxWidth: 460,
    position: 'relative',
    display: 'block',
  },
  srOnly: {
    position: 'absolute',
    width: 1,
    height: 1,
    overflow: 'hidden',
    clip: 'rect(0 0 0 0)',
  },
  searchIcon: {
    position: 'absolute',
    left: 14,
    top: '50%',
    transform: 'translateY(-50%)',
    pointerEvents: 'none',
  },
  searchInput: {
    width: '100%',
    height: 42,
    boxSizing: 'border-box',
    padding: '0 64px 0 42px',
    border: '1px solid var(--border)',
    borderRadius: 10,
    background: 'var(--surface-subtle)',
    fontSize: 14,
    color: 'var(--t1)',
    fontFamily: FONT,
    outline: 'none',
  },
  searchKbd: {
    position: 'absolute',
    right: 12,
    top: '50%',
    transform: 'translateY(-50%)',
    fontFamily: FONT,
    fontSize: 11,
    fontWeight: 600,
    color: 'var(--t3)',
    border: '1px solid var(--border-strong)',
    borderRadius: 6,
    padding: '2px 6px',
    background: 'var(--surface)',
  },
  topbarRight: {
    marginLeft: 'auto',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  notifDot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 7,
    height: 7,
    borderRadius: '50%',
    background: '#3B5BDB',
    border: '2px solid var(--surface)',
    boxSizing: 'content-box',
  },
  divider: {
    width: 1,
    height: 28,
    background: 'var(--border)',
    margin: '0 6px',
  },
  topbarAvatar: {
    width: 32,
    height: 32,
    borderRadius: '50%',
    background: '#1E3A8A',
    color: '#FFFFFF',
    fontWeight: 700,
    fontSize: 13,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  profileText: {
    textAlign: 'left',
    lineHeight: 1.25,
  },
  profileName: {
    display: 'block',
    fontSize: 13,
    fontWeight: 600,
    color: 'var(--t1)',
    whiteSpace: 'nowrap',
  },
  profileRole: {
    display: 'block',
    fontSize: 12,
    color: 'var(--t3)',
    whiteSpace: 'nowrap',
  },
  dropdownHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '14px 16px',
  },
  main: {
    padding: '28px 32px 40px',
    boxSizing: 'border-box',
    flex: 1,
  },
};
