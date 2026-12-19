'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { AlertCircle, MapPin, Radio, ShieldAlert } from 'lucide-react';
import { AdminShell } from '@/components/layout/AdminShell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/api';
import { Driver, VehicleTrackingOverview } from '@/types';
import { cn, formatRelativeTime } from '@/lib/utils';

const LiveTrackingMap = dynamic(
  () => import('@/components/map/LiveTrackingMap').then((mod) => mod.LiveTrackingMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[520px] items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-sm text-slate-500">
        Loading map tiles...
      </div>
    ),
  }
);

function LiveMapContent() {
  const searchParams = useSearchParams();
  const initialVehicleId = searchParams.get('vehicleId');

  const [vehicles, setVehicles] = useState<VehicleTrackingOverview[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(initialVehicleId);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadVehicles = useCallback(async () => {
    try {
      const res = await api.getTrackingVehicles();
      setVehicles(res.vehicles);
      if (!selectedId && res.vehicles.length > 0) {
        setSelectedId(res.vehicles[0].vehicle._id);
      }
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load live map data');
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  useEffect(() => {
    loadVehicles();
  }, [loadVehicles]);

  const selected = vehicles.find((v) => v.vehicle._id === selectedId) || null;
  const selectedDriver =
    selected && typeof selected.vehicle.driverId === 'object'
      ? (selected.vehicle.driverId as Driver)
      : null;

  return (
    <AdminShell onLiveEvent={() => loadVehicles()}>
      <div className="space-y-4">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Live Cell-Tower Area Map</h2>
            <p className="text-sm text-slate-500">
              Displays OpenCelliD tower coordinates and estimated vehicle coverage zones (never exact GPS).
            </p>
          </div>
          <Badge variant="info" className="w-fit">
            <Radio className="h-3.5 w-3.5" /> OpenCelliD + Route Corridor View
          </Badge>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div className="h-[540px]">
              <LiveTrackingMap
                vehicles={vehicles}
                selectedVehicleId={selectedId}
                onSelectVehicle={(id) => setSelectedId(id)}
              />
            </div>
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Fleet Selection ({vehicles.length})</CardTitle>
                <CardDescription>Select a vehicle to inspect tower coverage</CardDescription>
              </CardHeader>
              <CardContent className="max-h-[240px] space-y-2 overflow-y-auto">
                {loading ? (
                  <div className="h-24 animate-pulse rounded-lg bg-slate-100" />
                ) : vehicles.length === 0 ? (
                  <p className="text-xs text-slate-500">No vehicles registered yet.</p>
                ) : (
                  vehicles.map(({ vehicle, latestTracking }) => {
                    const hasCoords =
                      typeof latestTracking?.towerLatitude === 'number' &&
                      typeof latestTracking?.towerLongitude === 'number';
                    return (
                      <button
                        key={vehicle._id}
                        onClick={() => setSelectedId(vehicle._id)}
                        className={cn(
                          'w-full rounded-xl border p-3 text-left text-xs transition-colors',
                          selectedId === vehicle._id
                            ? 'border-blue-500 bg-blue-50/70'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">{vehicle.vehicleNumber}</span>
                          <Badge variant={hasCoords ? 'info' : 'neutral'}>
                            {latestTracking?.confidence || 'Unavailable'}
                          </Badge>
                        </div>
                        <p className="mt-1 truncate text-slate-500">{vehicle.assignedRoute}</p>
                        {!hasCoords && (
                          <p className="mt-1 text-[11px] font-medium text-amber-700">
                            Location unavailable (no tower coordinates)
                          </p>
                        )}
                      </button>
                    );
                  })
                )}
              </CardContent>
            </Card>

            {selected && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <MapPin className="h-4 w-4 text-blue-600" />
                    {selected.vehicle.vehicleNumber}
                  </CardTitle>
                  <CardDescription>
                    Driver: {selectedDriver?.name || 'Unassigned'} • {selected.vehicle.vehicleType}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  {!selected.latestTracking ||
                  typeof selected.latestTracking.towerLatitude !== 'number' ? (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-amber-900">
                      <p className="flex items-center gap-1.5 font-semibold">
                        <AlertCircle className="h-4 w-4" />
                        Approximate Area Unavailable
                      </p>
                      <p className="mt-1 text-amber-800">
                        {selected.latestTracking?.locationStatus ||
                          'No cellular tower observations have been received for this vehicle yet. Fake markers are never shown.'}
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-lg bg-slate-50 p-2.5">
                          <span className="text-slate-500">Last Observation</span>
                          <p className="mt-0.5 font-semibold text-slate-900">
                            {formatRelativeTime(selected.latestTracking.timestamp)}
                          </p>
                        </div>
                        <div className="rounded-lg bg-slate-50 p-2.5">
                          <span className="text-slate-500">Confidence</span>
                          <p className="mt-0.5 font-semibold text-slate-900">
                            {selected.latestTracking.confidence}
                          </p>
                        </div>
                        <div className="rounded-lg bg-slate-50 p-2.5">
                          <span className="text-slate-500">Last Detected Tower</span>
                          <p className="mt-0.5 font-mono font-semibold text-slate-900">
                            {selected.latestTracking.servingTowerInfo?.radioType || '—'} #
                            {selected.latestTracking.servingTowerInfo?.cellId || '—'}
                          </p>
                        </div>
                        <div className="rounded-lg bg-slate-50 p-2.5">
                          <span className="text-slate-500">Uncertainty Radius</span>
                          <p className="mt-0.5 font-semibold text-slate-900">
                            ~
                            {(
                              (selected.latestTracking.uncertaintyRadiusMeters || 0) / 1000
                            ).toFixed(2)}{' '}
                            km
                          </p>
                        </div>
                      </div>
                      <div className="rounded-lg bg-blue-50/70 p-2.5 text-blue-900">
                        <p className="font-semibold">
                          Area: {selected.vehicle.lastDetectedArea || 'Within tower coverage'}
                        </p>
                        <p className="mt-0.5 text-blue-700">
                          Next Checkpoint:{' '}
                          {selected.vehicle.estimatedNextCheckpoint ||
                            selected.vehicle.destinationCity}
                        </p>
                      </div>
                      {selected.vehicle.possibleDeviation && (
                        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-red-800">
                          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                          <span>{selected.vehicle.deviationReason}</span>
                        </div>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

export default function LiveMapPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading Live Map...</div>}>
      <LiveMapContent />
    </Suspense>
  );
}
