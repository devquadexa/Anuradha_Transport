import { useState, useEffect, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import { OSM_TILE_URL, OSM_ATTRIBUTION, SRI_LANKA_CENTER, PHOTON_BASE } from '../../../config/googleMaps';

const pinIcon = L.divIcon({
  html: `<svg width="22" height="30" viewBox="0 0 22 30" xmlns="http://www.w3.org/2000/svg"><path d="M11 0C4.9 0 0 4.9 0 11c0 8.3 11 19 11 19s11-10.7 11-19C22 4.9 17.1 0 11 0z" fill="#1E3A8A"/><circle cx="11" cy="11" r="4.5" fill="white"/></svg>`,
  className: '',
  iconSize: [22, 30],
  iconAnchor: [11, 30],
  popupAnchor: [0, -30],
});

async function photonSearch(query) {
  if (!query || query.trim().length < 2) return [];
  try {
    const q = encodeURIComponent(query.trim() + ' Sri Lanka');
    const bbox = '79.0,5.5,82.5,10.2';
    const res = await fetch(`${PHOTON_BASE}/?q=${q}&limit=6&lang=en&bbox=${bbox}`);
    if (!res.ok) return [];
    const data = await res.json();
    return data.features || [];
  } catch {
    return [];
  }
}

function parsePhotonFeature(feature) {
  const p = feature.properties;
  const [lng, lat] = feature.geometry.coordinates;
  const name = p.name || '';
  const street = p.street || '';
  const housenumber = p.housenumber || '';
  const city = p.city || p.town || p.village || p.county || '';
  const district = p.district || p.suburb || '';
  const country = p.country || 'Sri Lanka';

  let addressLine1 = '';
  if (name && name !== street) {
    addressLine1 = name;
  } else if (housenumber && street) {
    addressLine1 = `${housenumber} ${street}`;
  } else {
    addressLine1 = street || name;
  }

  return {
    addressLine1: addressLine1 || city,
    addressLine2: district && !addressLine1.includes(district) ? district : '',
    city,
    country,
    latitude: lat,
    longitude: lng,
    formattedAddress: [name || street, city, country].filter(Boolean).join(', '),
    _displayPrimary: addressLine1 || city,
    _displaySecondary: [district, city, country].filter(Boolean).join(', '),
  };
}

function MapFly({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position) map.flyTo([position.lat, position.lng], 16, { duration: 0.8 });
  }, [position, map]);
  return null;
}

export function AddressSearchBox({ onSelect }) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const debounceRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    clearTimeout(debounceRef.current);
    if (!val.trim()) { setSuggestions([]); setOpen(false); return; }
    debounceRef.current = setTimeout(async () => {
      const results = await photonSearch(val);
      setSuggestions(results);
      setOpen(results.length > 0);
    }, 300);
  };

  const handleSelect = useCallback((feature) => {
    const parsed = parsePhotonFeature(feature);
    setQuery(parsed._displayPrimary);
    setSuggestions([]);
    setOpen(false);
    onSelect?.(parsed);
  }, [onSelect]);

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%' }}>
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
        <span style={{ position: 'absolute', left: 10, color: 'var(--t4)', pointerEvents: 'none' }}>
          <SearchSvg />
        </span>
        <input
          type="text"
          className="field-input"
          style={{ paddingLeft: 34 }}
          placeholder="Search address to auto-fill and pin on the map"
          value={query}
          onChange={handleChange}
          onFocus={() => suggestions.length > 0 && setOpen(true)}
          autoComplete="off"
        />
      </div>
      {open && suggestions.length > 0 && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, zIndex: 9000,
          background: 'var(--surface)', border: '1px solid var(--border)',
          borderRadius: 'var(--r-md)', boxShadow: '0 6px 24px rgba(0,0,0,0.13)',
          maxHeight: 260, overflowY: 'auto',
        }}>
          {suggestions.map((f, i) => {
            const p = parsePhotonFeature(f);
            return (
              <button
                key={i}
                type="button"
                onClick={() => handleSelect(f)}
                style={{
                  display: 'block', width: '100%', textAlign: 'left', border: 'none',
                  padding: '10px 14px', background: 'transparent', cursor: 'pointer',
                  borderBottom: i < suggestions.length - 1 ? '1px solid var(--border)' : 'none',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--navy-muted)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
              >
                <div style={{ fontSize: '0.88em', fontWeight: 600, color: 'var(--t1)' }}>{p._displayPrimary}</div>
                {p._displaySecondary && (
                  <div style={{ fontSize: '0.78em', color: 'var(--t3)', marginTop: 1 }}>{p._displaySecondary}</div>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AddressMap({ position = null, height = 260 }) {
  const center = position ? [position.lat, position.lng] : [SRI_LANKA_CENTER.lat, SRI_LANKA_CENTER.lng];

  return (
    <div style={{ width: '100%', height, borderRadius: 'var(--r-md)', overflow: 'hidden', border: '1px solid var(--border)' }}>
      <MapContainer
        center={center}
        zoom={position ? 16 : 8}
        style={{ width: '100%', height: '100%' }}
        zoomControl
        scrollWheelZoom={false}
      >
        <TileLayer url={OSM_TILE_URL} attribution={OSM_ATTRIBUTION} />
        {position && (
          <>
            <MapFly position={position} />
            <Marker position={[position.lat, position.lng]} icon={pinIcon} />
          </>
        )}
      </MapContainer>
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
