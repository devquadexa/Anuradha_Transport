// Sri Lanka map defaults — used by Leaflet components
export const SRI_LANKA_CENTER = { lat: 7.8731, lng: 80.7718 };
export const SRI_LANKA_BOUNDS = {
  north: 10.2,
  south: 5.5,
  west: 79.0,
  east: 82.5,
};

// Leaflet OSM tile layer
export const OSM_TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
export const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

// Nominatim (OpenStreetMap geocoding) — free, 1 req/sec limit
export const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org';
export const NOMINATIM_HEADERS = { 'User-Agent': 'AnutadhaTMS/1.0' };

// Photon (Komoot) — free address autocomplete, no API key
export const PHOTON_BASE = 'https://photon.komoot.io/api';

// OSRM public routing API — free, no API key
export const OSRM_BASE = 'https://router.project-osrm.org/route/v1/driving';
