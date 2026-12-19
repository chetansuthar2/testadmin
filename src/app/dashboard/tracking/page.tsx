'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Activity, AlertTriangle, Radio, Search } from 'lucide-react';
import { AdminShell } from '@/components/layout/AdminShell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { Driver, VehicleTrackingOverview } from '@/types';
import { formatDateTime, formatRelativeTime } from '@/lib/utils';

export default function TrackingConsolePage() {
  const [fleet, setFleet] = useState<VehicleTrackingOverview[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTracking = useCallback(async () => {
    try {
      const res = await api.getTrackingVehicles();
      setFleet(res.vehicles);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load tracking feed');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTracking();
  }, [loadTracking]);

  const filtered = fleet.filter(({ vehicle }) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const driver = typeof vehicle.driverId === 'object' ? (vehicle.driverId as Driver) : null;
    return (
      vehicle.vehicleNumber.toLowerCase().includes(q) ||
      vehicle.assignedRoute.toLowerCase().includes(q) ||
      (driver?.name || '').toLowerCase().includes(q)
    );
  });

  return (
    <AdminShell onLiveEvent={() => loadTracking()}>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Cellular Tracking Console</h2>
            <p className="text-sm text-slate-500">
              Evidence-based confidence scores, serving cell IDs, and route matching diagnostics.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Filter vehicle, driver, route..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="h-48 animate-pulse rounded-xl bg-slate-100" />
        ) : filtered.length === 0 ? (
          <Card>
            <CardContent className="p-10 text-center text-sm text-slate-500">
              <Activity className="mx-auto mb-2 h-8 w-8 text-slate-400" />
              No tracking sessions match your search.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filtered.map(({ vehicle, latestTracking }) => {
              const driver =
                typeof vehicle.driverId === 'object' ? (vehicle.driverId as Driver) : null;
              const confidence = latestTracking?.confidence || 'Unknown';
              const badgeVariant =
                confidence === 'High Confidence'
                  ? 'success'
                  : confidence === 'Medium Confidence'
                    ? 'info'
                    : confidence === 'Low Confidence'
                      ? 'warning'
                      : 'neutral';

              return (
                <Card key={vehicle._id}>
                  <CardHeader className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <CardTitle>{vehicle.vehicleNumber}</CardTitle>
                        <Badge variant={badgeVariant}>{confidence}</Badge>
                        {latestTracking?.observationFreshness && (
                          <Badge
                            variant={
                              latestTracking.observationFreshness === 'current'
                                ? 'info'
                                : 'neutral'
                            }
                          >
                            {latestTracking.observationFreshness.replace('_', ' ')}
                          </Badge>
                        )}
                        {driver?.backgroundRestricted && (
                          <Badge variant="warning">
                            <AlertTriangle className="h-3 w-3" /> Android Background Restricted
                          </Badge>
                        )}
                      </div>
                      <CardDescription className="mt-1">
                        Driver: {driver?.name || 'Unassigned'} • Consent: {driver?.consentStatus || '—'} • Route:{' '}
                        {vehicle.assignedRoute}
                      </CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <Link href={`/dashboard/map?vehicleId=${vehicle._id}`}>
                        <Button size="sm" variant="secondary">
                          View on Map
                        </Button>
                      </Link>
                      <Link href={`/dashboard/history?vehicleId=${vehicle._id}`}>
                        <Button size="sm" variant="outline">
                          History
                        </Button>
                      </Link>
                    </div>
                  </CardHeader>
                  <CardContent className="grid gap-4 text-xs sm:grid-cols-4">
                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="text-slate-500">Location Status</p>
                      <p className="mt-1 font-semibold text-slate-900">
                        {latestTracking?.locationStatus || 'Unavailable'}
                      </p>
                      <p className="mt-0.5 text-slate-500">
                        {vehicle.lastDetectedArea || 'No tower area resolved'}
                      </p>
                    </div>

                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="text-slate-500">Serving Cell Tower</p>
                      {latestTracking?.servingTowerInfo?.cellId ? (
                        <>
                          <p className="mt-1 flex items-center gap-1 font-semibold text-slate-900">
                            <Radio className="h-3.5 w-3.5 text-blue-600" />
                            {latestTracking.servingTowerInfo.radioType} • CID{' '}
                            {latestTracking.servingTowerInfo.cellId}
                          </p>
                          <p className="mt-0.5 text-slate-500">
                            MCC {latestTracking.servingTowerInfo.mcc} / MNC{' '}
                            {latestTracking.servingTowerInfo.mnc} •{' '}
                            {latestTracking.servingTowerInfo.signalStrengthDbm ?? 'N/A'} dBm
                          </p>
                        </>
                      ) : (
                        <p className="mt-1 font-medium text-slate-500">No cell tower reading yet</p>
                      )}
                    </div>

                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="text-slate-500">Tower Uncertainty & Coords</p>
                      {typeof latestTracking?.towerLatitude === 'number' ? (
                        <>
                          <p className="mt-1 font-mono font-semibold text-slate-900">
                            {latestTracking.towerLatitude.toFixed(4)},{' '}
                            {latestTracking.towerLongitude?.toFixed(4)}
                          </p>
                          <p className="mt-0.5 text-slate-500">
                            Uncertainty radius: ~
                            {((latestTracking.uncertaintyRadiusMeters || 0) / 1000).toFixed(2)} km
                          </p>
                        </>
                      ) : (
                        <p className="mt-1 font-medium text-slate-500">
                          Coordinates unavailable (no fake fallback)
                        </p>
                      )}
                    </div>

                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="text-slate-500">Observation Timing</p>
                      <p className="mt-1 font-semibold text-slate-900">
                        {formatRelativeTime(latestTracking?.timestamp)}
                      </p>
                      <p className="mt-0.5 text-slate-500">
                        {formatDateTime(latestTracking?.timestamp)}
                      </p>
                    </div>

                    {latestTracking?.evidenceNotes && latestTracking.evidenceNotes.length > 0 && (
                      <div className="rounded-lg border border-blue-100 bg-blue-50/50 p-3 sm:col-span-4">
                        <p className="mb-1 font-semibold text-blue-900">
                          Estimation Evidence ({latestTracking.confidenceScore}/100)
                        </p>
                        <ul className="list-disc space-y-0.5 pl-4 text-blue-800">
                          {latestTracking.evidenceNotes.map((note, idx) => (
                            <li key={idx}>{note}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
