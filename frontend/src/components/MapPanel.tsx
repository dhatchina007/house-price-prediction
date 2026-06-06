import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMapEvents } from "react-leaflet";

delete ((L.Icon.Default.prototype as unknown) as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

type Props = {
  latitude?: number;
  longitude?: number;
  label: string;
  primaryValue?: string;
  secondaryValue?: string;
  locationMeta?: string;
  onPick: (latitude: number, longitude: number) => void;
};

const MapClickHandler = ({
  onPick,
}: {
  onPick: (latitude: number, longitude: number) => void;
}) => {
  useMapEvents({
    click(event: any) {
      onPick(event.latlng.lat, event.latlng.lng);
    },
  });

  return null;
};

export const MapPanel = ({
  latitude,
  longitude,
  label,
  primaryValue,
  secondaryValue,
  locationMeta,
  onPick,
}: Props) => {
  const center: [number, number] =
    latitude !== undefined && longitude !== undefined
      ? [latitude, longitude]
      : [20.5937, 78.9629];

  return (
    <div className="map-panel">
      <div className="map-overlay">
        <div className="map-overlay-card">
          <p className="map-overlay-kicker">Parcel View</p>
          <h3>{label || "Choose a parcel location"}</h3>
          <p>{locationMeta || "Search a place or click the map to pin the land parcel."}</p>
          <div className="map-overlay-metrics">
            <div>
              <span>Estimated value</span>
              <strong>{primaryValue || "Waiting for estimate"}</strong>
            </div>
            <div>
              <span>Unit value</span>
              <strong>{secondaryValue || "Add parcel data"}</strong>
            </div>
          </div>
          {latitude !== undefined && longitude !== undefined ? (
            <div className="map-overlay-coords">
              {latitude.toFixed(5)}, {longitude.toFixed(5)}
            </div>
          ) : null}
        </div>
      </div>
      <MapContainer center={center} zoom={latitude ? 12 : 3} scrollWheelZoom className="map-canvas">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapClickHandler onPick={onPick} />
        {latitude !== undefined && longitude !== undefined ? (
          <Marker position={[latitude, longitude]}>
            <Popup>
              <strong>{label || "Selected parcel"}</strong>
              <div>{locationMeta || "Pinned location"}</div>
              <div>{primaryValue || "Estimate pending"}</div>
              <div>{secondaryValue || ""}</div>
            </Popup>
          </Marker>
        ) : null}
      </MapContainer>
    </div>
  );
};
