import { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Stack,
  Chip,
  Paper,
  CircularProgress,
} from '@mui/material';
import StraightenIcon from '@mui/icons-material/Straighten';
import NavigationIcon from '@mui/icons-material/Navigation';
import { MapContainer, TileLayer, Polyline, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import { SRI_LANKA_CENTER, OSM_TILE_URL, OSM_ATTRIBUTION, OSRM_BASE } from '../../../config/googleMaps';
import { useActiveLocations } from '../../locations/hooks/useLocations';

const originIcon = L.divIcon({
  html: `<svg width="22" height="30" viewBox="0 0 22 30" xmlns="http://www.w3.org/2000/svg"><path d="M11 0C4.9 0 0 4.9 0 11c0 8.3 11 19 11 19s11-10.7 11-19C22 4.9 17.1 0 11 0z" fill="#16A34A"/><circle cx="11" cy="11" r="4.5" fill="white"/></svg>`,
  className: '', iconSize: [22, 30], iconAnchor: [11, 30], popupAnchor: [0, -30],
});
const destIcon = L.divIcon({
  html: `<svg width="22" height="30" viewBox="0 0 22 30" xmlns="http://www.w3.org/2000/svg"><path d="M11 0C4.9 0 0 4.9 0 11c0 8.3 11 19 11 19s11-10.7 11-19C22 4.9 17.1 0 11 0z" fill="#DC2626"/><circle cx="11" cy="11" r="4.5" fill="white"/></svg>`,
  className: '', iconSize: [22, 30], iconAnchor: [11, 30], popupAnchor: [0, -30],
});

const mapContainerStyle = { width: '100%', height: '260px' };

function FitRoute({ coords }) {
  const map = useMap();
  useEffect(() => {
    if (coords && coords.length > 1) {
      map.fitBounds(coords.map(([lng, lat]) => [lat, lng]), { padding: [24, 24] });
    }
  }, [coords, map]);
  return null;
}

const normName = (s) => String(s || '').trim().toLowerCase();

// Coordinates of a saved location, matched by id first and then by exact name.
function savedCoords(locations, { locationId, name }) {
  const list = locations || [];
  const loc = (locationId && list.find((l) => l.id === locationId)) || list.find((l) => normName(l.name) === normName(name));
  if (!loc || loc.latitude == null || loc.longitude == null) return null;
  return { lat: Number(loc.latitude), lng: Number(loc.longitude) };
}

async function nominatimGeocode(place) {
  const q = encodeURIComponent(place + (place.includes('Sri Lanka') ? '' : ', Sri Lanka'));
  const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${q}&format=json&limit=1&countrycodes=lk`, {
    headers: { 'User-Agent': 'AnutadhaTMS/1.0' },
  });
  if (!res.ok) return null;
  const data = await res.json();
  if (data.length === 0) return null;
  return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
}

async function fetchOsrmRoute(originLatLng, destLatLng) {
  const url = `${OSRM_BASE}/${originLatLng.lng},${originLatLng.lat};${destLatLng.lng},${destLatLng.lat}?overview=full&geometries=geojson`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('OSRM unavailable');
  const data = await res.json();
  if (data.code !== 'Ok' || !data.routes?.length) throw new Error('No route found');
  const route = data.routes[0];
  return {
    distanceKm: Math.round((route.distance / 1000) * 100) / 100,
    durationMin: Math.round(route.duration / 60),
    // GeoJSON coordinates are [lng, lat] pairs
    coords: route.geometry.coordinates,
    midpoint: route.geometry.coordinates[Math.floor(route.geometry.coordinates.length / 2)],
  };
}

function formatTime(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m} min`;
}

export default function RouteOptimizationDialog({ open, trip, onClose, onStartTrip }) {
  const [loading, setLoading] = useState(true);
  const [route, setRoute] = useState(null);
  const [originCoords, setOriginCoords] = useState(null);
  const [destCoords, setDestCoords] = useState(null);
  const [error, setError] = useState(null);
  const { data: locations, isLoading: locationsLoading } = useActiveLocations();

  useEffect(() => {
    if (!open || !trip) return;

    const calculate = async () => {
      setLoading(true);
      setError(null);
      setRoute(null);
      setOriginCoords(null);
      setDestCoords(null);

      try {
        const stops = trip.stops || [];
        const nextPendingStop = stops.find((s) => s.status !== 'delivered');
        if (!nextPendingStop) {
          setError('All stops are already delivered');
          setLoading(false);
          return;
        }
        if (stops.length === 0) {
          setError('No stops defined for this trip');
          setLoading(false);
          return;
        }

        const nextIndex = stops.findIndex((s) => s.id === nextPendingStop.id);
        const previousStop = nextIndex > 0 ? stops[nextIndex - 1] : null;
        const originName = previousStop ? previousStop.locationName : trip.origin;
        const destName = nextPendingStop.locationName;

        // Prefer the exact coordinates of saved locations; only fall back to a
        // public name search (OpenStreetMap) for stops that aren't saved ones.
        const [oCoords, dCoords] = await Promise.all([
          savedCoords(locations, { locationId: previousStop?.locationId, name: originName })
            || nominatimGeocode(originName),
          savedCoords(locations, { locationId: nextPendingStop.locationId, name: destName })
            || nominatimGeocode(destName),
        ]);

        if (!oCoords || !dCoords) {
          const missing = [!oCoords && originName, !dCoords && destName].filter(Boolean).map((n) => `"${n}"`).join(' and ');
          setError(`Could not locate ${missing}. Add it as a saved location (with a map pin) so the route can be calculated.`);
          setLoading(false);
          return;
        }

        setOriginCoords(oCoords);
        setDestCoords(dCoords);

        const result = await fetchOsrmRoute(oCoords, dCoords);
        setRoute({ ...result, originName, destName });
      } catch (err) {
        setError(err.message || 'Failed to calculate route.');
      }
      setLoading(false);
    };

    // Wait for saved locations so a slow load never sends a saved stop to the name search.
    if (!locationsLoading) calculate();
  }, [open, trip, locations, locationsLoading]);

  if (!open) return null;

  const polylinePositions = route?.coords
    ? route.coords.map(([lng, lat]) => [lat, lng])
    : [];

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <Box sx={{ px: 3, pt: 3, pb: 1 }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <Box sx={{ width: 36, height: 36, borderRadius: 2, bgcolor: 'primary.main', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <NavigationIcon sx={{ color: 'white', fontSize: 20 }} />
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>Suggested Route</Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>Best route to next delivery stop</Typography>
          </Box>
        </Stack>
      </Box>

      <DialogContent sx={{ px: 3 }}>
        {loading && (
          <Box sx={{ py: 6, textAlign: 'center' }}>
            <CircularProgress size={32} />
            <Typography variant="body2" sx={{ color: 'text.secondary', mt: 2 }}>Finding the best route…</Typography>
          </Box>
        )}

        {error && (
          <Box sx={{ py: 4, textAlign: 'center' }}>
            <Typography variant="body2" color="error">{error}</Typography>
          </Box>
        )}

        {!loading && route && (
          <Stack spacing={2}>
            {/* Map */}
            <Box sx={{ borderRadius: 2, overflow: 'hidden', border: '1px solid', borderColor: 'divider' }}>
              <MapContainer
                center={[SRI_LANKA_CENTER.lat, SRI_LANKA_CENTER.lng]}
                zoom={8}
                style={mapContainerStyle}
                zoomControl
              >
                <TileLayer url={OSM_TILE_URL} attribution={OSM_ATTRIBUTION} />
                {polylinePositions.length > 1 && (
                  <>
                    <Polyline positions={polylinePositions} color="#1E3A8A" weight={4} opacity={0.85} />
                    <FitRoute coords={route.coords} />
                  </>
                )}
                {originCoords && <Marker position={[originCoords.lat, originCoords.lng]} icon={originIcon} />}
                {destCoords && <Marker position={[destCoords.lat, destCoords.lng]} icon={destIcon} />}
              </MapContainer>
            </Box>

            {/* Route summary */}
            <Paper elevation={0} sx={{ p: 2, borderRadius: 2, border: '2px solid', borderColor: 'primary.main', bgcolor: 'primary.50' }}>
              <Stack direction="row" spacing={2} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }} noWrap>
                    {route.originName} → {route.destName}
                  </Typography>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                    <Chip
                      size="small"
                      label={formatTime(route.durationMin)}
                      variant="outlined"
                      sx={{ height: 22, fontSize: 11 }}
                    />
                    <Chip
                      size="small"
                      label="Road distance"
                      color="success"
                      variant="outlined"
                      sx={{ height: 22, fontSize: 10 }}
                    />
                  </Stack>
                </Box>
                <Chip
                  icon={<StraightenIcon />}
                  label={`${route.distanceKm} km`}
                  size="small"
                  color="primary"
                  variant="filled"
                  sx={{ fontSize: 12, height: 28, fontWeight: 700, flexShrink: 0 }}
                />
              </Stack>
            </Paper>

            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              Route via OpenStreetMap / OSRM. Travel time is estimated without real-time traffic.
            </Typography>
          </Stack>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
        <Button onClick={onClose} variant="outlined">Close</Button>
        <Button
          onClick={() => {
            const midpoint = route?.midpoint
              ? { lat: route.midpoint[1], lng: route.midpoint[0] }
              : null;
            onStartTrip(midpoint);
          }}
          variant="contained"
          startIcon={<NavigationIcon />}
          disabled={loading || !!error}
        >
          Start Trip
        </Button>
      </DialogActions>
    </Dialog>
  );
}
