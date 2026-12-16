import { useState, useEffect, useCallback, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import PageHeader from '../../../components/layout-elements/PageHeader';
import apiClient from '../../../api/client';
import { SRI_LANKA_CENTER, OSM_TILE_URL, OSM_ATTRIBUTION, NOMINATIM_BASE, NOMINATIM_HEADERS } from '../../../config/googleMaps';
import { calculateDistanceKm } from '../../../utils/gps';

// Blue pin for driver
const driverIcon = L.divIcon({
  html: `<svg width="22" height="30" viewBox="0 0 22 30" xmlns="http://www.w3.org/2000/svg"><path d="M11 0C4.9 0 0 4.9 0 11c0 8.3 11 19 11 19s11-10.7 11-19C22 4.9 17.1 0 11 0z" fill="#1E3A8A"/><circle cx="11" cy="11" r="4.5" fill="white"/></svg>`,
  className: '',
  iconSize: [22, 30],
  iconAnchor: [11, 30],
  popupAnchor: [0, -30],
});

// Red pin for destination
const destIcon = L.divIcon({
  html: `<svg width="22" height="30" viewBox="0 0 22 30" xmlns="http://www.w3.org/2000/svg"><path d="M11 0C4.9 0 0 4.9 0 11c0 8.3 11 19 11 19s11-10.7 11-19C22 4.9 17.1 0 11 0z" fill="#DC2626"/><circle cx="11" cy="11" r="4.5" fill="white"/></svg>`,
  className: '',
  iconSize: [22, 30],
  iconAnchor: [11, 30],
  popupAnchor: [0, -30],
});

const geocodeCache = new Map();

async function nominatimForward(address) {
  if (!address) return null;
  if (geocodeCache.has(address)) return geocodeCache.get(address);
  try {
    const q = encodeURIComponent(address + (address.includes('Sri Lanka') ? '' : ', Sri Lanka'));
    const res = await fetch(`${NOMINATIM_BASE}/search?q=${q}&format=json&limit=1&countrycodes=lk`, { headers: NOMINATIM_HEADERS });
    if (res.ok) {
      const data = await res.json();
      if (data.length > 0) {
        const coords = { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
        geocodeCache.set(address, coords);
        return coords;
      }
    }
  } catch { /* silent */ }
  geocodeCache.set(address, null);
  return null;
}

// Component to fit map to all driver positions
function FitBounds({ positions }) {
  const map = useMap();
  const fitted = useRef(false);
  useEffect(() => {
    if (!fitted.current && positions.length > 0) {
      const latlngs = positions.map((p) => [p.position.latitude, p.position.longitude]);
      map.fitBounds(latlngs, { padding: [40, 40], maxZoom: 12 });
      fitted.current = true;
    }
  }, [positions, map]);
  return null;
}

export default function LiveTrackingPage() {
  const [positions, setPositions] = useState([]);
  const [lastRefresh, setLastRefresh] = useState(null);
  const [destCoords, setDestCoords] = useState({});
  const intervalRef = useRef(null);
  // Nominatim geocode queue — rate limit to 1 req/sec
  const geocodeQueueRef = useRef([]);
  const geocodeTimerRef = useRef(null);

  const fetchPositions = useCallback(async () => {
    try {
      const res = await apiClient.get('/tracking/live');
      setPositions(res.data.data || []);
      setLastRefresh(new Date());
    } catch { /* silent */ }
  }, []);

  useEffect(() => {
    fetchPositions();
    intervalRef.current = setInterval(fetchPositions, 15000);
    return () => clearInterval(intervalRef.current);
  }, [fetchPositions]);

  // Queue geocoding to stay under Nominatim 1 req/sec limit
  useEffect(() => {
    const unresolved = positions.filter((p) => p.destination && !geocodeCache.has(p.destination) && !destCoords[p.tripId]);
    if (unresolved.length === 0) return;

    unresolved.forEach((pos) => {
      if (!geocodeQueueRef.current.includes(pos.destination)) {
        geocodeQueueRef.current.push(pos.destination);
      }
    });

    if (geocodeTimerRef.current) return;

    const processNext = async () => {
      const dest = geocodeQueueRef.current.shift();
      if (!dest) { geocodeTimerRef.current = null; return; }
      const coords = await nominatimForward(dest);
      if (coords) {
        setDestCoords((prev) => {
          const updates = {};
          positions.forEach((p) => { if (p.destination === dest) updates[p.tripId] = coords; });
          return { ...prev, ...updates };
        });
      }
      geocodeTimerRef.current = setTimeout(processNext, 1100); // 1.1s between requests
    };
    geocodeTimerRef.current = setTimeout(processNext, 100);

    return () => {
      if (geocodeTimerRef.current) { clearTimeout(geocodeTimerRef.current); geocodeTimerRef.current = null; }
    };
  }, [positions]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="page">
      <PageHeader
        icon={<GpsIcon size={22} />}
        title="Live Tracking"
        description="Real-time location of all active drivers on the road."
        actions={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="badge badge-success" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <TruckIcon /> {positions.length} active
            </span>
            {lastRefresh && (
              <span style={{ fontSize: '0.8em', color: 'var(--t3)' }}>
                Updated {lastRefresh.toLocaleTimeString()}
              </span>
            )}
            <button type="button" className="btn-icon sm" title="Refresh now" onClick={fetchPositions}>
              <RefreshIcon />
            </button>
          </div>
        }
      />

      {/* Map */}
      <div className="card" style={{ overflow: 'hidden', padding: 0, marginBottom: 16 }}>
        <div style={{ height: 'calc(100dvh - 280px)', minHeight: 320 }}>
          <MapContainer
            center={[SRI_LANKA_CENTER.lat, SRI_LANKA_CENTER.lng]}
            zoom={8}
            style={{ width: '100%', height: '100%' }}
            zoomControl
          >
            <TileLayer url={OSM_TILE_URL} attribution={OSM_ATTRIBUTION} />
            {positions.length > 0 && <FitBounds positions={positions} />}

            {/* Driver pins */}
            {positions.map((pos) => (
              <Marker
                key={pos.tripId}
                position={[pos.position.latitude, pos.position.longitude]}
                icon={driverIcon}
              >
                <Popup>
                  <div style={{ minWidth: 180, fontFamily: 'system-ui, sans-serif', color: '#1f2937' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                      <div style={{
                        width: 28, height: 28, borderRadius: '50%', background: '#1E3A8A',
                        color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 10, fontWeight: 700, flexShrink: 0,
                      }}>
                        {pos.driver.name.split(' ').map((n) => n[0]).join('')}
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 13 }}>{pos.driver.name}</div>
                        <div style={{ color: '#6b7280', fontSize: 11 }}>{pos.driver.phone}</div>
                      </div>
                    </div>
                    <div style={{ fontSize: 12, color: '#374151', display: 'flex', flexDirection: 'column', gap: 3 }}>
                      <div><strong>Trip:</strong> {pos.tripNumber}</div>
                      <div><strong>Route:</strong> {pos.origin} → {pos.destination}</div>
                      {pos.driver.vehicleNumber && <div><strong>Vehicle:</strong> {pos.driver.vehicleNumber}</div>}
                      {pos.position.speed != null && <div><strong>Speed:</strong> {pos.position.speed} km/h</div>}
                      {destCoords[pos.tripId] && (
                        <div style={{ color: '#1E3A8A', fontWeight: 600, marginTop: 2 }}>
                          {calculateDistanceKm(
                            pos.position.latitude, pos.position.longitude,
                            destCoords[pos.tripId].lat, destCoords[pos.tripId].lng
                          )} km to destination
                        </div>
                      )}
                      <div style={{ color: '#6b7280' }}>
                        Last seen: {new Date(pos.position.recordedAt).toLocaleTimeString()}
                      </div>
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}

            {/* Destination pins */}
            {positions.map((pos) =>
              destCoords[pos.tripId] ? (
                <Marker
                  key={`dest-${pos.tripId}`}
                  position={[destCoords[pos.tripId].lat, destCoords[pos.tripId].lng]}
                  icon={destIcon}
                >
                  <Popup>
                    <div style={{ fontSize: 12, fontFamily: 'system-ui, sans-serif', color: '#374151' }}>
                      <strong>Destination</strong><br />
                      {pos.destination}<br />
                      <span style={{ color: '#6b7280' }}>{pos.tripNumber}</span>
                    </div>
                  </Popup>
                </Marker>
              ) : null
            )}
          </MapContainer>
        </div>
      </div>

      {/* Driver list */}
      {positions.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {positions.map((pos) => {
            const dest = destCoords[pos.tripId];
            const distKm = dest
              ? calculateDistanceKm(pos.position.latitude, pos.position.longitude, dest.lat, dest.lng)
              : null;
            return (
              <div key={pos.tripId} className="card" style={{ padding: '12px 16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                    <span style={{
                      width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: 'var(--navy)', color: '#fff', fontSize: '0.82em', fontWeight: 700,
                    }}>
                      {pos.driver.name.split(' ').map((n) => n[0]).join('')}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, color: 'var(--t1)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {pos.driver.name}
                      </div>
                      <div style={{ fontSize: '0.8em', color: 'var(--t3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {pos.tripNumber} · {pos.origin} → {pos.destination}
                      </div>
                      {distKm != null && (
                        <div style={{ fontSize: '0.78em', color: 'var(--navy)', fontWeight: 600, marginTop: 2 }}>
                          <RouteIcon size={11} /> {distKm} km from destination
                        </div>
                      )}
                    </div>
                  </div>
                  <div style={{ flexShrink: 0, textAlign: 'right' }}>
                    {pos.position.speed != null && (
                      <span className="badge badge-info" style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 2 }}>
                        <SpeedIcon /> {pos.position.speed} km/h
                      </span>
                    )}
                    <div style={{ fontSize: '0.78em', color: 'var(--t4)' }}>
                      {new Date(pos.position.recordedAt).toLocaleTimeString()}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {positions.length === 0 && (
        <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <div style={{ marginBottom: 12, color: 'var(--t4)' }}><TruckIcon size={40} /></div>
          <div style={{ color: 'var(--t3)', fontSize: '0.95em' }}>
            No active trips right now. Drivers will appear here once they start a trip.
          </div>
        </div>
      )}
    </div>
  );
}

function GpsIcon({ size = 16 }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="8" strokeDasharray="2 4"/></svg>; }
function TruckIcon({ size = 15 }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h11v10H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>; }
function RefreshIcon() { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>; }
function SpeedIcon() { return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 12l3-3"/></svg>; }
function RouteIcon({ size = 12 }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/></svg>; }
