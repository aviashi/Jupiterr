import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ManuscriptBoard } from './ManuscriptBoard';
import type { Manuscript } from '../types/manuscript';

const items: Manuscript[] = [
  {
    id: 'MS-1',
    title: 'AI in Medicine',
    author: 'Rina',
    status: 'submission',
    targetVolume: 'Vol. 5 No. 1 (2026)',
    submittedAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
  },
  {
    id: 'MS-2',
    title: 'Solar Grid',
    author: 'Tono',
    status: 'review',
    targetVolume: 'Vol. 5 No. 2 (2026)',
    submittedAt: '2026-11-10T00:00:00Z',
    updatedAt: '2026-11-28T00:00:00Z',
  },
];

describe('ManuscriptBoard', () => {
  it('filters manuscripts by search query and target volume', () => {
    render(<ManuscriptBoard manuscripts={items} onStatusChange={vi.fn()} onSelect={vi.fn()} />);

    fireEvent.change(screen.getByPlaceholderText(/cari/i), { target: { value: 'Solar' } });
    expect(screen.queryByText('AI in Medicine')).toBeNull();
    expect(screen.getAllByText('Solar Grid').length).toBeGreaterThan(0);

    fireEvent.change(screen.getByPlaceholderText(/cari/i), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText(/filter target volume/i), {
      target: { value: 'Vol. 5 No. 1 (2026)' },
    });
    expect(screen.getAllByText('AI in Medicine').length).toBeGreaterThan(0);
    expect(screen.queryByText('Solar Grid')).toBeNull();
  });
});
