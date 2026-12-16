import { useState, useEffect, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import {
  OSM_TILE_URL, OSM_ATTRIBUTION, SRI_LANKA_CENTER,
  PHOTON_BASE, NOMINATIM_BASE, NOMINATIM_HEADERS,
} from '../../../config/googleMaps';

const pinIcon = L.divIcon({
  html: `<svg width="22" height="30" viewBox="0 0 22 30" xmlns="http://www.w3.org/2000/svg"><path d="M11 0C4.9 0 0 4.9 0 11c0 8.3 11 19 11 19s11-10.7 11-19C22 4.9 17.1 0 11 0z" fill="#1E3A8A"/><circle cx="11" cy="11" r="4.5" fill="white"/></svg>`,
  className: '',
  iconSize: [22, 30],
  iconAnchor: [11, 30],
  popupAnchor: [0, -30],
});

async function nominatimReverse(lat, lng) {
  try {
    const res = await fetch(`${NOMINATIM_BASE}/reverse?lat=${lat}&lon=${lng}&format=json`, { headers: NOMINATIM_HEADERS });
    if (!res.ok) return null;
    const data = await res.json();
    if (data.display_name) {
      const a = data.address || {};
      const parts = [
        a.suburb || a.neighbourhood || a.village || a.town || a.city_district,
        a.city || a.town || a.county,
        a.state_district || a.state,
      ].filter(Boolean);
      return parts.length > 0 ? parts.join(', ') : data.display_name.split(',').slice(0, 3).join(',').trim();
    }
  } catch { /* silent */ }
  return null;
}

async function photonSearch(query) {
  if (!query || query.trim().length < 2) return [];
  try {
    const q = encodeURIComponent(query.trim() + ' Sri Lanka');
    const res = await fetch(`${PHOTON_BASE}/?q=${q}&limit=6&lang=en&bbox=79.0,5.5,82.5,10.2`);
    if (!res.ok) return [];
    const data = await res.json();
    return data.features || [];
  } catch {
    return [];
  }
}

function getDisplayName(f) {
  const p = f.properties;
  return [p.name, p.street, p.city || p.town || p.village, p.country].filter(Boolean).join(', ');
}

function MapClickHandler({ onMapClick }) {
  useMapEvents({ click: (e) => onMapClick(e.latlng) });
  return null;
}

function MapController({ target }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], 15, { duration: 0.6 });
  }, [target, map]);
  return null;
}

export default function MapPicker({ latitude, longitude, onChange, height = 350 }) {
  const hasPosition = latitude != null && longitude != null && latitude !== '' && longitude !== '';
  const position = hasPosition ? [Number(latitude), Number(longitude)] : null;

  const [flyTarget, setFlyTarget] = useState(null);
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [sugOpen, setSugOpen] = useState(false);
  const debounceRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) setSugOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleMapClick = useCallback(async ({ lat, lng }) => {
    onChange({ latitude: lat, longitude: lng });
    setFlyTarget({ lat, lng });
    const name = await nominatimReverse(lat, lng);
    if (name) onChange({ latitude: lat, longitude: lng, name });
  }, [onChange]);

  const handleQueryChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    clearTimeout(debounceRef.current);
    if (!val.trim()) { setSuggestions([]); setSugOpen(false); return; }
    debounceRef.current = setTimeout(async () => {
      const results = await photonSearch(val);
      setSuggestions(results);
      setSugOpen(results.length > 0);
    }, 300);
  };

  const handleSuggestionSelect = useCallback((feature) => {
    const p = feature.properties;
    const [lng, lat] = feature.geometry.coordinates;
    const name = getDisplayName(feature);
    onChange({ latitude: lat, longitude: lng, name });
    setFlyTarget({ lat, lng });
    setQuery(name);
    setSuggestions([]);
    setSugOpen(false);
  }, [onChange]);

  const handleMyLocation = useCallback(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      onChange({ latitude: lat, longitude: lng });
      setFlyTarget({ lat, lng });
      const name = await nominatimReverse(lat, lng);
      if (name) onChange({ latitude: lat, longitude: lng, name });
    }, () => {});
  }, [onChange]);

  const initialCenter = position ? position : [SRI_LANKA_CENTER.lat, SRI_LANKA_CENTER.lng];

  return (
    <div ref={containerRef}>
      {/* Search row */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
        <div style={{ flex: 1, position: 'relative' }}>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <span style={{ position: 'absolute', left: 10, color: 'var(--t4)', pointerEvents: 'none' }}>
              <SearchSvg />
            </span>
            <input
              type="text"
              className="field-input"
              style={{ paddingLeft: 34, width: '100%' }}
              placeholder="Search location (e.g., Katunayake)"
              value={query}
              onChange={handleQueryChange}
              onKeyDown={(e) => { if (e.key === 'Enter' && suggestions.length > 0) handleSuggestionSelect(suggestions[0]); }}
              onFocus={() => suggestions.length > 0 && setSugOpen(true)}
              autoComplete="off"
            />
          </div>
          {sugOpen && suggestions.length > 0 && (
            <div style={{
              position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, zIndex: 9000,
              background: 'var(--surface)', border: '1px solid var(--border)',
              borderRadius: 'var(--r-md)', boxShadow: '0 6px 24px rgba(0,0,0,0.13)',
              maxHeight: 240, overflowY: 'auto',
            }}>
              {suggestions.map((f, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleSuggestionSelect(f)}
                  style={{
                    display: 'block', width: '100%', textAlign: 'left', border: 'none',
                    padding: '9px 14px', background: 'transparent', cursor: 'pointer',
                    borderBottom: i < suggestions.length - 1 ? '1px solid var(--border)' : 'none',
                    fontSize: '0.86em', color: 'var(--t1)',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--navy-muted)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                >
                  {getDisplayName(f)}
                </button>
              ))}
            </div>
          )}
        </div>
        <button
          type="button"
          className="btn-icon"
          onClick={handleMyLocation}
          title="Use my current GPS location"
        >
          <LocationSvg />
        </button>
      </div>

      {/* Map */}
      <div style={{ height, borderRadius: 'var(--r-md)', overflow: 'hidden', border: '1px solid var(--border)', cursor: 'crosshair' }}>
        <MapContainer
          center={initialCenter}
          zoom={position ? 15 : 8}
          style={{ width: '100%', height: '100%' }}
          zoomControl
        >
          <TileLayer url={OSM_TILE_URL} attribution={OSM_ATTRIBUTION} />
          <MapClickHandler onMapClick={handleMapClick} />
          {flyTarget && <MapController target={flyTarget} />}
          {position && <Marker position={position} icon={pinIcon} />}
        </MapContainer>
      </div>

      {hasPosition && (
        <div style={{ marginTop: 6, fontSize: '0.78em', color: 'var(--t3)' }}>
          Lat {Number(latitude).toFixed(6)}, Lng {Number(longitude).toFixed(6)} · Click the map to adjust the pin
        </div>
      )}
      {!hasPosition && (
        <div style={{ marginTop: 6, fontSize: '0.78em', color: 'var(--t3)' }}>
          Click on the map to drop a pin, or search an address above
        </div>
      )}
    </div>
  );
}

function SearchSvg() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  );
}
function LocationSvg() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>
    </svg>
  );
}
