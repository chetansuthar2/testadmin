'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Clock, Database, History } from 'lucide-react';
import { AdminShell } from '@/components/layout/AdminShell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/api';
import { TrackingSnapshot, Vehicle } from '@/types';
import { formatDateTime } from '@/lib/utils';

function TripHistoryContent() {
  const searchParams = useSearchParams();
  const queryVehicleId = searchParams.get('vehicleId');

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(queryVehicleId || '');
  const [history, setHistory] = useState<TrackingSnapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getVehicles()
      .then((res) => {
        setVehicles(res.vehicles);
        if (!selectedVehicleId && res.vehicles.length > 0) {
          setSelectedVehicleId(res.vehicles[0]._id);
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [selectedVehicleId]);

  useEffect(() => {
    if (!selectedVehicleId) return;
    setLoading(true);
    api
      .getVehicleHistory(selectedVehicleId, 60)
      .then((res) => {
        setHistory(res.history);
        setError('');
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [selectedVehicleId]);

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Trip & Observation History</h2>
            <p className="text-sm text-slate-500">
              Chronological cellular tower records distinguishing current, last known, and historical entries.
            </p>
          </div>
          <select
            value={selectedVehicleId}
            onChange={(e) => setSelectedVehicleId(e.target.value)}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800"
          >
            {vehicles.length === 0 && <option value="">No vehicles available</option>}
            {vehicles.map((v) => (
              <option key={v._id} value={v._id}>
                {v.vehicleNumber} — {v.assignedRoute}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="h-4 w-4 text-blue-600" />
              Resolved Cellular Trail ({history.length})
            </CardTitle>
            <CardDescription>
              Offline-buffered observations synced from the Android SQLite queue are preserved in chronological order.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="h-40 animate-pulse rounded-xl bg-slate-100" />
            ) : history.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-10 text-center text-sm text-slate-500">
                No cellular tracking history recorded for this vehicle yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs uppercase text-slate-500">
                      <th className="py-3 pr-4">Timestamp</th>
                      <th className="py-3 pr-4">Classification</th>
                      <th className="py-3 pr-4">Tower & Radio</th>
                      <th className="py-3 pr-4">Detected Area</th>
                      <th className="py-3 pr-4">Confidence</th>
                      <th className="py-3">Progress</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {history.map((item) => (
                      <tr key={item._id} className="hover:bg-slate-50/70">
                        <td className="py-3 pr-4 whitespace-nowrap text-slate-700">
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 text-slate-400" />
                            {formatDateTime(item.timestamp)}
                          </span>
                        </td>
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-1.5">
                            <Badge
                              variant={
                                item.recordClassification === 'current'
                                  ? 'success'
                                  : item.recordClassification === 'last_known'
                                    ? 'warning'
                                    : 'neutral'
                              }
                            >
                              {(item.recordClassification || 'historical').replace('_', ' ')}
                            </Badge>
                            {item.observationKind === 'historical' && (
                              <Badge variant="info">
                                <Database className="h-3 w-3" /> Offline Sync
                              </Badge>
                            )}
                          </div>
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-slate-700">
                          {item.servingTowerInfo?.cellId
                            ? `${item.servingTowerInfo.radioType} CID ${item.servingTowerInfo.cellId} (${item.servingTowerInfo.signalStrengthDbm ?? 'N/A'} dBm)`
                            : 'Unavailable'}
                        </td>
                        <td className="py-3 pr-4 text-slate-700">
                          {item.lastDetectedArea || item.locationStatus}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge
                            variant={
                              item.confidence === 'High Confidence'
                                ? 'success'
                                : item.confidence === 'Medium Confidence'
                                  ? 'info'
                                  : item.confidence === 'Low Confidence'
                                    ? 'warning'
                                    : 'neutral'
                            }
                          >
                            {item.confidence} ({item.confidenceScore}%)
                          </Badge>
                        </td>
                        <td className="py-3 text-slate-700">
                          {item.routeProgressPercent ?? 0}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminShell>
  );
}

export default function TripHistoryPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading Trip History...</div>}>
      <TripHistoryContent />
    </Suspense>
  );
}
