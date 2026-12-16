const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org';
const UA = 'AnutadhaTMS/1.0';

/**
 * Geocode a free-text address into { latitude, longitude } via Nominatim (OpenStreetMap).
 * Free, no API key required. Rate limit: 1 req/sec enforced by callers.
 * Returns null if the address is empty or geocoding finds no match.
 */
async function geocodeAddress(addressText) {
  if (!addressText || !addressText.trim()) return null;

  try {
    const q = addressText.toLowerCase().includes('sri lanka')
      ? addressText
      : `${addressText}, Sri Lanka`;
    const url = `${NOMINATIM_BASE}/search?q=${encodeURIComponent(q)}&format=json&limit=1&countrycodes=lk`;
    const response = await fetch(url, { headers: { 'User-Agent': UA } });
    if (!response.ok) return null;
    const data = await response.json();
    if (Array.isArray(data) && data.length > 0) {
      return { latitude: parseFloat(data[0].lat), longitude: parseFloat(data[0].lon) };
    }
    return null;
  } catch {
    return null;
  }
}

module.exports = { geocodeAddress };
