'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { MapPin, Search, ShieldAlert, Trash2, Truck } from 'lucide-react';
import { AdminShell } from '@/components/layout/AdminShell';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { Driver, Vehicle } from '@/types';
import { formatRelativeTime } from '@/lib/utils';

export default function VehiclesPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadVehicles = useCallback(async () => {
    try {
      const res = await api.getVehicles({ search, status: statusFilter });
      setVehicles(res.vehicles);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load vehicles');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    loadVehicles();
  }, [loadVehicles]);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this vehicle?')) return;
    try {
      await api.deleteVehicle(id);
      await loadVehicles();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete vehicle');
    }
  };

  return (
    <AdminShell onLiveEvent={() => loadVehicles()}>
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Fleet Vehicles & Routes</h2>
          <p className="text-sm text-slate-500">
            Assigned routes, checkpoint progress, and route deviation indicators.
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search vehicle number, route..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700"
            >
              <option value="all">All Vehicle Statuses</option>
              <option value="idle">Idle</option>
              <option value="in_transit">In Transit</option>
              <option value="paused">Paused</option>
              <option value="offline">Offline</option>
              <option value="completed">Completed</option>
            </select>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="h-40 animate-pulse rounded-xl bg-slate-100" />
            ) : vehicles.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-10 text-center">
                <Truck className="mx-auto mb-2 h-8 w-8 text-slate-400" />
                <p className="text-sm text-slate-500">No vehicles found.</p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {vehicles.map((vehicle) => {
                  const driver =
                    typeof vehicle.driverId === 'object' ? (vehicle.driverId as Driver) : null;
                  return (
                    <div
                      key={vehicle._id}
                      className="rounded-xl border border-slate-200 p-4 transition-colors hover:border-blue-200"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-base font-bold text-slate-900">
                              {vehicle.vehicleNumber}
                            </h3>
                            <Badge variant="neutral">{vehicle.vehicleType}</Badge>
                            <Badge
                              variant={
                                vehicle.status === 'in_transit'
                                  ? 'success'
                                  : vehicle.status === 'offline'
                                    ? 'warning'
                                    : 'neutral'
                              }
                            >
                              {vehicle.status.replace('_', ' ')}
                            </Badge>
                          </div>
                          <p className="mt-1 text-xs text-slate-500">
                            {vehicle.transportCompany} • Driver: {driver?.name || 'Unassigned'}
                          </p>
                        </div>
                        <div className="flex gap-1">
                          <Link href={`/dashboard/map?vehicleId=${vehicle._id}`}>
                            <Button size="sm" variant="secondary">
                              <MapPin className="h-3.5 w-3.5" /> Map
                            </Button>
                          </Link>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDelete(vehicle._id)}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-red-500" />
                          </Button>
                        </div>
                      </div>

                      <div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs">
                        <div className="flex items-center justify-between font-medium text-slate-700">
                          <span>{vehicle.assignedRoute}</span>
                          <span>{vehicle.routeProgressPercent}%</span>
                        </div>
                        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                          <div
                            className="h-full rounded-full bg-blue-600 transition-all"
                            style={{ width: `${vehicle.routeProgressPercent}%` }}
                          />
                        </div>
                        <div className="mt-2 flex flex-wrap justify-between gap-2 text-slate-500">
                          <span>Area: {vehicle.lastDetectedArea || 'Not detected yet'}</span>
                          <span>Next: {vehicle.estimatedNextCheckpoint || vehicle.destinationCity}</span>
                        </div>
                        {vehicle.possibleDeviation && (
                          <p className="mt-2 flex items-center gap-1 font-medium text-red-600">
                            <ShieldAlert className="h-3.5 w-3.5" />
                            {vehicle.deviationReason || 'Possible route deviation detected'}
                          </p>
                        )}
                      </div>

                      {vehicle.checkpoints.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {vehicle.checkpoints.map((cp) => (
                            <Badge key={cp.order} variant={cp.reached ? 'success' : 'neutral'}>
                              {cp.city}
                            </Badge>
                          ))}
                        </div>
                      )}
                      <p className="mt-2 text-right text-[11px] text-slate-400">
                        Updated {formatRelativeTime(vehicle.lastUpdatedAt)}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminShell>
  );
}
