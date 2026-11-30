import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { RoutePoint } from '../../shared/api/routes';

export default function RouteMap({ points, onAdd, center, ariaLabel }: { points: RoutePoint[]; onAdd?: (point: RoutePoint) => void; center?: RoutePoint; ariaLabel?: string }) {
  const element = useRef<HTMLDivElement>(null);
  const onAddRef = useRef(onAdd);
  onAddRef.current = onAdd;
  useEffect(() => {
    if (!element.current) return;
    const map = L.map(element.current, { scrollWheelZoom: false }).setView(center ? [center.lat, center.lng] : [49.0, 31.0], center ? 11 : 6);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>', maxZoom: 18 }).addTo(map);
    const latLngs = points.map((point) => L.latLng(point.lat, point.lng));
    latLngs.forEach((point, index) => L.circleMarker(point, { radius: 11, color: '#fff', weight: 2, fillColor: '#6a4e62', fillOpacity: 1 }).addTo(map).bindTooltip(String(index + 1), { permanent: true, direction: 'center', className: 'route-point-label' }));
    if (latLngs.length > 1) L.polyline(latLngs, { color: '#6a4e62', weight: 5, opacity: .85 }).addTo(map);
    if (latLngs.length) map.fitBounds(L.latLngBounds(latLngs).pad(.24), { maxZoom: 13 });
    if (onAddRef.current) map.on('click', (event: L.LeafletMouseEvent) => onAddRef.current?.({ lat: Number(event.latlng.lat.toFixed(6)), lng: Number(event.latlng.lng.toFixed(6)) }));
    window.setTimeout(() => map.invalidateSize(), 80);
    return () => { map.remove(); };
  }, [points, center?.lat, center?.lng]);
  return <div className="route-map" ref={element} role="img" aria-label={ariaLabel || (onAdd ? 'Мапа для вибору точок маршруту' : 'Мапа маршруту')} />;
}
