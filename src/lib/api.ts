import {
  validateVolumeName,
  type AnyStatus,
  type AuthSession,
  type Manuscript,
  type StatusLog,
  type Volume,
} from '../types/manuscript';

const SESSION_KEY = 'journal_ledger_session_v1';
const DEMO_DATA_KEY = 'journal_ledger_demo_data_v1';

export interface CreateManuscriptInput {
  title: string;
  author: string;
  email?: string;
  targetVolume?: string;
  driveUrl?: string;
  notes?: string;
}

export interface UpdateStatusInput {
  id: string;
  toStatus: AnyStatus;
  targetVolume?: string;
  notes?: string;
}

export interface CreateVolumeInput {
  name: string;
  description?: string;
}

export interface JournalApiClient {
  isDemoMode: boolean;
  login(username: string, password: string): Promise<AuthSession>;
  list(token: string): Promise<{ manuscripts: Manuscript[]; logs: StatusLog[]; volumes: Volume[] }>;
  createManuscript(token: string, payload: CreateManuscriptInput): Promise<Manuscript>;
  updateStatus(token: string, input: UpdateStatusInput): Promise<{ manuscript: Manuscript; log: StatusLog }>;
  deleteManuscript(token: string, id: string): Promise<void>;
  createVolume(token: string, input: CreateVolumeInput): Promise<Volume>;
  deleteVolume(token: string, name: string): Promise<void>;
}

