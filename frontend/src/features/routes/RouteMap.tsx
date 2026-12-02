import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { RoutePoint } from '../../shared/api/routes';

export default function RouteMap({ points, onAdd, center, ariaLabel }: { points: RoutePoint[]; onAdd?: (point: RoutePoint) => void; center?: RoutePoint; ariaLabel?: string }) {
  const element = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const onAddRef = useRef(onAdd);
  onAddRef.current = onAdd;
  useEffect(() => {
    if (!element.current) return;
    const map = L.map(element.current, { scrollWheelZoom: false }).setView(center ? [center.lat, center.lng] : [49.0, 31.0], center ? 11 : 6);
    mapRef.current = map;
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>', maxZoom: 18 }).addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    if (onAddRef.current) map.on('click', (event: L.LeafletMouseEvent) => onAddRef.current?.({ lat: Number(event.latlng.lat.toFixed(6)), lng: Number(event.latlng.lng.toFixed(6)) }));
    window.setTimeout(() => map.invalidateSize(), 80);
    return () => { map.remove(); mapRef.current = null; routeLayerRef.current = null; };
  }, []);
  useEffect(() => {
    if (center) mapRef.current?.setView([center.lat, center.lng], 13);
  }, [center?.lat, center?.lng]);
  useEffect(() => {
    const map = mapRef.current;
    const layer = routeLayerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();
    const latLngs = points.map((point) => L.latLng(point.lat, point.lng));
    latLngs.forEach((point, index) => L.circleMarker(point, { radius: 11, color: '#fff', weight: 2, fillColor: '#6a4e62', fillOpacity: 1 }).addTo(layer).bindTooltip(String(index + 1), { permanent: true, direction: 'center', className: 'route-point-label' }));
    if (latLngs.length > 1) L.polyline(latLngs, { color: '#6a4e62', weight: 5, opacity: .85 }).addTo(layer);
    if (!onAdd && latLngs.length) map.fitBounds(L.latLngBounds(latLngs).pad(.24), { maxZoom: 13 });
  }, [points, onAdd]);
  const label = ariaLabel || (onAdd ? 'Мапа для вибору точок маршруту. Натисніть Enter, щоб додати точку в центрі мапи.' : 'Мапа маршруту');
  return <div className="route-map" ref={element} role={onAdd ? 'button' : 'img'} tabIndex={onAdd ? 0 : undefined} aria-label={label} onKeyDown={onAdd ? (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); const center = mapRef.current?.getCenter(); if (center) onAdd({ lat: Number(center.lat.toFixed(6)), lng: Number(center.lng.toFixed(6)) }); } } : undefined} />;
}
