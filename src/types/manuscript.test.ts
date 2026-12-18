import { describe, it, expect } from 'vitest';
import { isValidStatus, ACTIVE_STATUSES, validateVolumeName } from './manuscript';

describe('manuscript types', () => {
  it('recognizes the 3 active statuses and 2 terminal statuses', () => {
    expect(ACTIVE_STATUSES).toEqual(['submission', 'review', 'production']);
    expect(isValidStatus('submission')).toBe(true);
    expect(isValidStatus('review')).toBe(true);
    expect(isValidStatus('production')).toBe(true);
    expect(isValidStatus('published')).toBe(true);
    expect(isValidStatus('rejected')).toBe(true);
    expect(isValidStatus('unknown')).toBe(false);
  });

  it('validates volume names for Google Sheets tab compatibility', () => {
    expect(validateVolumeName('Vol. 6 No. 1 (2027)')).toBeNull();
    expect(validateVolumeName('')).not.toBeNull();
    expect(validateVolumeName('Vol 5/2')).not.toBeNull();
    expect(validateVolumeName('Manuscripts')).not.toBeNull();
  });
});
