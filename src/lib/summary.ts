import type { AnyStatus, DashboardSummary, Manuscript } from '../types/manuscript';

export const AGING_THRESHOLD_DAYS = 14;

export function computeSummary(manuscripts: Manuscript[], now: Date = new Date()): DashboardSummary {
  const byStatus: Record<AnyStatus, number> = {
    submission: 0,
    review: 0,
    production: 0,
    published: 0,
    rejected: 0,
  };

  const targetYear = now.getUTCFullYear();
  const targetMonth = now.getUTCMonth();
  let totalInThisMonth = 0;

  for (const item of manuscripts) {
    byStatus[item.status] += 1;

    const submitted = new Date(item.submittedAt);
    if (
      !Number.isNaN(submitted.getTime()) &&
      submitted.getUTCFullYear() === targetYear &&
      submitted.getUTCMonth() === targetMonth
    ) {
      totalInThisMonth += 1;
    }
  }

  const totalActive = byStatus.submission + byStatus.review + byStatus.production;
  const totalOut = byStatus.published + byStatus.rejected;

  return {
    totalInThisMonth,
    byStatus,
    totalActive,
    totalOut,
  };
}

export function getAgingDays(updatedAt: string, now: Date = new Date()): number | null {
  const parsed = new Date(updatedAt);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  const diffMs = now.getTime() - parsed.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

export function exportManuscriptsCsv(manuscripts: Manuscript[]): string {
  const headers = ['ID', 'Judul', 'Penulis', 'Status', 'Target Volume', 'Tanggal Masuk', 'Terakhir Diubah', 'Link Naskah'];
  const rows = manuscripts.map((m) => [
    m.id,
    m.title,
    m.author,
    m.status,
    m.targetVolume ?? '',
    m.submittedAt,
    m.updatedAt,
    m.driveUrl ?? '',
  ]);

  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}
