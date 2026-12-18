import { describe, it, expect, vi } from 'vitest';
import { createApiClient } from './api';

describe('api client', () => {
  it('sends text/plain JSON body to avoid GAS CORS preflight and throws on UNAUTHORIZED', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: false, error: 'UNAUTHORIZED' }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const api = createApiClient('https://script.google.com/macros/s/demo/exec');
    await expect(api.list('bad-token')).rejects.toThrow('UNAUTHORIZED');
    expect(fetchMock).toHaveBeenCalledWith(
      'https://script.google.com/macros/s/demo/exec',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      })
    );
  });

  it('supports local demo mode including createVolume and delete when GAS URL is not configured', async () => {
    const api = createApiClient('');
    expect(api.isDemoMode).toBe(true);
    const session = await api.login('demo', 'demo');
    expect(session.username).toBe('demo');

    const createdVol = await api.createVolume(session.token, {
      name: 'Vol. 7 No. 1 (2028)',
      description: 'Edisi khusus',
    });
    expect(createdVol.name).toBe('Vol. 7 No. 1 (2028)');

    const data = await api.list(session.token);
    expect(data.manuscripts.length).toBeGreaterThan(0);
    expect(data.volumes.some((v) => v.name === 'Vol. 7 No. 1 (2028)')).toBe(true);

    const targetId = data.manuscripts[0].id;
    await api.deleteManuscript(session.token, targetId);
    const afterDelete = await api.list(session.token);
    expect(afterDelete.manuscripts.some((m) => m.id === targetId)).toBe(false);

    await api.deleteVolume(session.token, 'Vol. 7 No. 1 (2028)');
    const afterVolDelete = await api.list(session.token);
    expect(afterVolDelete.volumes.some((v) => v.name === 'Vol. 7 No. 1 (2028)')).toBe(false);
  });
});
