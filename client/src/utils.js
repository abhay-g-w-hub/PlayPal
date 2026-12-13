import L from 'leaflet';

export const SPORTS = {
  football: { label: 'Football', emoji: '⚽' },
  cricket: { label: 'Cricket', emoji: '🏏' },
  badminton: { label: 'Badminton', emoji: '🏸' },
  basketball: { label: 'Basketball', emoji: '🏀' },
  volleyball: { label: 'Volleyball', emoji: '🏐' },
  tennis: { label: 'Tennis', emoji: '🎾' },
};
export const SKILL_LEVELS = ['beginner', 'intermediate', 'advanced'];

export const sportLabel = (s) => `${SPORTS[s]?.emoji || '🏅'} ${SPORTS[s]?.label || s}`;
export const capitalize = (s = '') => s.charAt(0).toUpperCase() + s.slice(1);

// Map pin showing the sport's emoji. Using a divIcon also avoids Leaflet's
// well-known "missing default marker image" problem in bundled React apps.
export const sportIcon = (sport, full = false) =>
  L.divIcon({
    className: '',
    html: `<div class="pin ${full ? 'pin-full' : ''}"><span>${SPORTS[sport]?.emoji || '📍'}</span></div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 36],
    popupAnchor: [0, -32],
  });

export const youIcon = L.divIcon({ className: '', html: '<div class="you-dot"></div>', iconSize: [18, 18], iconAnchor: [9, 9] });

// GeoJSON stores [lng, lat]; Leaflet wants [lat, lng]. Convert in one place.
export const toLatLng = (game) => [game.location.coordinates[1], game.location.coordinates[0]];

// Straight-line distance between two points (Haversine formula), in km.
export function distanceKm(a, b) {
  const R = 6371;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function formatDistance(km) {
  return km < 1 ? `${Math.round(km * 1000)} m away` : `${km.toFixed(1)} km away`;
}

export function formatWhen(iso) {
  const d = new Date(iso);
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);
  const time = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  if (d.toDateString() === today.toDateString()) return `Today, ${time}`;
  if (d.toDateString() === tomorrow.toDateString()) return `Tomorrow, ${time}`;
  return `${d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })}, ${time}`;
}

// <input type="datetime-local"> needs "YYYY-MM-DDTHH:mm" in local time.
export function toLocalInput(iso) {
  const d = iso ? new Date(iso) : new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// Gets the browser's location, or falls back to the city centre from the API.
export function getUserLocation(fallback) {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve({ ...fallback, approximate: true });
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude, approximate: false }),
      () => resolve({ ...fallback, approximate: true }),
      { timeout: 8000, maximumAge: 300000 }
    );
  });
}