export function saveSession(session: AuthSession): void {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function loadSession(): AuthSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (!parsed.token || !parsed.expiresAt) return null;
    if (new Date(parsed.expiresAt).getTime() <= Date.now()) {
      sessionStorage.removeItem(SESSION_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  sessionStorage.removeItem(SESSION_KEY);
}

async function postGas<T>(baseUrl: string, body: Record<string, unknown>): Promise<T> {
  const response = await fetch(baseUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`HTTP_${response.status}`);
  }

  const data = (await response.json()) as { ok: boolean; error?: string } & T;
  if (!data.ok) {
    throw new Error(data.error || 'UNKNOWN_ERROR');
  }
  return data;
}

function getInitialDemoState(): { manuscripts: Manuscript[]; logs: StatusLog[]; volumes: Volume[] } {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  const iso = (offsetDays: number) => new Date(now - offsetDays * day).toISOString();

  const volumes: Volume[] = [
    { name: 'Vol. 5 No. 1 (2026)', description: 'Edisi Mei 2026', createdAt: iso(60) },
    { name: 'Vol. 5 No. 2 (2026)', description: 'Edisi November 2026', createdAt: iso(30) },
    { name: 'Vol. 6 No. 1 (2027)', description: 'Edisi Mei 2027', createdAt: iso(10) },
  ];

  const manuscripts: Manuscript[] = [
    {
      id: 'MS-20261110-001',
      title: 'Integrasi Pembelajaran Mesin untuk Prediksi Beban Puncak Jaringan Listrik Mikro',
      author: 'Dr. Rina Kusumawati, M.T.',
      email: 'rina.k@univ.ac.id',
      status: 'review',
      targetVolume: 'Vol. 5 No. 2 (2026)',
      driveUrl: 'https://drive.google.com',
      notes: 'Menunggu masukan reviewer kedua mengenai dataset uji.',
      submittedAt: iso(20),
      updatedAt: iso(16),
    },
    {
      id: 'MS-20261124-002',
      title: 'Evaluasi Efisiensi Panel Surya Bifasial pada Iklim Tropis Lembap',
      author: 'Ahmad Fauzan & Lestari Putri',
      email: 'fauzan@litbang.go.id',
      status: 'submission',
      targetVolume: 'Vol. 6 No. 1 (2027)',
      notes: 'Cek kelengkapan template dan similarity index.',
      submittedAt: iso(6),
      updatedAt: iso(6),
    },
    {
      id: 'MS-20261103-003',
      title: 'Optimasi Rantai Dingin Hasil Perikanan Menggunakan Sensor LoRaWAN',
      author: 'Ir. Hendra Wijaya',
      status: 'production',
      targetVolume: 'Vol. 5 No. 2 (2026)',
      driveUrl: 'https://drive.google.com',
      notes: 'Sudah diterima. Sedang proses layout galley proof.',
      submittedAt: iso(27),
      updatedAt: iso(2),
    },
    {
      id: 'MS-20261015-004',
      title: 'Kajian Ketahanan Pangan Rumah Tangga Pesisir Pasca Pandemi',
      author: 'Siti Aminah, S.P., M.Si.',
      status: 'published',
      targetVolume: 'Vol. 5 No. 1 (2026)',
      driveUrl: 'https://drive.google.com',
      notes: 'Terbit pada edisi Mei/November.',
      submittedAt: iso(46),
      updatedAt: iso(10),
    },
  ];

  const logs: StatusLog[] = [
    {
      logId: 'LOG-1',
      manuscriptId: 'MS-20261110-001',
      fromStatus: 'new',
      toStatus: 'submission',
      actor: 'editor',
      notes: 'Naskah diterima melalui email redaksi.',
      timestamp: iso(20),
    },
    {
      logId: 'LOG-2',
      manuscriptId: 'MS-20261110-001',
      fromStatus: 'submission',
      toStatus: 'review',
      actor: 'editor',
      notes: 'Lolos desk evaluation, dikirim ke 2 reviewer.',
      timestamp: iso(16),
    },
    {
      logId: 'LOG-3',
      manuscriptId: 'MS-20261103-003',
      fromStatus: 'review',
      toStatus: 'production',
      actor: 'editor',
      notes: 'Revisi mayor disetujui. Masuk layout Vol. 5 No. 2.',
      timestamp: iso(2),
    },
  ];

  return { manuscripts, logs, volumes };
}

function loadDemoStore(): { manuscripts: Manuscript[]; logs: StatusLog[]; volumes: Volume[] } {
  try {
    const raw = localStorage.getItem(DEMO_DATA_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { manuscripts: Manuscript[]; logs: StatusLog[]; volumes?: Volume[] };
      return {
        manuscripts: parsed.manuscripts ?? [],
        logs: parsed.logs ?? [],
        volumes: parsed.volumes ?? getInitialDemoState().volumes,
      };
    }
  } catch {
    // ignore storage parse error
  }
  const initial = getInitialDemoState();
  localStorage.setItem(DEMO_DATA_KEY, JSON.stringify(initial));
  return initial;
}

function saveDemoStore(data: { manuscripts: Manuscript[]; logs: StatusLog[]; volumes: Volume[] }): void {
  localStorage.setItem(DEMO_DATA_KEY, JSON.stringify(data));
}

export function createApiClient(baseUrl?: string): JournalApiClient {
  const trimmedUrl = baseUrl?.trim() ?? '';

  if (!trimmedUrl) {
    return {
      isDemoMode: true,
      async login(username, password) {
        if (username.trim() === 'demo' && password === 'demo') {
          return {
            token: 'demo-token-local',
            username: 'demo',
            role: 'Preview Editor',
            expiresAt: new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString(),
            isDemo: true,
          };
        }
        throw new Error('INVALID_CREDENTIALS');
      },
      async list(token) {
        if (token !== 'demo-token-local') throw new Error('UNAUTHORIZED');
        return loadDemoStore();
      },
      async createManuscript(token, payload) {
        if (token !== 'demo-token-local') throw new Error('UNAUTHORIZED');
        if (!payload.targetVolume?.trim()) throw new Error('TARGET_VOLUME_REQUIRED');
        const store = loadDemoStore();
        const nowIso = new Date().toISOString();
        const datePart = nowIso.slice(0, 10).replace(/-/g, '');
        const seq = String(store.manuscripts.length + 1).padStart(3, '0');
        const manuscript: Manuscript = {
          id: `MS-${datePart}-${seq}`,
          title: payload.title.trim(),
          author: payload.author.trim(),
          email: payload.email?.trim() || undefined,
          status: 'submission',
          targetVolume: payload.targetVolume?.trim() || undefined,
          driveUrl: payload.driveUrl?.trim() || undefined,
          notes: payload.notes?.trim() || undefined,
          submittedAt: nowIso,
          updatedAt: nowIso,
        };
        const log: StatusLog = {
          logId: `LOG-${Date.now()}`,
          manuscriptId: manuscript.id,
          fromStatus: 'new',
          toStatus: 'submission',
          actor: 'editor',
          notes: payload.notes?.trim() || 'Naskah masuk dicatat.',
          timestamp: nowIso,
        };
        store.manuscripts.unshift(manuscript);
        store.logs.unshift(log);
        saveDemoStore(store);
        return manuscript;
      },
      async updateStatus(token, input) {
        if (token !== 'demo-token-local') throw new Error('UNAUTHORIZED');
        const store = loadDemoStore();
        const idx = store.manuscripts.findIndex((m) => m.id === input.id);
        if (idx === -1) throw new Error('NOT_FOUND');

        const current = store.manuscripts[idx];
        const nowIso = new Date().toISOString();
        const updated: Manuscript = {
          ...current,
          status: input.toStatus,
          targetVolume: input.targetVolume !== undefined ? input.targetVolume.trim() || undefined : current.targetVolume,
          notes: input.notes !== undefined ? input.notes.trim() || undefined : current.notes,
          updatedAt: nowIso,
        };
        const log: StatusLog = {
          logId: `LOG-${Date.now()}`,
          manuscriptId: current.id,
          fromStatus: current.status,
          toStatus: input.toStatus,
          actor: 'editor',
          notes: input.notes?.trim() || undefined,
          timestamp: nowIso,
        };
        store.manuscripts[idx] = updated;
        store.logs.unshift(log);
        saveDemoStore(store);
        return { manuscript: updated, log };
      },
      async deleteManuscript(token, id) {
        if (token !== 'demo-token-local') throw new Error('UNAUTHORIZED');
        const store = loadDemoStore();
        const exists = store.manuscripts.some((m) => m.id === id);
        if (!exists) throw new Error('NOT_FOUND');
        store.manuscripts = store.manuscripts.filter((m) => m.id !== id);
        store.logs = store.logs.filter((l) => l.manuscriptId !== id);
        saveDemoStore(store);
      },
      async createVolume(token, input) {
        if (token !== 'demo-token-local') throw new Error('UNAUTHORIZED');
        const validationErr = validateVolumeName(input.name);
        if (validationErr) throw new Error(validationErr);
        const name = input.name.trim();
        const store = loadDemoStore();
        if (store.volumes.some((v) => v.name.toLowerCase() === name.toLowerCase())) {
          throw new Error('VOLUME_ALREADY_EXISTS');
        }
        const volume: Volume = {
          name,
          description: input.description?.trim() || undefined,
          createdAt: new Date().toISOString(),
        };
        store.volumes.push(volume);
        saveDemoStore(store);
        return volume;
      },
      async deleteVolume(token, name) {
        if (token !== 'demo-token-local') throw new Error('UNAUTHORIZED');
        const trimmed = name.trim();
        const store = loadDemoStore();
        const exists = store.volumes.some((v) => v.name === trimmed);
        if (!exists) throw new Error('NOT_FOUND');
        store.volumes = store.volumes.filter((v) => v.name !== trimmed);
        store.manuscripts = store.manuscripts.map((m) =>
          m.targetVolume === trimmed ? { ...m, targetVolume: undefined } : m
        );
        saveDemoStore(store);
      },
    };
  }

  return {
    isDemoMode: false,
    async login(username, password) {
      const res = await postGas<{ token: string; username: string; role: string; expiresAt: string }>(trimmedUrl, {
        action: 'login',
        username,
        password,
      });
      return {
        token: res.token,
        username: res.username,
        role: res.role,
        expiresAt: res.expiresAt,
      };
    },
    async list(token) {
      const res = await postGas<{ manuscripts: Manuscript[]; logs: StatusLog[]; volumes?: Volume[] }>(trimmedUrl, {
        action: 'list',
        token,
      });
      return {
        manuscripts: res.manuscripts,
        logs: res.logs,
        volumes: res.volumes ?? [],
      };
    },
    async createManuscript(token, payload) {
      const res = await postGas<{ manuscript: Manuscript }>(trimmedUrl, {
        action: 'create',
        token,
        payload,
      });
      return res.manuscript;
    },
    async updateStatus(token, input) {
      return postGas<{ manuscript: Manuscript; log: StatusLog }>(trimmedUrl, {
        action: 'updateStatus',
        token,
        ...input,
      });
    },
    async deleteManuscript(token, id) {
      await postGas<{ deletedId: string }>(trimmedUrl, {
        action: 'delete',
        token,
        id,
      });
    },
    async createVolume(token, input) {
      const res = await postGas<{ volume: Volume }>(trimmedUrl, {
        action: 'createVolume',
        token,
        ...input,
      });
      return res.volume;
    },
    async deleteVolume(token, name) {
      await postGas<{ deletedVolume: string }>(trimmedUrl, {
        action: 'deleteVolume',
        token,
        name,
      });
    },
  };
}
