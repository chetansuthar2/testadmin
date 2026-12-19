export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: 'super_admin' | 'operations_manager' | 'viewer';
  lastLoginAt?: string;
}

export interface RouteCheckpoint {
  name: string;
  city: string;
  latitude: number;
  longitude: number;
  order: number;
  radiusMeters: number;
  reached: boolean;
  reachedAt?: string;
  evidenceCount: number;
}

export interface Vehicle {
  _id: string;
  vehicleNumber: string;
  vehicleType: string;
  transportCompany: string;
  driverId?: Driver | string;
  assignedRoute: string;
  sourceCity: string;
  destinationCity: string;
  checkpoints: RouteCheckpoint[];
  status: 'idle' | 'in_transit' | 'paused' | 'offline' | 'completed';
  routeProgressPercent: number;
  lastDetectedArea?: string;
  estimatedNextCheckpoint?: string;
  possibleDeviation: boolean;
  deviationReason?: string;
  lastUpdatedAt?: string;
  createdAt: string;
}

export interface Driver {
  _id: string;
  name: string;
  mobileNumber: string;
  vehicleId?: Vehicle | string;
  transportCompany: string;
  assignedRoute: string;
  sourceCity: string;
  destinationCity: string;
  consentStatus: 'not_invited' | 'pending' | 'accepted' | 'rejected' | 'revoked';
  trackingStatus: 'inactive' | 'active' | 'paused' | 'offline' | 'unavailable';
  lastObservationAt?: string;
  lastSyncAt?: string;
  backgroundRestricted?: boolean;
  createdAt: string;
}

export interface ConsentRecord {
  _id: string;
  driverId: Driver;
  consentStatus: 'pending' | 'accepted' | 'rejected' | 'revoked' | 'expired';
  policyVersion: string;
  purpose: string;
  retentionDays: number;
  trackingDurationHours: number;
  acceptedAt?: string;
  rejectedAt?: string;
  revokedAt?: string;
  expiresAt: string;
  smsDeliveryStatus?: string;
  createdAt: string;
}

export interface TrackingSnapshot {
  _id: string;
  vehicleId: string;
  driverId: string;
  estimatedLatitude?: number;
  estimatedLongitude?: number;
  towerLatitude?: number;
  towerLongitude?: number;
  uncertaintyRadiusMeters?: number;
  confidence:
    | 'High Confidence'
    | 'Medium Confidence'
    | 'Low Confidence'
    | 'Unknown'
    | 'Stale Observation';
  confidenceScore: number;
  locationStatus: string;
  locationSource: string;
  observationKind?: 'current' | 'last_known' | 'historical';
  observationFreshness?: 'current' | 'last_known' | 'unavailable';
  recordClassification?: 'current' | 'last_known' | 'historical';
  servingTowerInfo?: {
    mcc?: number;
    mnc?: number;
    lac?: number;
    tac?: number;
    cellId?: number;
    radioType?: string;
    signalStrengthDbm?: number;
    estimatedRange?: number;
    source?: string;
  };
  resolvedTowerCount: number;
  evidenceNotes: string[];
  lastDetectedArea?: string;
  estimatedNextCheckpoint?: string;
  routeProgressPercent?: number;
  possibleDeviation?: boolean;
  timestamp: string;
}

export interface VehicleTrackingOverview {
  vehicle: Vehicle;
  latestTracking: TrackingSnapshot | null;
}

export interface DashboardStats {
  totalDrivers: number;
  totalVehicles: number;
  activeTrackingSessions: number;
  pendingPermissionRequests: number;
  approvedDrivers: number;
  rejectedRequests: number;
  offlineDrivers: number;
}

export interface OpenCellIdQuota {
  date: string;
  used: number;
  limit: number;
  configured: boolean;
}
