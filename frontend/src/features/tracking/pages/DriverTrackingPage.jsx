import { useState, useEffect, useRef, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import apiClient from '../../../api/client';
import { tripsApi } from '../../../api/services/tripsService';
import PageHeader from '../../../components/layout-elements/PageHeader';

const PING_INTERVAL_MS = 10000; // send position every 10 s
const GPS_OPTIONS = {
  enableHighAccuracy: true,
  timeout: 15000,
  maximumAge: 5000,
};

export default function DriverTrackingPage() {
  const [selectedTripId, setSelectedTripId] = useState(null);
  const [tracking, setTracking] = useState(false);
  const [currentPos, setCurrentPos] = useState(null);
  const [permissionState, setPermissionState] = useState('unknown'); // unknown | granted | denied | unavailable
  const [lastPingAt, setLastPingAt] = useState(null);
  const [pingError, setPingError] = useState(null);

  const watchIdRef = useRef(null);
  const pingTimerRef = useRef(null);
  const latestPosRef = useRef(null);

  // Load driver's in-progress trips
  const { data: tripsData, isLoading: tripsLoading } = useQuery({
    queryKey: ['trips', { status: 'in_progress' }],
    queryFn: () => tripsApi.list({ status: 'in_progress', pageSize: 20, page: 1 }),
    refetchInterval: 30000,
  });

  const trips = tripsData?.data || [];

  // Auto-select if only one active trip
  useEffect(() => {
    if (trips.length === 1 && !selectedTripId) {
      setSelectedTripId(trips[0].id);
    }
  }, [trips, selectedTripId]);

  const sendPing = useCallback(async () => {
    if (!latestPosRef.current || !selectedTripId) return;
    const { latitude, longitude, speed } = latestPosRef.current;
    try {
      await apiClient.post('/tracking/ping', {
        tripId: selectedTripId,
        latitude,
        longitude,
        speed: speed != null ? Math.round(speed * 3.6 * 10) / 10 : null, // m/s → km/h
      });
      setLastPingAt(new Date());
      setPingError(null);
    } catch (err) {
      setPingError(err.response?.data?.message || 'Failed to send location');
    }
  }, [selectedTripId]);

  const startTracking = useCallback(() => {
    if (!navigator.geolocation) {
      setPermissionState('unavailable');
      return;
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const coords = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          speed: position.coords.speed,
        };
        latestPosRef.current = coords;
        setCurrentPos(coords);
        setPermissionState('granted');
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setPermissionState('denied');
          stopTracking();
        }
      },
      GPS_OPTIONS
    );

    // Periodic ping
    pingTimerRef.current = setInterval(sendPing, PING_INTERVAL_MS);
    setTracking(true);
  }, [sendPing]); // eslint-disable-line react-hooks/exhaustive-deps

  const stopTracking = useCallback(() => {
    if (watchIdRef.current != null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (pingTimerRef.current) {
      clearInterval(pingTimerRef.current);
      pingTimerRef.current = null;
    }
    setTracking(false);
  }, []);

  // Send final ping and stop when component unmounts
  useEffect(() => {
    return () => {
      stopTracking();
    };
  }, [stopTracking]);

  // Restart ping timer if selectedTripId changes while already tracking
  useEffect(() => {
    if (!tracking) return;
    if (pingTimerRef.current) clearInterval(pingTimerRef.current);
    pingTimerRef.current = setInterval(sendPing, PING_INTERVAL_MS);
  }, [selectedTripId, sendPing, tracking]);

  const selectedTrip = trips.find((t) => t.id === selectedTripId);

  const fmtCoord = (n) => (n != null ? n.toFixed(6) : '—');
  const fmtSpeed = (ms) => (ms != null ? `${(ms * 3.6).toFixed(1)} km/h` : '—');

  return (
    <div className="page">
      <PageHeader
        icon={<GpsIcon size={22} />}
        title="Driver GPS Tracking"
        description="Share your real-time location so dispatchers can monitor your trip."
      />

      {/* GPS unavailable */}
      {permissionState === 'unavailable' && (
        <div className="card" style={{ borderLeft: '4px solid var(--error-text)', padding: '16px 20px', marginBottom: 16 }}>
          <div style={{ color: 'var(--error-text)', fontWeight: 600, marginBottom: 4 }}>GPS Not Available</div>
          <div style={{ color: 'var(--t3)', fontSize: '0.88em' }}>
            Your device does not support geolocation or the browser has blocked it. This feature requires GPS access.
          </div>
        </div>
      )}

      {/* Permission denied */}
      {permissionState === 'denied' && (
        <div className="card" style={{ borderLeft: '4px solid var(--error-text)', padding: '16px 20px', marginBottom: 16 }}>
          <div style={{ color: 'var(--error-text)', fontWeight: 600, marginBottom: 4 }}>Location Permission Denied</div>
          <div style={{ color: 'var(--t3)', fontSize: '0.88em' }}>
            Please allow location access in your browser settings and reload the page to enable GPS tracking.
          </div>
        </div>
      )}

      {/* Trip selector */}
      <div className="card" style={{ padding: '16px 20px', marginBottom: 12 }}>
        <div style={{ fontWeight: 600, color: 'var(--t1)', marginBottom: 10 }}>Select Active Trip</div>
        {tripsLoading ? (
          <div style={{ color: 'var(--t3)', fontSize: '0.88em' }}>Loading trips…</div>
        ) : trips.length === 0 ? (
          <div style={{ color: 'var(--t3)', fontSize: '0.88em' }}>
            No in-progress trips assigned to you. Start a trip first from the Trips page.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {trips.map((trip) => (
              <button
                key={trip.id}
                type="button"
                onClick={() => setSelectedTripId(trip.id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '12px 14px', borderRadius: 8, cursor: 'pointer', textAlign: 'left',
                  border: `2px solid ${selectedTripId === trip.id ? 'var(--navy)' : 'var(--border)'}`,
                  background: selectedTripId === trip.id ? 'var(--navy-muted)' : 'transparent',
                  transition: 'border-color 0.15s, background 0.15s',
                }}
              >
                <span style={{ color: selectedTripId === trip.id ? 'var(--navy)' : 'var(--t3)' }}>
                  <TripIcon size={18} />
                </span>
                <div>
                  <div style={{ fontWeight: 600, color: 'var(--t1)', fontSize: '0.9em' }}>
                    {trip.tripNumber}
                  </div>
                  <div style={{ fontSize: '0.8em', color: 'var(--t3)' }}>
                    {trip.origin} → {trip.destination}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Tracking controls */}
      {selectedTrip && (
        <div className="card" style={{ padding: '20px', marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontWeight: 700, color: 'var(--t1)', fontSize: '1em', marginBottom: 2 }}>
                {selectedTrip.tripNumber}
              </div>
              <div style={{ fontSize: '0.82em', color: 'var(--t3)' }}>
                {selectedTrip.origin} → {selectedTrip.destination}
              </div>
            </div>
            {!tracking ? (
              <button
                type="button"
                className="btn-primary"
                style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px' }}
                onClick={startTracking}
                disabled={permissionState === 'denied' || permissionState === 'unavailable'}
              >
                <PlayIcon size={16} /> Start Tracking
              </button>
            ) : (
              <button
                type="button"
                className="btn-danger"
                style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px' }}
                onClick={stopTracking}
              >
                <StopIcon size={16} /> Stop Tracking
              </button>
            )}
          </div>

          {/* Live status */}
          {tracking && (
            <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <span className="badge badge-success" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <PulseIcon /> Live Tracking Active
                </span>
                {lastPingAt && (
                  <span style={{ fontSize: '0.78em', color: 'var(--t3)' }}>
                    Last sent {lastPingAt.toLocaleTimeString()}
                  </span>
                )}
              </div>

              {currentPos ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
                  <StatBox label="Latitude" value={fmtCoord(currentPos.latitude)} />
                  <StatBox label="Longitude" value={fmtCoord(currentPos.longitude)} />
                  <StatBox label="Speed" value={fmtSpeed(currentPos.speed)} />
                  <StatBox label="Accuracy" value={currentPos.accuracy != null ? `±${Math.round(currentPos.accuracy)} m` : '—'} />
                </div>
              ) : (
                <div style={{ color: 'var(--t3)', fontSize: '0.88em' }}>Acquiring GPS signal…</div>
              )}

              {pingError && (
                <div style={{ marginTop: 10, fontSize: '0.82em', color: 'var(--error-text)' }}>
                  <WarnIcon /> {pingError}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Instructions */}
      {!tracking && (
        <div className="card" style={{ padding: '16px 20px' }}>
          <div style={{ fontWeight: 600, color: 'var(--t1)', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
            <InfoIcon size={16} /> How GPS Tracking Works
          </div>
          <ul style={{ margin: 0, paddingLeft: 20, color: 'var(--t3)', fontSize: '0.88em', lineHeight: 1.7 }}>
            <li>Select your active trip above, then press <strong>Start Tracking</strong>.</li>
            <li>Your browser will ask for location permission — tap <strong>Allow</strong>.</li>
            <li>Your GPS coordinates are sent every {PING_INTERVAL_MS / 1000} seconds while this page is open.</li>
            <li>Keep this page open and your screen on while driving for uninterrupted tracking.</li>
            <li>Dispatchers can see your live position on the Live Tracking screen.</li>
            <li>Tap <strong>Stop Tracking</strong> when you have finished your delivery.</li>
          </ul>
        </div>
      )}
    </div>
  );
}

function StatBox({ label, value }) {
  return (
    <div style={{ background: 'var(--navy-muted)', borderRadius: 8, padding: '10px 14px' }}>
      <div style={{ fontSize: '0.72em', color: 'var(--t3)', marginBottom: 2, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
      <div style={{ fontWeight: 700, color: 'var(--navy)', fontFamily: 'monospace', fontSize: '0.95em' }}>{value}</div>
    </div>
  );
}

function GpsIcon({ size = 16 }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="8" strokeDasharray="2 4"/></svg>; }
function TripIcon({ size = 15 }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h11v10H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>; }
function PlayIcon({ size = 14 }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="5 3 19 12 5 21 5 3"/></svg>; }
function StopIcon({ size = 14 }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>; }
function PulseIcon() { return <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true"><circle cx="4" cy="4" r="3" fill="currentColor" opacity="0.6"><animate attributeName="r" values="2;4;2" dur="1.5s" repeatCount="indefinite"/><animate attributeName="opacity" values="0.8;0.3;0.8" dur="1.5s" repeatCount="indefinite"/></circle></svg>; }
function InfoIcon({ size = 14 }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>; }
function WarnIcon() { return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline', verticalAlign: 'middle', marginRight: 4 }} aria-hidden="true"><path d="m10.29 3.86-8.07 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.78-2.9l-8.07-14a2 2 0 0 0-3.56 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>; }
