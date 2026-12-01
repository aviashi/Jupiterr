import { describe, it, expect } from 'vitest';
import { computeSummary, exportManuscriptsCsv, getAgingDays } from './summary';
import type { Manuscript } from '../types/manuscript';

const sample: Manuscript[] = [
  {
    id: 'MS-1',
    title: 'Analisis Kebijakan Energi Terbarukan',
    author: 'Ana',
    status: 'submission',
    targetVolume: 'Vol. 5 No. 1 (2026)',
    submittedAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-10T00:00:00Z',
  },
  {
    id: 'MS-2',
    title: 'Sistem Irigasi Cerdas Berbasis IoT',
    author: 'Budi',
    status: 'review',
    submittedAt: '2026-11-05T00:00:00Z',
    updatedAt: '2026-11-15T00:00:00Z',
  },
  {
    id: 'MS-3',
    title: 'Optimasi Rantai Pasok Pangan Lokal',
    author: 'Citra',
    status: 'production',
    targetVolume: 'Vol. 5 No. 1 (2026)',
    submittedAt: '2026-11-10T00:00:00Z',
    updatedAt: '2026-11-28T00:00:00Z',
  },
  {
    id: 'MS-4',
    title: 'Model Prediksi Curah Hujan Tropis',
    author: 'Dedi',
    status: 'published',
    targetVolume: 'Vol. 4 No. 2 (2026)',
    submittedAt: '2026-10-01T00:00:00Z',
    updatedAt: '2026-11-20T00:00:00Z',
  },
];

describe('summary & aging', () => {
  it('computes incoming, active pipeline, and outgoing counts', () => {
    const now = new Date('2026-11-30T00:00:00Z');
    const s = computeSummary(sample, now);
    expect(s.totalInThisMonth).toBe(3);
    expect(s.byStatus.submission).toBe(1);
    expect(s.byStatus.review).toBe(1);
    expect(s.byStatus.production).toBe(1);
    expect(s.totalActive).toBe(3);
    expect(s.totalOut).toBe(1);
  });

  it('returns null aging days for invalid dates and exact days for valid dates', () => {
    expect(getAgingDays('not-a-date', new Date('2026-11-30T00:00:00Z'))).toBeNull();
    expect(getAgingDays('2026-11-20T00:00:00Z', new Date('2026-11-30T00:00:00Z'))).toBe(10);
  });

  it('exports manuscripts with targetVolume column in CSV', () => {
    const csv = exportManuscriptsCsv([sample[0]]);
    expect(csv).toContain('"Target Volume"');
    expect(csv).toContain('"Vol. 5 No. 1 (2026)"');
  });
});
