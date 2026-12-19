'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import {
  CheckCircle2,
  Clock,
  Info,
  Radio,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDateTime } from '@/lib/utils';

type ConsentViewData = Awaited<ReturnType<typeof api.getConsentByToken>>;

export default function DriverConsentPage() {
  const params = useParams<{ token: string }>();
  const token = params?.token;

  const [data, setData] = useState<ConsentViewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadConsent = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const res = await api.getConsentByToken(token);
      setData(res);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load consent request.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConsent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleDecision = async (action: 'accept' | 'reject' | 'revoke') => {
    if (!token) return;
    setSubmitting(true);
    setError('');
    setFeedback('');
    try {
      if (action === 'accept') {
        const res = await api.acceptConsent(token);
        setFeedback(res.message);
      } else if (action === 'reject') {
        const res = await api.rejectConsent(token);
        setFeedback(res.message);
      } else {
        const res = await api.revokeConsentByToken(token, 'Revoked by driver on consent page');
        setFeedback(res.message);
      }
      await loadConsent();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="text-center">
          <div className="mx-auto mb-3 h-9 w-9 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          <p className="text-sm text-slate-600">Loading tracking consent agreement...</p>
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <Card className="w-full max-w-lg border-red-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-700">
              <ShieldAlert className="h-5 w-5" />
              Consent Link Unavailable
            </CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (!data) return null;

  const { consent, driver } = data;
  const statusBadgeVariant =
    consent.status === 'accepted'
      ? 'success'
      : consent.status === 'rejected' || consent.status === 'revoked'
        ? 'danger'
        : 'warning';

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50/70 via-slate-50 to-white px-4 py-8">
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <Radio className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">CellTrack Driver Consent</h1>
              <p className="text-xs text-slate-500">Policy Version: {consent.policyVersion}</p>
            </div>
          </div>
          <Badge variant={statusBadgeVariant} className="capitalize">
            Status: {consent.status}
          </Badge>
        </div>

        {feedback && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
            {feedback}
          </div>
        )}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Transport Assignment Details</CardTitle>
            <CardDescription>
              Requested by {driver.transportCompany} for your assigned vehicle route.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Driver Name</p>
              <p className="font-semibold text-slate-900">{driver.name}</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Mobile Number</p>
              <p className="font-semibold text-slate-900">{driver.mobileNumber}</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Assigned Vehicle</p>
              <p className="font-semibold text-slate-900">
                {driver.vehicleId?.vehicleNumber || 'Pending assignment'} (
                {driver.vehicleId?.vehicleType || 'Transport'})
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Assigned Route</p>
              <p className="font-semibold text-slate-900">{driver.assignedRoute}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-blue-600" />
              How Cellular Tower Tracking Works
            </CardTitle>
            <CardDescription>{consent.purpose}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                <p className="mb-2 font-semibold text-emerald-900">Information Collected</p>
                <ul className="space-y-1.5 text-xs text-emerald-800">
                  {consent.dataCollected.map((item) => (
                    <li key={item} className="flex items-start gap-1.5">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="mb-2 font-semibold text-slate-900">Never Collected</p>
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {consent.dataNotCollected.map((item) => (
                    <li key={item} className="flex items-start gap-1.5">
                      <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 rounded-xl border border-blue-100 bg-blue-50/50 p-4 text-xs text-slate-700">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-blue-600" />
                <span>
                  <strong>Tracking Duration:</strong> {consent.trackingDurationHours} hours
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Info className="h-4 w-4 text-blue-600" />
                <span>
                  <strong>Data Retention:</strong> Automatically purged after {consent.retentionDays}{' '}
                  days
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-blue-600" />
                <span>
                  <strong>Invitation Expires:</strong> {formatDateTime(consent.expiresAt)}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-500">
              Opening this page does not start tracking. Tracking only operates when you accept
              this notice and enable sharing inside the CellTrack Driver Android App. You can pause
              or revoke consent at any time.
            </p>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              {consent.status === 'pending' && (
                <>
                  <Button
                    className="flex-1"
                    disabled={submitting}
                    onClick={() => handleDecision('accept')}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Accept Tracking
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1 border-red-200 text-red-700 hover:bg-red-50"
                    disabled={submitting}
                    onClick={() => handleDecision('reject')}
                  >
                    <XCircle className="h-4 w-4" />
                    Reject Tracking
                  </Button>
                </>
              )}

              {consent.status === 'accepted' && (
                <Button
                  variant="destructive"
                  className="w-full"
                  disabled={submitting}
                  onClick={() => handleDecision('revoke')}
                >
                  <XCircle className="h-4 w-4" />
                  Revoke Consent & Stop Tracking
                </Button>
              )}

              {(consent.status === 'rejected' ||
                consent.status === 'revoked' ||
                consent.status === 'expired') && (
                <div className="w-full rounded-lg bg-slate-100 p-3 text-center text-xs font-medium text-slate-600">
                  Decision recorded ({consent.status}). Ask your fleet administrator if you need a
                  new invitation link.
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
