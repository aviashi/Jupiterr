import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, BookMarked, BookOpen, Download, Layers, LogOut, Plus, RefreshCw } from 'lucide-react';
import {
  clearSession,
  createApiClient,
  loadSession,
  saveSession,
  type CreateManuscriptInput,
  type CreateVolumeInput,
} from './lib/api';
import { computeSummary, exportManuscriptsCsv } from './lib/summary';
import type { AnyStatus, AuthSession, Manuscript, StatusLog, Volume } from './types/manuscript';
import { LoginScreen } from './components/LoginScreen';
import { SummaryCards } from './components/SummaryCards';
import { ManuscriptBoard } from './components/ManuscriptBoard';
import { ManuscriptFormModal } from './components/ManuscriptFormModal';
import { ManuscriptDetailDrawer } from './components/ManuscriptDetailDrawer';
import { VolumeModal } from './components/VolumeModal';
import { VolumeListSection } from './components/VolumeListSection';

const GAS_URL = import.meta.env.VITE_GAS_WEBAPP_URL as string | undefined;

export function App() {
  const api = useMemo(() => createApiClient(GAS_URL), []);
  const [session, setSession] = useState<AuthSession | null>(() => loadSession());
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [manuscripts, setManuscripts] = useState<Manuscript[]>([]);
  const [logs, setLogs] = useState<StatusLog[]>([]);
  const [volumes, setVolumes] = useState<Volume[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [volumeModalOpen, setVolumeModalOpen] = useState(false);
  const [activeVolume, setActiveVolume] = useState<string | null>(null);
  const [selectedManuscript, setSelectedManuscript] = useState<Manuscript | null>(null);

  const fetchAll = useCallback(
    async (activeSession: AuthSession) => {
      setLoadingData(true);
      setDataError(null);
      try {
        const res = await api.list(activeSession.token);
        setManuscripts(res.manuscripts);
        setLogs(res.logs);
        setVolumes(res.volumes);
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
    setVolumes([]);
  }

  async function handleCreateVolume(input: CreateVolumeInput) {
    if (!session) return;
    await api.createVolume(session.token, input);
    await fetchAll(session);
  }

  async function handleDeleteVolume(name: string) {
    if (!session) return;
    await api.deleteVolume(session.token, name);
    if (activeVolume === name) {
      setActiveVolume(null);
    }
    await fetchAll(session);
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
    const csv = exportManuscriptsCsv(displayedManuscripts);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const suffix = activeVolume ? activeVolume.replace(/[^a-zA-Z0-9_-]+/g, '-') : 'semua';
    link.download = `jurnal-ledger-${suffix}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const displayedManuscripts = useMemo(() => {
    if (!activeVolume) return manuscripts;
    return manuscripts.filter((m) => m.targetVolume === activeVolume);
  }, [manuscripts, activeVolume]);

  const activeVolumeMeta = useMemo(() => {
    if (!activeVolume) return null;
    return volumes.find((v) => v.name === activeVolume) ?? { name: activeVolume, createdAt: '' };
  }, [volumes, activeVolume]);

  const summary = useMemo(() => computeSummary(displayedManuscripts), [displayedManuscripts]);
  const existingVolumes = useMemo(() => {
    return volumes.map((v) => v.name).sort();
  }, [volumes]);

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
              onClick={() => setVolumeModalOpen(true)}
              aria-label="Buat Volume"
              className="h-10 w-10 sm:w-auto sm:px-3 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <BookMarked className="h-4 w-4 text-[#0F4C5C]" />
              <span className="hidden sm:inline">Buat Volume</span>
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

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-5">
        {dataError && (
          <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
            Gagal memuat data: {dataError}
          </div>
        )}

        {/* Menu List Volume */}
        <nav aria-label="Menu daftar volume" className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setActiveVolume(null)}
            className={`min-h-[38px] shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold border transition-colors cursor-pointer ${
              activeVolume === null
                ? 'bg-[#0F4C5C] text-white border-[#0F4C5C]'
                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Semua Naskah ({manuscripts.length})
          </button>

          {volumes.map((vol) => {
            const count = manuscripts.filter((m) => m.targetVolume === vol.name).length;
            const isActive = activeVolume === vol.name;
            return (
              <button
                key={vol.name}
                type="button"
                onClick={() => setActiveVolume(vol.name)}
                className={`min-h-[38px] shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#0F4C5C] text-white border-[#0F4C5C]'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                <BookMarked className="h-3.5 w-3.5" />
                <span>{vol.name}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setVolumeModalOpen(true)}
            className="min-h-[38px] shrink-0 inline-flex items-center gap-1 rounded-full border border-dashed border-[#0F4C5C]/50 bg-teal-50/50 px-3.5 text-xs font-semibold text-[#0F4C5C] hover:bg-teal-50 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Volume Baru
          </button>
        </nav>

        {/* Laman Khusus Volume Terpilih */}
        {activeVolumeMeta && (
          <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <button
                type="button"
                onClick={() => setActiveVolume(null)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0F4C5C] hover:underline mb-1 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Kembali ke Semua Naskah
              </button>
              <h2 className="font-serif text-xl font-semibold text-slate-900">
                {activeVolumeMeta.name}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {activeVolumeMeta.description ? `${activeVolumeMeta.description} · ` : ''}
                {displayedManuscripts.length} naskah ditargetkan ke volume ini
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFormOpen(true)}
              className="min-h-[42px] shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F4C5C] px-4 text-xs sm:text-sm font-semibold text-white hover:bg-[#0B3B48] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Tambah Naskah ke Volume Ini
            </button>
          </section>
        )}

        <SummaryCards summary={summary} />

        <ManuscriptBoard
          manuscripts={displayedManuscripts}
          volumes={volumes}
          onStatusChange={handleQuickStatusChange}
          onSelect={setSelectedManuscript}
        />

        <VolumeListSection
          volumes={volumes}
          manuscripts={manuscripts}
          activeVolume={activeVolume}
          onSelectVolume={(volName) => {
            setActiveVolume(volName);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenCreateVolume={() => setVolumeModalOpen(true)}
          onDeleteVolume={handleDeleteVolume}
        />
      </main>

      <VolumeModal
        open={volumeModalOpen}
        volumes={volumes}
        manuscripts={manuscripts}
        onClose={() => setVolumeModalOpen(false)}
        onCreateVolume={handleCreateVolume}
        onDeleteVolume={handleDeleteVolume}
      />

      <ManuscriptFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleCreate}
        onOpenVolumeModal={() => setVolumeModalOpen(true)}
        existingVolumes={existingVolumes}
        defaultVolume={activeVolume ?? undefined}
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
