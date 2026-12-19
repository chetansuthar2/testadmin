'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Copy,
  Plus,
  Search,
  Send,
  ShieldOff,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { AdminShell } from '@/components/layout/AdminShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { api } from '@/lib/api';
import { Driver, Vehicle } from '@/types';
import { formatRelativeTime } from '@/lib/utils';

export default function DriversPage() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [search, setSearch] = useState('');
  const [consentFilter, setConsentFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState<{ text: string; link?: string } | null>(null);
  const [showRegister, setShowRegister] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: '',
    mobileNumber: '',
    vehicleNumber: '',
    vehicleType: 'Heavy Truck',
    transportCompany: '',
    assignedRoute: 'Ahmedabad -> Nadiad -> Anand -> Vadodara',
    sourceCity: 'Ahmedabad',
    destinationCity: 'Vadodara',
  });

  const loadDrivers = useCallback(async () => {
    try {
      const res = await api.getDrivers({ search, consentStatus: consentFilter });
      setDrivers(res.drivers);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load drivers');
    } finally {
      setLoading(false);
    }
  }, [search, consentFilter]);

  useEffect(() => {
    loadDrivers();
  }, [loadDrivers]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await api.createDriver(form);
      setShowRegister(false);
      setForm({
        name: '',
        mobileNumber: '',
        vehicleNumber: '',
        vehicleType: 'Heavy Truck',
        transportCompany: '',
        assignedRoute: 'Ahmedabad -> Nadiad -> Anand -> Vadodara',
        sourceCity: 'Ahmedabad',
        destinationCity: 'Vadodara',
      });
      setBanner({ text: 'Driver registered successfully. Send a consent invitation to request tracking permission.' });
      await loadDrivers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Driver registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendInvite = async (mobileNumber: string) => {
    setError('');
    try {
      const res = await api.sendConsentInvite(mobileNumber);
      setBanner({
        text: `Consent invitation sent via ${res.smsProvider} SMS gateway.`,
        link: res.consentUrl,
      });
      await loadDrivers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send invitation');
    }
  };

  const handleRevoke = async (driverId: string) => {
    try {
      await api.revokeConsentAsAdmin(driverId, 'Revoked by administrator');
      setBanner({ text: 'Driver consent revoked and tracking stopped.' });
      await loadDrivers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to revoke consent');
    }
  };

  const handleDelete = async (driverId: string) => {
    if (!confirm('Remove this driver and their consent records?')) return;
    try {
      await api.deleteDriver(driverId);
      await loadDrivers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const consentBadge = (status: Driver['consentStatus']) => {
    const map: Record<Driver['consentStatus'], 'success' | 'warning' | 'danger' | 'neutral'> = {
      accepted: 'success',
      pending: 'warning',
      rejected: 'danger',
      revoked: 'danger',
      not_invited: 'neutral',
    };
    return <Badge variant={map[status]}>{status.replace('_', ' ')}</Badge>;
  };

  return (
    <AdminShell onLiveEvent={() => loadDrivers()}>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Driver Registration & Consent</h2>
            <p className="text-sm text-slate-500">
              Register transport drivers, prevent duplicates, and send explicit SMS consent links.
            </p>
          </div>
          <Button onClick={() => setShowRegister((v) => !v)}>
            <UserPlus className="h-4 w-4" />
            {showRegister ? 'Close Form' : 'Register Driver'}
          </Button>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {banner && (
          <div className="flex flex-col justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900 sm:flex-row sm:items-center">
            <div>
              <p className="font-medium">{banner.text}</p>
              {banner.link && (
                <p className="mt-1 break-all text-xs text-blue-700">
                  Consent Link: <span className="font-mono">{banner.link}</span>
                </p>
              )}
            </div>
            {banner.link && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigator.clipboard.writeText(banner.link!)}
              >
                <Copy className="h-3.5 w-3.5" /> Copy Link
              </Button>
            )}
          </div>
        )}

        {showRegister && (
          <Card className="border-blue-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-4 w-4 text-blue-600" /> Register New Transport Driver
              </CardTitle>
              <CardDescription>
                Mobile numbers are validated and checked against existing drivers to avoid duplicates.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleRegister} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Full Name</label>
                  <Input
                    required
                    placeholder="Ramesh Patel"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Mobile Number (E.164)
                  </label>
                  <Input
                    required
                    placeholder="+919876543210"
                    value={form.mobileNumber}
                    onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Vehicle Number
                  </label>
                  <Input
                    required
                    placeholder="GJ01AB1234"
                    value={form.vehicleNumber}
                    onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Vehicle Type
                  </label>
                  <Input
                    required
                    placeholder="Heavy Truck"
                    value={form.vehicleType}
                    onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Transport Company
                  </label>
                  <Input
                    required
                    placeholder="Gujarat Freight Logistics"
                    value={form.transportCompany}
                    onChange={(e) => setForm({ ...form, transportCompany: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Source City</label>
                  <Input
                    required
                    placeholder="Ahmedabad"
                    value={form.sourceCity}
                    onChange={(e) => setForm({ ...form, sourceCity: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Destination City
                  </label>
                  <Input
                    required
                    placeholder="Vadodara"
                    value={form.destinationCity}
                    onChange={(e) => setForm({ ...form, destinationCity: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Assigned Route (use -&gt;)
                  </label>
                  <Input
                    required
                    placeholder="Ahmedabad -> Nadiad -> Anand -> Vadodara"
                    value={form.assignedRoute}
                    onChange={(e) => setForm({ ...form, assignedRoute: e.target.value })}
                  />
                </div>
                <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-4">
                  <Button type="button" variant="outline" onClick={() => setShowRegister(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={submitting}>
                    {submitting ? 'Saving...' : 'Register Driver'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search name, phone, route..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <select
              value={consentFilter}
              onChange={(e) => setConsentFilter(e.target.value)}
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700"
            >
              <option value="all">All Consent Statuses</option>
              <option value="not_invited">Not Invited</option>
              <option value="pending">Pending</option>
              <option value="accepted">Accepted</option>
              <option value="rejected">Rejected</option>
              <option value="revoked">Revoked</option>
            </select>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="h-40 animate-pulse rounded-xl bg-slate-100" />
            ) : drivers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-10 text-center text-sm text-slate-500">
                No drivers match your filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs uppercase text-slate-500">
                      <th className="py-3 pr-4">Driver</th>
                      <th className="py-3 pr-4">Vehicle & Route</th>
                      <th className="py-3 pr-4">Consent</th>
                      <th className="py-3 pr-4">Tracking</th>
                      <th className="py-3 pr-4">Last Seen</th>
                      <th className="py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {drivers.map((driver) => {
                      const vehicle =
                        typeof driver.vehicleId === 'object' ? (driver.vehicleId as Vehicle) : null;
                      return (
                        <tr key={driver._id} className="hover:bg-slate-50/70">
                          <td className="py-3.5 pr-4">
                            <p className="font-semibold text-slate-900">{driver.name}</p>
                            <p className="text-xs text-slate-500">{driver.mobileNumber}</p>
                            <p className="text-xs text-slate-400">{driver.transportCompany}</p>
                          </td>
                          <td className="py-3.5 pr-4">
                            <p className="font-medium text-slate-800">
                              {vehicle?.vehicleNumber || 'Unassigned'} ({vehicle?.vehicleType || '—'})
                            </p>
                            <p className="text-xs text-slate-500">{driver.assignedRoute}</p>
                          </td>
                          <td className="py-3.5 pr-4">{consentBadge(driver.consentStatus)}</td>
                          <td className="py-3.5 pr-4">
                            <Badge
                              variant={
                                driver.trackingStatus === 'active'
                                  ? 'success'
                                  : driver.trackingStatus === 'offline' ||
                                      driver.trackingStatus === 'unavailable'
                                    ? 'warning'
                                    : 'neutral'
                              }
                            >
                              {driver.trackingStatus}
                            </Badge>
                          </td>
                          <td className="py-3.5 pr-4 text-xs text-slate-500">
                            {formatRelativeTime(driver.lastObservationAt)}
                          </td>
                          <td className="py-3.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => handleSendInvite(driver.mobileNumber)}
                                title="Send SMS Consent Link"
                              >
                                <Send className="h-3.5 w-3.5" /> Invite
                              </Button>
                              {driver.consentStatus === 'accepted' && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleRevoke(driver._id)}
                                  title="Revoke Consent"
                                >
                                  <ShieldOff className="h-3.5 w-3.5 text-amber-600" />
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleDelete(driver._id)}
                                title="Delete Driver"
                              >
                                <Trash2 className="h-3.5 w-3.5 text-red-500" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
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
