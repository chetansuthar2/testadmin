'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Copy, Send, ShieldCheck, ShieldOff } from 'lucide-react';
import { AdminShell } from '@/components/layout/AdminShell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { ConsentRecord } from '@/types';
import { formatDateTime } from '@/lib/utils';

export default function PermissionsPage() {
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [mobileNumber, setMobileNumber] = useState('');
  const [durationHours, setDurationHours] = useState(72);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [invitePreview, setInvitePreview] = useState<{ msg: string; url?: string } | null>(null);

  const loadConsents = useCallback(async () => {
    try {
      const res = await api.getConsentRequests();
      setConsents(res.consents);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load consent records');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConsents();
  }, [loadConsents]);

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError('');
    setInvitePreview(null);
    try {
      const res = await api.sendConsentInvite(mobileNumber, durationHours);
      setInvitePreview({ msg: res.message, url: res.consentUrl });
      setMobileNumber('');
      await loadConsents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send consent invitation');
    } finally {
      setSending(false);
    }
  };

  const handleRevoke = async (driverId: string) => {
    try {
      await api.revokeConsentAsAdmin(driverId, 'Revoked via Permission Requests console');
      await loadConsents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to revoke consent');
    }
  };

  return (
    <AdminShell onLiveEvent={() => loadConsents()}>
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Driver Consent & Permission Requests</h2>
          <p className="text-sm text-slate-500">
            Send SMS consent invitations and monitor driver accept, reject, and revocation records.
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {invitePreview && (
          <div className="flex flex-col justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900 sm:flex-row sm:items-center">
            <div>
              <p className="font-medium">{invitePreview.msg}</p>
              {invitePreview.url && (
                <p className="mt-1 break-all font-mono text-xs text-blue-700">
                  {invitePreview.url}
                </p>
              )}
            </div>
            {invitePreview.url && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigator.clipboard.writeText(invitePreview.url!)}
              >
                <Copy className="h-3.5 w-3.5" /> Copy Consent URL
              </Button>
            )}
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Send className="h-4 w-4 text-blue-600" /> Send SMS Tracking Consent Invitation
            </CardTitle>
            <CardDescription>
              SMS delivery never activates tracking. Tracking starts only after the driver explicitly accepts.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSendInvite} className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Registered Driver Mobile Number
                </label>
                <Input
                  required
                  placeholder="+919876543210"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                />
              </div>
              <div className="w-full sm:w-44">
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Tracking Duration (hrs)
                </label>
                <Input
                  type="number"
                  min={1}
                  max={720}
                  value={durationHours}
                  onChange={(e) => setDurationHours(Number(e.target.value) || 72)}
                />
              </div>
              <Button type="submit" disabled={sending}>
                <Send className="h-4 w-4" />
                {sending ? 'Sending...' : 'Send Consent SMS'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-blue-600" /> Consent Audit Trail
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="h-40 animate-pulse rounded-xl bg-slate-100" />
            ) : consents.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-10 text-center text-sm text-slate-500">
                No consent invitations sent yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs uppercase text-slate-500">
                      <th className="py-3 pr-4">Driver</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 pr-4">Policy Version</th>
                      <th className="py-3 pr-4">Timestamps</th>
                      <th className="py-3 pr-4">SMS Status</th>
                      <th className="py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {consents.map((item) => {
                      const variant =
                        item.consentStatus === 'accepted'
                          ? 'success'
                          : item.consentStatus === 'pending'
                            ? 'warning'
                            : item.consentStatus === 'rejected' || item.consentStatus === 'revoked'
                              ? 'danger'
                              : 'neutral';
                      return (
                        <tr key={item._id} className="hover:bg-slate-50/70">
                          <td className="py-3 pr-4">
                            <p className="font-semibold text-slate-900">
                              {item.driverId?.name || 'Driver'}
                            </p>
                            <p className="text-xs text-slate-500">{item.driverId?.mobileNumber}</p>
                          </td>
                          <td className="py-3 pr-4">
                            <Badge variant={variant}>{item.consentStatus}</Badge>
                          </td>
                          <td className="py-3 pr-4 font-mono text-xs text-slate-600">
                            {item.policyVersion}
                          </td>
                          <td className="py-3 pr-4 text-xs text-slate-500">
                            Sent: {formatDateTime(item.createdAt)}
                            {item.acceptedAt && <div>Accepted: {formatDateTime(item.acceptedAt)}</div>}
                            {item.rejectedAt && <div>Rejected: {formatDateTime(item.rejectedAt)}</div>}
                            {item.revokedAt && <div>Revoked: {formatDateTime(item.revokedAt)}</div>}
                          </td>
                          <td className="py-3 pr-4 text-xs text-slate-600">
                            {item.smsDeliveryStatus || 'queued'}
                          </td>
                          <td className="py-3 text-right">
                            {item.consentStatus === 'accepted' && item.driverId?._id && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleRevoke(item.driverId._id)}
                              >
                                <ShieldOff className="h-3.5 w-3.5 text-red-600" /> Revoke
                              </Button>
                            )}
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
