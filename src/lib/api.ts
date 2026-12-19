import {
  AdminUser,
  ConsentRecord,
  DashboardStats,
  Driver,
  OpenCellIdQuota,
  TrackingSnapshot,
  Vehicle,
  VehicleTrackingOverview,
} from '@/types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
const TOKEN_STORAGE_KEY = 'celltrack_admin_token';

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setAuthToken(token: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export function clearAuthToken(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(TOKEN_STORAGE_KEY);
}

async function apiRequest<T>(
  path: string,
  options: RequestInit & { skipAuth?: boolean } = {}
): Promise<T> {
  const { skipAuth, headers, ...rest } = options;
  const token = !skipAuth ? getAuthToken() : null;

  const res = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      data?.details?.[0]?.message || data?.error || `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return data as T;
}

export const api = {
  login: (email: string, password: string) =>
    apiRequest<{ token: string; admin: AdminUser }>('/api/auth/login', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ email, password }),
    }),

  forgotPassword: (email: string) =>
    apiRequest<{ message: string }>('/api/auth/forgot-password', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ email }),
    }),

  resetPassword: (token: string, newPassword: string) =>
    apiRequest<{ message: string }>('/api/auth/reset-password', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ token, newPassword }),
    }),

  logout: () => apiRequest<{ message: string }>('/api/auth/logout', { method: 'POST' }),

  me: () => apiRequest<{ admin: AdminUser }>('/api/auth/me'),

  getDashboardStats: () =>
    apiRequest<{ stats: DashboardStats; openCellIdQuota: OpenCellIdQuota }>(
      '/api/tracking/dashboard-stats'
    ),

  getDrivers: (params?: { search?: string; consentStatus?: string; trackingStatus?: string }) => {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.consentStatus && params.consentStatus !== 'all')
      query.set('consentStatus', params.consentStatus);
    if (params?.trackingStatus && params.trackingStatus !== 'all')
      query.set('trackingStatus', params.trackingStatus);
    const qs = query.toString();
    return apiRequest<{ drivers: Driver[] }>(`/api/drivers${qs ? `?${qs}` : ''}`);
  },

  createDriver: (payload: {
    name: string;
    mobileNumber: string;
    vehicleNumber: string;
    vehicleType: string;
    transportCompany: string;
    assignedRoute: string;
    sourceCity: string;
    destinationCity: string;
  }) =>
    apiRequest<{ driver: Driver; vehicle: Vehicle }>('/api/drivers', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteDriver: (id: string) =>
    apiRequest<{ message: string }>(`/api/drivers/${id}`, { method: 'DELETE' }),

  getVehicles: (params?: { search?: string; status?: string }) => {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    const qs = query.toString();
    return apiRequest<{ vehicles: Vehicle[] }>(`/api/vehicles${qs ? `?${qs}` : ''}`);
  },

  createVehicle: (payload: {
    vehicleNumber: string;
    vehicleType: string;
    transportCompany: string;
    assignedRoute: string;
    sourceCity: string;
    destinationCity: string;
  }) =>
    apiRequest<{ vehicle: Vehicle }>('/api/vehicles', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateVehicle: (id: string, payload: Partial<Vehicle>) =>
    apiRequest<{ vehicle: Vehicle }>(`/api/vehicles/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteVehicle: (id: string) =>
    apiRequest<{ message: string }>(`/api/vehicles/${id}`, { method: 'DELETE' }),

  sendConsentInvite: (mobileNumber: string, trackingDurationHours = 72) =>
    apiRequest<{
      message: string;
      consentUrl?: string;
      smsProvider: string;
      consent: { id: string; consentStatus: string; expiresAt: string };
    }>('/api/consent/invite', {
      method: 'POST',
      body: JSON.stringify({ mobileNumber, trackingDurationHours }),
    }),

  getConsentRequests: () =>
    apiRequest<{ consents: ConsentRecord[] }>('/api/consent/requests'),

  revokeConsentAsAdmin: (driverId: string, reason?: string) =>
    apiRequest<{ message: string }>('/api/consent/revoke', {
      method: 'POST',
      body: JSON.stringify({ driverId, reason }),
    }),

  // Public Driver Consent Portal APIs
  getConsentByToken: (token: string) =>
    apiRequest<{
      consent: {
        status: string;
        policyVersion: string;
        purpose: string;
        retentionDays: number;
        trackingDurationHours: number;
        expiresAt: string;
        acceptedAt?: string;
        rejectedAt?: string;
        revokedAt?: string;
        dataCollected: string[];
        dataNotCollected: string[];
      };
      driver: Driver & { vehicleId?: Vehicle };
    }>(`/api/consent/${token}`, { skipAuth: true }),

  acceptConsent: (token: string) =>
    apiRequest<{ message: string; consentStatus: string; acceptedAt: string }>(
      `/api/consent/${token}/accept`,
      { method: 'POST', skipAuth: true }
    ),

  rejectConsent: (token: string) =>
    apiRequest<{ message: string; consentStatus: string; rejectedAt: string }>(
      `/api/consent/${token}/reject`,
      { method: 'POST', skipAuth: true }
    ),

  revokeConsentByToken: (token: string, reason?: string) =>
    apiRequest<{ message: string; consentStatus: string }>('/api/consent/revoke', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ token, reason }),
    }),

  getTrackingVehicles: () =>
    apiRequest<{ vehicles: VehicleTrackingOverview[] }>('/api/tracking/vehicles'),

  getVehicleTrackingDetail: (id: string) =>
    apiRequest<{ vehicle: Vehicle; latestTracking: TrackingSnapshot | null }>(
      `/api/tracking/vehicle/${id}`
    ),

  getVehicleHistory: (id: string, limit = 50) =>
    apiRequest<{
      vehicle: Vehicle;
      history: TrackingSnapshot[];
      observations: Array<{
        _id: string;
        timestamp: string;
        syncedAt: string;
        isOfflineBuffered: boolean;
        cellularData: {
          availability: string;
          networkOperatorName?: string;
          servingCell?: {
            mcc?: number;
            mnc?: number;
            lac?: number;
            tac?: number;
            cellId?: number;
            radioType?: string;
            signalStrengthDbm?: number;
          };
          neighborCells?: unknown[];
        };
      }>;
    }>(`/api/tracking/vehicle/${id}/history?limit=${limit}`),
};
