import { MapContainer, Marker, TileLayer, useMapEvents } from 'react-leaflet';
import { sportIcon } from '../utils';

// Listens for clicks on the map and reports the clicked point.
function ClickHandler({ onPick }) {
  useMapEvents({ click: (e) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

// A small map where the host clicks to drop a pin on the venue.
export default function MapPicker({ value, center, sport, onChange }) {
  const start = value || center;
  return (
    <div>
      <MapContainer center={[start.lat, start.lng]} zoom={14} className="map map-picker">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickHandler onPick={onChange} />
        {value && <Marker position={[value.lat, value.lng]} icon={sportIcon(sport)} />}
      </MapContainer>
      <p className="muted small">
        {value ? `📍 Pinned at ${value.lat.toFixed(4)}, ${value.lng.toFixed(4)} - click again to move it` : 'Click on the map to mark the venue'}
      </p>
    </div>
  );
}
