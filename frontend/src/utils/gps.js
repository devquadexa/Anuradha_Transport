import { OSRM_BASE, NOMINATIM_BASE, NOMINATIM_HEADERS } from '../config/googleMaps';

/**
 * Get the current GPS position from the browser's Geolocation API.
 * In development, checks for window.__GPS_OVERRIDE first (set by the dev panel).
 */
export function getCurrentPosition() {
  return new Promise((resolve) => {
    if (window.__GPS_OVERRIDE) {
      resolve({ ...window.__GPS_OVERRIDE });
      return;
    }
    if (!navigator.geolocation) {
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  });
}

/**
 * Straight-line distance in km between two GPS points (Haversine formula).
 */
export function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

/**
 * Road distance in km via OSRM (free, no API key).
 * Falls back to Haversine if OSRM is unavailable.
 */
export async function getDrivingDistanceKm(lat1, lon1, lat2, lon2) {
  try {
    const url = `${OSRM_BASE}/${lon1},${lat1};${lon2},${lat2}?overview=false`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      const distance = data.routes?.[0]?.distance;
      if (distance != null) return Math.round((distance / 1000) * 100) / 100;
    }
  } catch {
    // fall through to Haversine
  }
  return calculateDistanceKm(lat1, lon1, lat2, lon2);
}

/**
 * Get road distance AND estimated travel time via OSRM.
 * Returns { distanceKm, durationMin } or null on failure.
 */
export async function getOsrmRoute(lat1, lon1, lat2, lon2) {
  try {
    const url = `${OSRM_BASE}/${lon1},${lat1};${lon2},${lat2}?overview=full&geometries=geojson`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      const route = data.routes?.[0];
      if (route) {
        return {
          distanceKm: Math.round((route.distance / 1000) * 100) / 100,
          durationMin: Math.round(route.duration / 60),
          geometry: route.geometry, // GeoJSON LineString
        };
      }
    }
  } catch {
    // silent
  }
  return null;
}

/**
 * Get a multi-waypoint OSRM route.
 * @param {Array<{lat, lng}>} waypoints
 * Returns { distanceKm, durationMin, geometry } or null.
 */
export async function getOsrmMultiRoute(waypoints) {
  if (waypoints.length < 2) return null;
  try {
    const coords = waypoints.map((w) => `${w.lng},${w.lat}`).join(';');
    const url = `${OSRM_BASE}/${coords}?overview=full&geometries=geojson`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      const route = data.routes?.[0];
      if (route) {
        return {
          distanceKm: Math.round((route.distance / 1000) * 100) / 100,
          durationMin: Math.round(route.duration / 60),
          legs: (data.routes[0].legs || []).map((leg) => ({
            distanceKm: Math.round((leg.distance / 1000) * 100) / 100,
            durationMin: Math.round(leg.duration / 60),
          })),
          geometry: route.geometry,
        };
      }
    }
  } catch {
    // silent
  }
  return null;
}

/**
 * Reverse geocode coordinates to a place name using Nominatim (free, OSM).
 */
export async function reverseGeocode(latitude, longitude) {
  try {
    const url = `${NOMINATIM_BASE}/reverse?lat=${latitude}&lon=${longitude}&format=json`;
    const res = await fetch(url, { headers: NOMINATIM_HEADERS });
    if (res.ok) {
      const data = await res.json();
      if (data.display_name) {
        // Shorten: pick locality + district + province
        const a = data.address || {};
        const parts = [
          a.suburb || a.neighbourhood || a.village || a.town || a.city_district,
          a.city || a.town || a.county,
          a.state_district || a.state,
        ].filter(Boolean);
        return parts.length > 0 ? parts.join(', ') : data.display_name.split(',').slice(0, 3).join(',').trim();
      }
    }
  } catch {
    // silent
  }
  return null;
}

/**
 * Forward geocode an address string using Nominatim.
 * Returns { lat, lng } or null.
 */
export async function forwardGeocode(address) {
  try {
    const query = encodeURIComponent(address + (address.includes('Sri Lanka') ? '' : ', Sri Lanka'));
    const url = `${NOMINATIM_BASE}/search?q=${query}&format=json&limit=1&countrycodes=lk`;
    const res = await fetch(url, { headers: NOMINATIM_HEADERS });
    if (res.ok) {
      const data = await res.json();
      if (data.length > 0) {
        return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
      }
    }
  } catch {
    // silent
  }
  return null;
}
