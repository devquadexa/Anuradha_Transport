import { useState, useCallback } from 'react';
import { Box, Typography, Chip, IconButton, Collapse, Paper, Stack, Button, TextField, InputAdornment } from '@mui/material';
import GpsFixedIcon from '@mui/icons-material/GpsFixed';
import DeleteIcon from '@mui/icons-material/Delete';
import SearchIcon from '@mui/icons-material/Search';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { SRI_LANKA_CENTER, OSM_TILE_URL, OSM_ATTRIBUTION, NOMINATIM_BASE, NOMINATIM_HEADERS, PHOTON_BASE } from '../../config/googleMaps';

const pinIcon = L.divIcon({
  html: `<svg width="22" height="30" viewBox="0 0 22 30" xmlns="http://www.w3.org/2000/svg"><path d="M11 0C4.9 0 0 4.9 0 11c0 8.3 11 19 11 19s11-10.7 11-19C22 4.9 17.1 0 11 0z" fill="#16A34A"/><circle cx="11" cy="11" r="4.5" fill="white"/></svg>`,
  className: '', iconSize: [22, 30], iconAnchor: [11, 30], popupAnchor: [0, -30],
});

const PRESETS = [
  { label: 'Katunayake', lat: 7.1676, lng: 79.8842 },
  { label: 'Colombo', lat: 6.9344, lng: 79.8428 },
  { label: 'Kandy', lat: 7.2906, lng: 80.6337 },
  { label: 'Galle', lat: 6.0535, lng: 80.2210 },
  { label: 'Halawatha', lat: 6.8745, lng: 79.8875 },
  { label: 'Kurunegala', lat: 7.4863, lng: 80.3647 },
  { label: 'Jaffna', lat: 9.6615, lng: 80.0255 },
  { label: 'Matara', lat: 5.9485, lng: 80.5353 },
];

async function photonFirst(text) {
  try {
    const q = encodeURIComponent(text);
    const res = await fetch(`${PHOTON_BASE}/?q=${q}&limit=1&lang=en&bbox=79.0,5.5,82.5,10.2`);
    if (!res.ok) return null;
    const [lng, lat] = (await res.json()).features?.[0]?.geometry?.coordinates || [];
    return lat != null ? { lat, lng } : null;
  } catch { return null; }
}

async function nominatimFirst(text) {
  try {
    const q = encodeURIComponent(text + ', Sri Lanka');
    const res = await fetch(`${NOMINATIM_BASE}/search?q=${q}&format=json&limit=1&countrycodes=lk`, { headers: NOMINATIM_HEADERS });
    if (!res.ok) return null;
    const data = await res.json();
    return data.length > 0 ? { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) } : null;
  } catch { return null; }
}

function MapClickSetter({ onSetPosition }) {
  useMapEvents({ click: (e) => onSetPosition(e.latlng) });
  return null;
}

export default function GpsOverridePanel() {
  const [expanded, setExpanded] = useState(false);
  const [position, setPosition] = useState(window.__GPS_OVERRIDE || null);
  const [searchText, setSearchText] = useState('');
  const [searchStatus, setSearchStatus] = useState(null); // 'searching' | 'notfound' | null

  const applyPosition = useCallback((lat, lng) => {
    const pos = { latitude: lat, longitude: lng };
    setPosition(pos);
    window.__GPS_OVERRIDE = pos;
  }, []);

  const handleMapClick = useCallback(({ lat, lng }) => applyPosition(lat, lng), [applyPosition]);

  const handlePreset = (preset) => applyPosition(preset.lat, preset.lng);

  const handleSearch = async () => {
    const text = searchText.trim();
    if (!text) return;
    setSearchStatus('searching');
    // Photon handles place/business names far better than Nominatim; Nominatim is the fallback for addresses.
    const found = (await photonFirst(text)) || (await nominatimFirst(text));
    if (found) {
      applyPosition(found.lat, found.lng);
      setSearchStatus(null);
    } else {
      setSearchStatus('notfound');
    }
  };

  const handleClear = () => {
    setPosition(null);
    window.__GPS_OVERRIDE = null;
  };

  const mapCenter = position
    ? [position.latitude, position.longitude]
    : [SRI_LANKA_CENTER.lat, SRI_LANKA_CENTER.lng];

  return (
    <Paper
      elevation={6}
      sx={{
        position: 'fixed', bottom: 16, right: 16, zIndex: 9999,
        borderRadius: 2, overflow: 'hidden', width: expanded ? 320 : 'auto',
        maxWidth: 'calc(100vw - 32px)', opacity: expanded ? 1 : 0.85,
        border: '2px solid', borderColor: position ? 'success.main' : 'warning.main',
      }}
    >
      <Stack
        direction="row" spacing={1}
        sx={{ alignItems: 'center', px: 1.5, py: 1, bgcolor: position ? 'success.main' : 'warning.main', color: 'white', cursor: 'pointer' }}
        onClick={() => setExpanded(!expanded)}
      >
        <GpsFixedIcon fontSize="small" />
        <Typography variant="caption" sx={{ fontWeight: 700, flexGrow: 1 }}>
          {position ? `GPS: ${position.latitude.toFixed(4)}, ${position.longitude.toFixed(4)}` : 'DEV GPS — Click to set'}
        </Typography>
        {expanded ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
      </Stack>

      <Collapse in={expanded}>
        <Box sx={{ p: 1.5 }}>
          <TextField
            placeholder="Search location (e.g., Dambulla)"
            size="small"
            fullWidth
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            sx={{ mb: searchStatus ? 0.5 : 1 }}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton size="small" onClick={handleSearch}>
                    <SearchIcon fontSize="small" />
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />

          {searchStatus && (
            <Typography variant="caption" sx={{ display: 'block', mb: 1, color: searchStatus === 'notfound' ? 'error.main' : 'text.secondary' }}>
              {searchStatus === 'searching' ? 'Searching…' : 'No match found. Try a nearby town, or click the map to drop a pin.'}
            </Typography>
          )}

          <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.5, mb: 1 }}>
            {PRESETS.map((p) => (
              <Chip
                key={p.label}
                label={p.label}
                size="small"
                onClick={() => handlePreset(p)}
                color={position?.latitude === p.lat ? 'success' : 'default'}
                variant={position?.latitude === p.lat ? 'filled' : 'outlined'}
                sx={{ height: 22, fontSize: 10 }}
              />
            ))}
          </Stack>

          <Box sx={{ height: 180, borderRadius: 1, overflow: 'hidden', border: '1px solid', borderColor: 'divider' }}>
            <MapContainer
              center={mapCenter}
              zoom={position ? 12 : 8}
              style={{ width: '100%', height: '100%' }}
              zoomControl={false}
              key={expanded ? 'open' : 'closed'}
            >
              <TileLayer url={OSM_TILE_URL} attribution={OSM_ATTRIBUTION} />
              <MapClickSetter onSetPosition={handleMapClick} />
              {position && <Marker position={[position.latitude, position.longitude]} icon={pinIcon} />}
            </MapContainer>
          </Box>

          {position && (
            <Button
              size="small" color="error" startIcon={<DeleteIcon />}
              onClick={handleClear} sx={{ mt: 1 }} fullWidth variant="outlined"
            >
              Clear (use real GPS)
            </Button>
          )}
        </Box>
      </Collapse>
    </Paper>
  );
}
