'use client';

import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Driver, VehicleTrackingOverview } from '@/types';
import { formatRelativeTime } from '@/lib/utils';

interface LiveTrackingMapProps {
  vehicles: VehicleTrackingOverview[];
  selectedVehicleId?: string | null;
  onSelectVehicle?: (vehicleId: string) => void;
}

export function LiveTrackingMap({
  vehicles,
  selectedVehicleId,
  onSelectVehicle,
}: LiveTrackingMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [22.65, 72.85], // Default corridor view (Gujarat/India)
      zoom: 7,
      zoomControl: true,
    });

    const mapboxToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
    if (mapboxToken) {
      L.tileLayer(
        `https://api.mapbox.com/styles/v1/mapbox/streets-v12/tiles/{z}/{x}/{y}?access_token=${mapboxToken}`,
        {
          tileSize: 512,
          zoomOffset: -1,
          attribution: '&copy; Mapbox &copy; OpenStreetMap | Cell Towers via OpenCelliD',
        }
      ).addTo(map);
    } else {
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors | Cell Towers via OpenCelliD (CC BY-SA 4.0)',
      }).addTo(map);
    }

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = layerGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();
    const bounds: L.LatLngTuple[] = [];

    vehicles.forEach(({ vehicle, latestTracking }) => {
      const isSelected = selectedVehicleId === vehicle._id;
      const driver = typeof vehicle.driverId === 'object' ? (vehicle.driverId as Driver) : null;

      // Render assigned route polyline & checkpoints if vehicle is selected or in transit
      if (vehicle.checkpoints && vehicle.checkpoints.length > 0 && (isSelected || vehicles.length <= 5)) {
        const routePoints: L.LatLngExpression[] = vehicle.checkpoints.map((cp) => [
          cp.latitude,
          cp.longitude,
        ]);

        L.polyline(routePoints, {
          color: isSelected ? '#2563eb' : '#94a3b8',
          weight: isSelected ? 4 : 2,
          dashArray: '6 6',
          opacity: 0.75,
        }).addTo(layerGroup);

        vehicle.checkpoints.forEach((cp) => {
          bounds.push([cp.latitude, cp.longitude]);
          L.circleMarker([cp.latitude, cp.longitude], {
            radius: cp.reached ? 6 : 5,
            color: cp.reached ? '#059669' : '#64748b',
            fillColor: cp.reached ? '#10b981' : '#ffffff',
            fillOpacity: 1,
            weight: 2,
          })
            .bindPopup(
              `<div style="font-size:12px;">
                <strong>${cp.name}</strong><br/>
                Status: ${cp.reached ? 'Checkpoint Reached (Evidence-backed)' : 'Pending'}<br/>
                Route: ${vehicle.assignedRoute}
              </div>`
            )
            .addTo(layerGroup);
        });
      }

      if (!latestTracking) return;

      const hasTower =
        typeof latestTracking.towerLatitude === 'number' &&
        typeof latestTracking.towerLongitude === 'number';
      const hasEstimate =
        typeof latestTracking.estimatedLatitude === 'number' &&
        typeof latestTracking.estimatedLongitude === 'number';

      if (!hasTower && !hasEstimate) return;

      const radius = latestTracking.uncertaintyRadiusMeters || 2500;

      // 1. Tower Coverage Uncertainty Circle
      if (hasTower) {
        const towerLat = latestTracking.towerLatitude!;
        const towerLon = latestTracking.towerLongitude!;
        bounds.push([towerLat, towerLon]);

        L.circle([towerLat, towerLon], {
          radius,
          color: '#0284c7',
          fillColor: '#38bdf8',
          fillOpacity: 0.14,
          weight: 1.5,
          dashArray: '4 4',
        })
          .bindPopup(
            `<div style="font-size:12px;">
              <strong>Tower Coverage Uncertainty</strong><br/>
              Radius: ~${(radius / 1000).toFixed(2)} km<br/>
              Radio: ${latestTracking.servingTowerInfo?.radioType || 'Unknown'}<br/>
              Cell ID: ${latestTracking.servingTowerInfo?.cellId || 'N/A'}
            </div>`
          )
          .addTo(layerGroup);

        // 2. Separate Marker: Tower Location (Radio Antenna icon badge)
        const towerIcon = L.divIcon({
          className: 'custom-tower-marker',
          html: `<div style="display:flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:9999px;background:#0f172a;color:#38bdf8;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.3);font-size:11px;font-weight:700;">T</div>`,
          iconSize: [26, 26],
          iconAnchor: [13, 13],
        });

        L.marker([towerLat, towerLon], { icon: towerIcon })
          .bindPopup(
            `<div style="font-size:12px;min-width:190px;">
              <div style="font-weight:700;color:#0f172a;">Cell Tower Location (OpenCelliD)</div>
              <div style="color:#475569;margin-top:2px;">Not an exact vehicle GPS position</div>
              <hr style="margin:6px 0;border-color:#e2e8f0;"/>
              <div><strong>Radio:</strong> ${latestTracking.servingTowerInfo?.radioType || '—'}</div>
              <div><strong>MCC/MNC:</strong> ${latestTracking.servingTowerInfo?.mcc || '—'} / ${latestTracking.servingTowerInfo?.mnc ?? '—'}</div>
              <div><strong>Cell ID:</strong> ${latestTracking.servingTowerInfo?.cellId || '—'}</div>
              <div><strong>Est. Range:</strong> ~${(radius / 1000).toFixed(2)} km</div>
            </div>`
          )
          .addTo(layerGroup);
      }

      // 3. Separate Marker: Estimated Vehicle Area (Offset slightly if identical to tower so both remain distinguishable)
      if (hasEstimate) {
        const estLat = latestTracking.estimatedLatitude!;
        const estLon = latestTracking.estimatedLongitude!;
        const areaIcon = L.divIcon({
          className: 'custom-vehicle-area-marker',
          html: `<div style="display:flex;align-items:center;gap:4px;padding:4px 8px;border-radius:9999px;background:${
            isSelected ? '#1d4ed8' : '#2563eb'
          };color:#fff;border:2px solid #fff;box-shadow:0 3px 10px rgba(37,99,235,0.4);font-size:11px;font-weight:700;white-space:nowrap;">${vehicle.vehicleNumber}</div>`,
          iconSize: [96, 26],
          iconAnchor: [48, -6],
        });

        const marker = L.marker([estLat, estLon], { icon: areaIcon });
        marker.on('click', () => {
          onSelectVehicle?.(vehicle._id);
        });
        marker
          .bindPopup(
            `<div style="font-size:12px;min-width:210px;">
              <div style="font-weight:700;color:#1d4ed8;">Approximate Vehicle Area: ${vehicle.vehicleNumber}</div>
              <div><strong>Driver:</strong> ${driver?.name || 'Unassigned'}</div>
              <div><strong>Route:</strong> ${vehicle.assignedRoute}</div>
              <div><strong>Confidence:</strong> ${latestTracking.confidence} (${latestTracking.confidenceScore}%)</div>
              <div><strong>Status:</strong> ${latestTracking.locationStatus}</div>
              <div><strong>Last Observation:</strong> ${formatRelativeTime(latestTracking.timestamp)}</div>
            </div>`
          )
          .addTo(layerGroup);
      }
    });

    if (selectedVehicleId) {
      const selected = vehicles.find((v) => v.vehicle._id === selectedVehicleId);
      if (
        selected?.latestTracking?.estimatedLatitude &&
        selected?.latestTracking?.estimatedLongitude
      ) {
        map.setView(
          [
            selected.latestTracking.estimatedLatitude,
            selected.latestTracking.estimatedLongitude,
          ],
          11,
          { animate: true }
        );
        return;
      }
    }

    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 11 });
    }
  }, [vehicles, selectedVehicleId, onSelectVehicle]);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
      <div ref={mapContainerRef} className="h-full w-full min-h-[420px]" />
      <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex flex-wrap gap-2 rounded-lg border border-slate-200/90 bg-white/95 px-3 py-2 text-[11px] shadow-sm">
        <span className="flex items-center gap-1.5 font-medium text-slate-700">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-slate-900 text-[9px] font-bold text-sky-400">
            T
          </span>
          Cell Tower Location (OpenCelliD)
        </span>
        <span className="flex items-center gap-1.5 font-medium text-slate-700">
          <span className="inline-block h-3 w-3 rounded-full bg-blue-600" />
          Estimated Vehicle Area
        </span>
        <span className="flex items-center gap-1.5 font-medium text-slate-700">
          <span className="inline-block h-3 w-3 rounded-full border border-dashed border-sky-600 bg-sky-200/60" />
          Coverage Uncertainty
        </span>
      </div>
    </div>
  );
}
