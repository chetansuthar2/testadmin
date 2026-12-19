'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Lock, Radio, ShieldCheck } from 'lucide-react';
import { AdminShell } from '@/components/layout/AdminShell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/api';
import { AdminUser, OpenCellIdQuota } from '@/types';

export default function SettingsPage() {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [quota, setQuota] = useState<OpenCellIdQuota | null>(null);

  useEffect(() => {
    Promise.all([api.me(), api.getDashboardStats()])
      .then(([meRes, statsRes]) => {
        setAdmin(meRes.admin);
        setQuota(statsRes.openCellIdQuota);
      })
      .catch(() => {
        // AdminShell handles auth redirect if token is invalid
      });
  }, []);

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Platform Settings & Compliance</h2>
          <p className="text-sm text-slate-500">
            Security controls, OpenCelliD licensing compliance, and data retention policies.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-blue-600" /> Administrator Profile
              </CardTitle>
              <CardDescription>Role-based access control session details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between rounded-lg bg-slate-50 p-3">
                <span className="text-slate-500">Name</span>
                <span className="font-semibold text-slate-900">{admin?.name || '—'}</span>
              </div>
              <div className="flex justify-between rounded-lg bg-slate-50 p-3">
                <span className="text-slate-500">Email</span>
                <span className="font-semibold text-slate-900">{admin?.email || '—'}</span>
              </div>
              <div className="flex justify-between rounded-lg bg-slate-50 p-3">
                <span className="text-slate-500">Role</span>
                <Badge>{admin?.role || '—'}</Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Radio className="h-4 w-4 text-blue-600" /> OpenCelliD API & Attribution
              </CardTitle>
              <CardDescription>
                Credentials are stored strictly server-side in backend environment variables.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between rounded-lg bg-slate-50 p-3">
                <span className="text-slate-500">Server Key Configured</span>
                <Badge variant={quota?.configured ? 'success' : 'warning'}>
                  {quota?.configured ? 'Yes' : 'No (Set OPENCELLID_API_KEY)'}
                </Badge>
              </div>
              <div className="flex justify-between rounded-lg bg-slate-50 p-3">
                <span className="text-slate-500">Daily Credit Usage</span>
                <span className="font-semibold text-slate-900">
                  {quota ? `${quota.used} / ${quota.limit}` : '—'}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Attribution: Cell tower data resolved via OpenCelliD (CC BY-SA 4.0) / Unwired Labs.
                Commercial deployments must comply with OpenCelliD commercial licensing terms.
              </p>
            </CardContent>
          </Card>

          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-blue-600" /> Privacy & Non-GPS Architecture Guarantees
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 text-xs sm:grid-cols-3">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                <p className="flex items-center gap-1.5 font-semibold text-emerald-900">
                  <CheckCircle2 className="h-4 w-4" /> Zero GPS & Browser Geolocation
                </p>
                <p className="mt-1 text-emerald-800">
                  Neither the Android app nor the web dashboard calls GPS APIs or
                  navigator.geolocation.
                </p>
              </div>
              <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4">
                <p className="flex items-center gap-1.5 font-semibold text-blue-900">
                  <CheckCircle2 className="h-4 w-4" /> Explicit Revocable Consent
                </p>
                <p className="mt-1 text-blue-800">
                  Every cellular observation endpoint checks active consent status and stops
                  immediately upon revocation.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="flex items-center gap-1.5 font-semibold text-slate-900">
                  <CheckCircle2 className="h-4 w-4" /> Automatic TTL Retention
                </p>
                <p className="mt-1 text-slate-700">
                  MongoDB TTL indexes purge raw cellular observations and tracking history after
                  the configured retention period (default 90 days).
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminShell>
  );
}
