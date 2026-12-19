'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  CheckCircle2,
  Clock,
  MapPin,
  Radio,
  ShieldAlert,
  Truck,
  Users,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { AdminShell } from '@/components/layout/AdminShell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { DashboardStats, OpenCellIdQuota, VehicleTrackingOverview } from '@/types';
import { formatRelativeTime } from '@/lib/utils';

export default function DashboardOverviewPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [quota, setQuota] = useState<OpenCellIdQuota | null>(null);
  const [fleet, setFleet] = useState<VehicleTrackingOverview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [statsRes, vehiclesRes] = await Promise.all([
        api.getDashboardStats(),
        api.getTrackingVehicles(),
      ]);
      setStats(statsRes.stats);
      setQuota(statsRes.openCellIdQuota);
      setFleet(vehiclesRes.vehicles);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard overview');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const statCards = stats
    ? [
        { label: 'Total Drivers', value: stats.totalDrivers, icon: Users, color: 'text-blue-600 bg-blue-50' },
        { label: 'Total Vehicles', value: stats.totalVehicles, icon: Truck, color: 'text-indigo-600 bg-indigo-50' },
        { label: 'Active Tracking Sessions', value: stats.activeTrackingSessions, icon: Activity, color: 'text-emerald-600 bg-emerald-50' },
        { label: 'Pending Permission Requests', value: stats.pendingPermissionRequests, icon: Clock, color: 'text-amber-600 bg-amber-50' },
        { label: 'Approved Drivers', value: stats.approvedDrivers, icon: CheckCircle2, color: 'text-teal-600 bg-teal-50' },
        { label: 'Rejected Requests', value: stats.rejectedRequests, icon: XCircle, color: 'text-red-600 bg-red-50' },
        { label: 'Offline Drivers', value: stats.offlineDrivers, icon: WifiOff, color: 'text-slate-600 bg-slate-100' },
      ]
    : [];

  return (
    <AdminShell onLiveEvent={() => loadData()}>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Transport Fleet Overview</h2>
            <p className="text-sm text-slate-500">
              Real-time cellular tower area estimates across consented drivers.
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/dashboard/drivers">
              <Button size="sm">Register Driver</Button>
            </Link>
            <Link href="/dashboard/map">
              <Button size="sm" variant="outline">
                <MapPin className="h-4 w-4" /> Open Live Map
              </Button>
            </Link>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-xl bg-slate-200/70" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {statCards.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.label}>
                  <CardContent className="flex items-center justify-between p-5">
                    <div>
                      <p className="text-xs font-medium text-slate-500">{item.label}</p>
                      <p className="mt-1.5 text-2xl font-bold text-slate-900">{item.value}</p>
                    </div>
                    <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.color}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Recent Vehicle Cellular Status</CardTitle>
              <CardDescription>
                Approximate areas resolved from serving and neighbor cellular towers.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {fleet.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
                  <Truck className="mx-auto mb-2 h-8 w-8 text-slate-400" />
                  <p className="text-sm font-medium text-slate-700">No vehicles registered yet</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Register a driver and send a cellular tracking invitation to begin.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {fleet.slice(0, 6).map(({ vehicle, latestTracking }) => (
                    <div
                      key={vehicle._id}
                      className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">
                            {vehicle.vehicleNumber}
                          </span>
                          <Badge variant="neutral">{vehicle.vehicleType}</Badge>
                          {vehicle.possibleDeviation && (
                            <Badge variant="danger">
                              <ShieldAlert className="h-3 w-3" /> Possible Deviation
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-slate-500">
                          {vehicle.assignedRoute} •{' '}
                          {vehicle.lastDetectedArea || 'Awaiting cellular observation'}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge
                          variant={
                            latestTracking?.confidence === 'High Confidence'
                              ? 'success'
                              : latestTracking?.confidence === 'Medium Confidence'
                                ? 'info'
                                : latestTracking?.confidence === 'Low Confidence'
                                  ? 'warning'
                                  : 'neutral'
                          }
                        >
                          {latestTracking?.confidence || 'Unavailable'}
                        </Badge>
                        <span className="text-xs text-slate-400">
                          {formatRelativeTime(latestTracking?.timestamp)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Radio className="h-4 w-4 text-blue-600" />
                OpenCelliD Engine Status
              </CardTitle>
              <CardDescription>Server-side cellular tower lookup health</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="rounded-xl bg-slate-50 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">API Key Status</span>
                  <Badge variant={quota?.configured ? 'success' : 'warning'}>
                    {quota?.configured ? 'Configured' : 'Key Missing'}
                  </Badge>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-xs text-slate-500">Daily Requests</span>
                  <span className="font-semibold text-slate-900">
                    {quota ? `${quota.used} / ${quota.limit}` : '—'}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3.5 text-xs text-blue-900">
                <p className="font-semibold">Privacy & Accuracy Notice</p>
                <p className="mt-1 leading-relaxed text-blue-800">
                  Tower coordinates reflect estimated cell antenna locations from OpenCelliD, not
                  exact GPS coordinates. GPS is strictly disabled across web and Android apps.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminShell>
  );
}
