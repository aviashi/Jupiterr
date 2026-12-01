export const ACTIVE_STATUSES = ['submission', 'review', 'production'] as const;
export const TERMINAL_STATUSES = ['published', 'rejected'] as const;
export const ALL_STATUSES = [...ACTIVE_STATUSES, ...TERMINAL_STATUSES] as const;

export type ManuscriptStatus = (typeof ACTIVE_STATUSES)[number];
export type TerminalStatus = (typeof TERMINAL_STATUSES)[number];
export type AnyStatus = (typeof ALL_STATUSES)[number];

export const STATUS_LABELS: Record<AnyStatus, string> = {
  submission: 'Submission',
  review: 'Review',
  production: 'Production',
  published: 'Terbit',
  rejected: 'Ditolak',
};

export function isValidStatus(value: string): value is AnyStatus {
  return (ALL_STATUSES as readonly string[]).includes(value);
}

export interface Manuscript {
  id: string;
  title: string;
  author: string;
  email?: string;
  status: AnyStatus;
  targetVolume?: string;
  driveUrl?: string;
  notes?: string;
  submittedAt: string;
  updatedAt: string;
}

export interface StatusLog {
  logId: string;
  manuscriptId: string;
  fromStatus: AnyStatus | 'new';
  toStatus: AnyStatus;
  actor: string;
  notes?: string;
  timestamp: string;
}

export interface DashboardSummary {
  totalInThisMonth: number;
  byStatus: Record<AnyStatus, number>;
  totalActive: number;
  totalOut: number;
}

export interface AuthSession {
  token: string;
  username: string;
  role: string;
  expiresAt: string;
  isDemo?: boolean;
}
