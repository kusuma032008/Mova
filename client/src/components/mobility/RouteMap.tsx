import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

export interface ParkingSpot {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  capacity: number;
  current_occupancy: number;
  price: number;
  is_active: boolean;
  estimatedDistanceKm?: number;
  estimatedWalkingMinutes?: number;
  availabilityPercent?: number;
  recommendationScore?: number;
}

interface RouteMapProps {
  // Routing mode props
  coordinates?: { lat: number; lng: number }[];
  originLabel?: string;
  destinationLabel?: string;
  emergencyMode?: boolean;

  // Parking/Fleet mode props
  mode?: 'routing' | 'parking' | 'fleet';
  spots?: ParkingSpot[];
  recommendedSpotId?: string;
  onSpotClick?: (spot: ParkingSpot) => void;
  deliveries?: {
    id: string;
    recipient_name: string;
    destination_text: string;
    latitude: number;
    longitude: number;
    priority: string;
  }[];
}

export const RouteMap: React.FC<RouteMapProps> = ({
  coordinates = [],
  originLabel = 'Origin',
  destinationLabel = 'Destination',
  emergencyMode = false,
  mode = 'routing',
  spots = [],
  recommendedSpotId = undefined,
  onSpotClick = undefined,
  deliveries = [],
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const polylineRef = useRef<L.Polyline | null>(null);
  const markersRef = useRef<L.Marker[]>([]);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Initialize Leaflet Map if not already created
    if (!mapRef.current) {
      // Default center San Francisco coordinates
      mapRef.current = L.map(mapContainerRef.current, {
        zoomControl: true,
        scrollWheelZoom: true,
      }).setView([37.7749, -122.4194], 13);

      // Load free OpenStreetMap raster tiles
      // Client-side CSS filters in index.css will convert this to Dark Mode dynamically
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        subdomains: 'abc',
        maxZoom: 19
      }).addTo(mapRef.current);
    }

    const map = mapRef.current;

    // Clear old route polylines
    if (polylineRef.current) {
      map.removeLayer(polylineRef.current);
      polylineRef.current = null;
    }
    // Clear old markers
    markersRef.current.forEach(marker => map.removeLayer(marker));
    markersRef.current = [];

    if (mode === 'fleet') {
      // ==========================================
      // FLEET MODE
      // ==========================================
      const markerLatLngs: L.LatLngTuple[] = [];

      // 1. Draw delivery markers
      if (deliveries && deliveries.length > 0) {
        deliveries.forEach((d) => {
          if (!d.latitude || !d.longitude) return;
          const latlng: L.LatLngTuple = [d.latitude, d.longitude];
          markerLatLngs.push(latlng);

          const deliveryIcon = L.divIcon({
            className: 'custom-div-icon',
            html: `
              <div class="flex items-center justify-center h-6 w-6 rounded-full border-2 border-slate-900 bg-amber-500 font-bold text-[9px] text-white shadow-md">
                D
              </div>
            `,
            iconSize: [24, 24],
            iconAnchor: [12, 12]
          });

          const popupContent = `
            <div class="text-slate-100 p-2 font-sans space-y-1 min-w-[135px] select-none">
              <h4 class="font-bold text-xs text-white">${d.recipient_name}</h4>
              <p class="text-[9px] text-slate-400">${d.destination_text}</p>
              <div class="pt-1 flex gap-1">
                <span class="px-1.5 py-0.5 rounded text-[8px] font-bold uppercase bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  Priority: ${d.priority}
                </span>
              </div>
            </div>
          `;

          const marker = L.marker(latlng, { icon: deliveryIcon })
            .addTo(map)
            .bindPopup(popupContent);
          markersRef.current.push(marker);
        });
      }

      // 2. Draw vehicle/depot marker and optimized route polyline if coordinates path is set
      if (coordinates && coordinates.length > 0) {
        const latlngs = coordinates.map(c => [c.lat, c.lng] as L.LatLngTuple);
        polylineRef.current = L.polyline(latlngs, {
          color: '#3b82f6', // Premium Blue
          weight: 4,
          opacity: 0.85
        }).addTo(map);

        // Vehicle Depot start pin
        const startPoint = latlngs[0];
        const depotIcon = L.divIcon({
          className: 'custom-div-icon',
          html: `
            <div class="relative flex items-center justify-center h-8 w-8 rounded-full border-2 border-slate-900 bg-blue-600 font-extrabold text-[10px] text-white shadow-xl shadow-blue-500/50">
              <span class="absolute -inset-1 rounded-full border-2 border-blue-400 animate-ping opacity-60"></span>
              V
            </div>
          `,
          iconSize: [32, 32],
          iconAnchor: [16, 16]
        });
        const depotMarker = L.marker(startPoint, { icon: depotIcon })
          .addTo(map)
          .bindPopup('<b>Vehicle Depot</b>');
        markersRef.current.push(depotMarker);
        
        // Also add the start coordinates to bounds calculation
        markerLatLngs.push(startPoint);
      }

      // Fit bounds to cover markers and routes
      if (markerLatLngs.length > 0) {
        const bounds = L.latLngBounds(markerLatLngs);
        map.fitBounds(bounds, { padding: [50, 50] });
      }
    } else if (mode === 'parking') {
      // ==========================================
      // PARKING MODE
      // ==========================================
      if (spots && spots.length > 0) {
        const markerLatLngs: L.LatLngTuple[] = [];

        spots.forEach((spot) => {
          const latlng: L.LatLngTuple = [spot.latitude, spot.longitude];
          markerLatLngs.push(latlng);

          const isRecommended = spot.id === recommendedSpotId;
          const fillPercent = Math.round((spot.current_occupancy / spot.capacity) * 100);
          const available = spot.capacity - spot.current_occupancy;
          const status = spot.current_occupancy >= spot.capacity ? 'FULL' : 'AVAILABLE';

          // Choose color based on occupancy
          let statusColor = 'bg-emerald-500 border-emerald-400';
          if (fillPercent >= 85) {
            statusColor = 'bg-rose-500 border-rose-400';
          } else if (fillPercent >= 50) {
            statusColor = 'bg-amber-500 border-amber-400';
          }

          // Build custom HTML pin icon representation
          let iconHtml = '';
          let iconSize: [number, number] = [24, 24];
          let iconAnchor: [number, number] = [12, 12];

          if (isRecommended) {
            iconHtml = `
              <div class="relative flex items-center justify-center h-8 w-8 rounded-full border-2 border-slate-900 bg-brand-500 font-extrabold text-[10px] text-white shadow-xl shadow-brand-500/50">
                <span class="absolute -inset-1 rounded-full border-2 border-brand-400 animate-ping opacity-60"></span>
                P
              </div>
            `;
            iconSize = [32, 32];
            iconAnchor = [16, 16];
          } else {
            iconHtml = `
              <div class="flex items-center justify-center h-6 w-6 rounded-full border-2 border-slate-900 ${statusColor} font-bold text-[9px] text-white shadow-md">
                P
              </div>
            `;
          }

          const spotIcon = L.divIcon({
            className: 'custom-div-icon',
            html: iconHtml,
            iconSize,
            iconAnchor
          });

          // Custom styled Popup Content
          const popupContent = `
            <div class="text-slate-100 p-2 font-sans space-y-2 select-none min-w-[150px]">
              <div class="flex justify-between items-center gap-2 border-b border-slate-800 pb-1.5">
                <h4 class="font-bold text-xs text-white">${spot.name}</h4>
                ${isRecommended ? '<span class="text-[8px] bg-brand-500/20 border border-brand-500/30 text-brand-400 font-bold px-1 py-0.5 rounded uppercase">★ AI BEST</span>' : ''}
              </div>
              <div class="text-[10px] space-y-1 text-slate-400">
                <div class="flex justify-between">
                  <span>Occupancy:</span>
                  <span class="font-bold text-slate-200">${fillPercent}%</span>
                </div>
                <div class="flex justify-between">
                  <span>Available:</span>
                  <span class="font-bold text-emerald-400">${available} spaces</span>
                </div>
                <div class="flex justify-between">
                  <span>Price:</span>
                  <span class="font-bold text-slate-200">₹${Math.round(spot.price * 12)}/hour</span>
                </div>
                <div class="flex justify-between border-t border-slate-800/80 pt-1.5 text-[9px]">
                  <span>Status:</span>
                  <span class="font-bold uppercase ${status === 'FULL' ? 'text-rose-400' : 'text-emerald-400'}">${status}</span>
                </div>
              </div>
            </div>
          `;

          const marker = L.marker(latlng, { icon: spotIcon })
            .addTo(map)
            .bindPopup(popupContent);

          // Trigger click callback if provided
          marker.on('click', () => {
            if (onSpotClick) {
              onSpotClick(spot);
            }
          });

          // Open popup immediately if recommended
          if (isRecommended) {
            setTimeout(() => {
              marker.openPopup();
            }, 100);
          }

          markersRef.current.push(marker);
        });

        // Fit bounds to cover all spots
        if (markerLatLngs.length > 0) {
          const bounds = L.latLngBounds(markerLatLngs);
          map.fitBounds(bounds, { padding: [50, 50] });
        }
      }
    } else {
      // ==========================================
      // ROUTING MODE (DEFAULT)
      // ==========================================
      if (coordinates && coordinates.length > 0) {
        const latlngs = coordinates.map(c => [c.lat, c.lng] as L.LatLngTuple);
        
        const color = emergencyMode ? '#ef4444' : '#0ea5e9'; // Red for emergency, Blue for normal
        const weight = emergencyMode ? 6 : 4;
        const dashArray = emergencyMode ? '10, 10' : undefined; // Dash outline for emergency routing

        polylineRef.current = L.polyline(latlngs, {
          color,
          weight,
          opacity: 0.85,
          dashArray
        }).addTo(map);

        // Add Start Marker
        const startPoint = latlngs[0];
        const startIcon = L.divIcon({
          className: 'custom-div-icon',
          html: `<div class="flex items-center justify-center h-6 w-6 rounded-full border-2 border-slate-900 bg-emerald-500 font-bold text-[9px] text-white shadow-lg">${originLabel.charAt(0)}</div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12]
        });
        const startMarker = L.marker(startPoint, { icon: startIcon }).addTo(map)
          .bindPopup(`<b>Start:</b> ${originLabel}`);
        markersRef.current.push(startMarker);

        // Add Destination Marker
        const endPoint = latlngs[latlngs.length - 1];
        const endIcon = L.divIcon({
          className: 'custom-div-icon',
          html: `<div class="flex items-center justify-center h-6 w-6 rounded-full border-2 border-slate-900 bg-rose-500 font-bold text-[9px] text-white shadow-lg">${destinationLabel.charAt(0)}</div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12]
        });
        const endMarker = L.marker(endPoint, { icon: endIcon }).addTo(map)
          .bindPopup(`<b>Destination:</b> ${destinationLabel}`);
        markersRef.current.push(endMarker);

        // Fit bounds to polyline paths
        const bounds = L.latLngBounds(latlngs);
        map.fitBounds(bounds, { padding: [40, 40] });
      }
    }

    return () => {
      // Cleanup on dependencies re-fire
    };
  }, [coordinates, originLabel, destinationLabel, emergencyMode, mode, spots, recommendedSpotId]);

  // Adjust zoom invalidation if layout size changes
  useEffect(() => {
    const handleResize = () => {
      if (mapRef.current) {
        mapRef.current.invalidateSize();
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="relative w-full h-full min-h-[300px] rounded-xl overflow-hidden border border-slate-800 shadow-lg">
      <div ref={mapContainerRef} className="w-full h-full bg-slate-950" />
      
      {/* Simulation Advisory Banner overlay */}
      <div className="absolute bottom-4 left-4 z-[400] glass-panel px-3 py-1.5 rounded-lg text-[10px] text-slate-400 max-w-[200px]">
        <p className="font-semibold text-slate-200">Map Status</p>
        <p>AI-assisted simulated coordinate paths. Verify conditions dynamically.</p>
      </div>
    </div>
  );
};

export default RouteMap;
