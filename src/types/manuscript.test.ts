import { describe, it, expect } from 'vitest';
import { isValidStatus, ACTIVE_STATUSES } from './manuscript';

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
});
