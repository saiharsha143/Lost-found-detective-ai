"use client";

import { MapContainer, Marker, TileLayer, useMapEvents } from "react-leaflet";
import L from "leaflet";
import { useMemo } from "react";
import "leaflet/dist/leaflet.css";

const markerIcon = L.divIcon({
  className: "map-pin",
  html: '<span class="map-pin-dot"></span>',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

function LocationMarker({ position, onChange }: { position: [number, number]; onChange: (value: [number, number]) => void }) {
  useMapEvents({ click(event) { onChange([event.latlng.lat, event.latlng.lng]); } });
  return <Marker position={position} icon={markerIcon} />;
}

export default function MapPicker({ position, onChange }: { position: [number, number]; onChange: (value: [number, number]) => void }) {
  const center = useMemo<[number, number]>(() => [37.4275, -122.1697], []);
  return <MapContainer center={center} zoom={15} scrollWheelZoom={false} className="location-map">
    <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
    <LocationMarker position={position} onChange={onChange} />
  </MapContainer>;
}
