import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, Download, LogOut, Plus, RefreshCw } from 'lucide-react';
import {
  clearSession,
  createApiClient,
  loadSession,
  saveSession,
  type CreateManuscriptInput,
} from './lib/api';
import { computeSummary, exportManuscriptsCsv } from './lib/summary';
import type { AnyStatus, AuthSession, Manuscript, StatusLog } from './types/manuscript';
import { LoginScreen } from './components/LoginScreen';
import { SummaryCards } from './components/SummaryCards';
import { ManuscriptBoard } from './components/ManuscriptBoard';
import { ManuscriptFormModal } from './components/ManuscriptFormModal';
import { ManuscriptDetailDrawer } from './components/ManuscriptDetailDrawer';

const GAS_URL = import.meta.env.VITE_GAS_WEBAPP_URL as string | undefined;

export function App() {
  const api = useMemo(() => createApiClient(GAS_URL), []);
  const [session, setSession] = useState<AuthSession | null>(() => loadSession());
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [manuscripts, setManuscripts] = useState<Manuscript[]>([]);
  const [logs, setLogs] = useState<StatusLog[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [selectedManuscript, setSelectedManuscript] = useState<Manuscript | null>(null);

  const fetchAll = useCallback(
    async (activeSession: AuthSession) => {
      setLoadingData(true);
      setDataError(null);
      try {
        const res = await api.list(activeSession.token);
        setManuscripts(res.manuscripts);
        setLogs(res.logs);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal memuat data';
        if (msg === 'UNAUTHORIZED') {
          clearSession();
          setSession(null);
          setAuthError('Sesi berakhir. Silakan masuk kembali.');
        } else {
          setDataError(msg);
        }
      } finally {
        setLoadingData(false);
      }
    },
    [api]
  );

  useEffect(() => {
    if (session) {
      void fetchAll(session);
    }
  }, [session, fetchAll]);

  async function handleLogin(username: string, password: string) {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const nextSession = await api.login(username, password);
      saveSession(nextSession);
      setSession(nextSession);
    } catch {
      setAuthError('Username atau password tidak sesuai.');
    } finally {
      setAuthLoading(false);
    }
  }

  function handleLogout() {
    clearSession();
    setSession(null);
    setManuscripts([]);
    setLogs([]);
  }

  async function handleCreate(payload: CreateManuscriptInput) {
    if (!session) return;
    await api.createManuscript(session.token, payload);
    await fetchAll(session);
  }

  async function handleQuickStatusChange(id: string, toStatus: AnyStatus) {
    if (!session) return;
    await api.updateStatus(session.token, { id, toStatus });
    await fetchAll(session);
  }

  async function handleDrawerSave(id: string, toStatus: AnyStatus, targetVolume: string, notes: string) {
    if (!session) return;
    await api.updateStatus(session.token, { id, toStatus, targetVolume, notes });
    await fetchAll(session);
  }

  async function handleDeleteManuscript(id: string) {
    if (!session) return;
    await api.deleteManuscript(session.token, id);
    await fetchAll(session);
  }

  function handleExportCsv() {
    const csv = exportManuscriptsCsv(manuscripts);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `jurnal-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const summary = useMemo(() => computeSummary(manuscripts), [manuscripts]);
  const existingVolumes = useMemo(() => {
    const set = new Set<string>();
    for (const m of manuscripts) {
      if (m.targetVolume?.trim()) set.add(m.targetVolume.trim());
    }
    return Array.from(set).sort();
  }, [manuscripts]);

  if (!session) {
    return (
      <LoginScreen
        onLogin={handleLogin}
        error={authError}
        loading={authLoading}
        isDemoMode={api.isDemoMode}
      />
    );
  }

  return (
    <div className="min-h-dvh bg-[#F8FAFC] text-slate-900">
      {/* Sticky Responsive Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-[#0F4C5C] text-white flex items-center justify-center shrink-0">
              <BookOpen className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h1 className="font-serif text-lg sm:text-xl font-semibold text-slate-900 truncate">
                Jurnal Ledger
              </h1>
              <p className="text-xs text-slate-500 truncate">
                {session.username} · {session.role}
                {api.isDemoMode ? ' (Preview Lokal)' : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void fetchAll(session)}
              aria-label="Muat ulang data"
              className="h-10 w-10 sm:w-auto sm:px-3 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${loadingData ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Segarkan</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              aria-label="Export CSV"
              className="h-10 w-10 sm:w-auto sm:px-3 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => setFormOpen(true)}
              className="h-10 inline-flex items-center gap-1.5 rounded-xl bg-[#0F4C5C] px-3.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#0B3B48] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Catat Naskah</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Keluar"
              className="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-red-50 hover:text-red-700 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-6">
        {dataError && (
          <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
            Gagal memuat data: {dataError}
          </div>
        )}

        <SummaryCards summary={summary} />

        <ManuscriptBoard
          manuscripts={manuscripts}
          onStatusChange={handleQuickStatusChange}
          onSelect={setSelectedManuscript}
        />
      </main>

      <ManuscriptFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleCreate}
        existingVolumes={existingVolumes}
      />

      <ManuscriptDetailDrawer
        manuscript={selectedManuscript}
        logs={logs}
        existingVolumes={existingVolumes}
        onClose={() => setSelectedManuscript(null)}
        onSaveUpdate={handleDrawerSave}
        onDelete={handleDeleteManuscript}
      />
    </div>
  );
}

export default App;
