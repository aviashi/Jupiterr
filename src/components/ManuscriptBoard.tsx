import { useMemo, useState } from 'react';
import {
  ACTIVE_STATUSES,
  ALL_STATUSES,
  STATUS_LABELS,
  type AnyStatus,
  type Manuscript,
  type Volume,
} from '../types/manuscript';
import { AGING_THRESHOLD_DAYS, getAgingDays } from '../lib/summary';
import { AlertTriangle, BookMarked, Columns3, LayoutList, Search } from 'lucide-react';

interface ManuscriptBoardProps {
  manuscripts: Manuscript[];
  volumes?: Volume[];
  hideVolumeFilter?: boolean;
  onStatusChange: (id: string, toStatus: AnyStatus) => Promise<void> | void;
  onSelect: (manuscript: Manuscript) => void;
}

const STATUS_BADGE_STYLES: Record<AnyStatus, string> = {
  submission: 'bg-sky-50 text-sky-800 border-sky-200',
  review: 'bg-amber-50 text-amber-800 border-amber-200',
  production: 'bg-teal-50 text-teal-800 border-teal-200',
  published: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  rejected: 'bg-red-50 text-red-800 border-red-200',
};

export function ManuscriptBoard({
  manuscripts,
  volumes = [],
  hideVolumeFilter = false,
  onStatusChange,
  onSelect,
}: ManuscriptBoardProps) {
  const [query, setQuery] = useState('');
  const [volumeFilter, setVolumeFilter] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('table');
  const [mobileStage, setMobileStage] = useState<AnyStatus | 'ALL'>('submission');

  const volumeOptions = useMemo(() => {
    const set = new Set<string>();
    for (const v of volumes) {
      if (v.name.trim()) set.add(v.name.trim());
    }
    for (const m of manuscripts) {
      if (m.targetVolume?.trim()) {
        set.add(m.targetVolume.trim());
      }
    }
    return Array.from(set).sort();
  }, [manuscripts, volumes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return manuscripts.filter((m) => {
      const matchesQuery =
        !q ||
        m.title.toLowerCase().includes(q) ||
        m.author.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        (m.targetVolume ?? '').toLowerCase().includes(q);

      const matchesVolume =
        volumeFilter === 'ALL' ||
        (volumeFilter === 'UNASSIGNED' ? !m.targetVolume?.trim() : m.targetVolume?.trim() === volumeFilter);

      return matchesQuery && matchesVolume;
    });
  }, [manuscripts, query, volumeFilter]);

  const renderCard = (m: Manuscript) => {
    const agingDays = getAgingDays(m.updatedAt);
    const isStale =
      agingDays !== null &&
      agingDays >= AGING_THRESHOLD_DAYS &&
      (ACTIVE_STATUSES as readonly string[]).includes(m.status);

    return (
      <article
        key={m.id}
        className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs hover:border-slate-300 transition-colors"
      >
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="font-mono font-medium text-slate-600">{m.id}</span>
          {agingDays !== null && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium tabular-nums ${
                isStale ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {isStale && <AlertTriangle className="h-3 w-3" />}
              {agingDays} hari
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelect(m)}
          className="mt-2 text-left w-full group cursor-pointer focus:outline-none"
        >
          <h3 className="font-serif text-base font-semibold text-slate-900 leading-snug group-hover:text-[#0F4C5C] transition-colors">
            {m.title}
          </h3>
          <p className="mt-1 text-xs text-slate-600">{m.author}</p>
        </button>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {m.targetVolume ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700">
              <BookMarked className="h-3 w-3 text-[#0F4C5C]" />
              {m.targetVolume}
            </span>
          ) : (
            <span className="inline-flex items-center rounded-md bg-slate-50 border border-dashed border-slate-300 px-2 py-1 text-xs text-slate-500">
              Belum ada volume
            </span>
          )}
        </div>

        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          <label htmlFor={`status-${m.id}`} className="sr-only">
            Ubah status {m.title}
          </label>
          <select
            id={`status-${m.id}`}
            value={m.status}
            onChange={(e) => onStatusChange(m.id, e.target.value as AnyStatus)}
            className="min-h-[38px] flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-800 focus:border-[#0F4C5C] focus:outline-none"
          >
            {ALL_STATUSES.map((st) => (
              <option key={st} value={st}>
                Status: {STATUS_LABELS[st]}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => onSelect(m)}
            className="min-h-[38px] rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Detail
          </button>
        </div>
      </article>
    );
  };

  return (
    <section className="space-y-4">
      {/* Filter & View Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 sm:p-4 flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari judul, penulis, ID, atau volume..."
            className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0F4C5C] focus:outline-none"
          />
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          {!hideVolumeFilter && (
            <select
              aria-label="Filter target volume"
              value={volumeFilter}
              onChange={(e) => setVolumeFilter(e.target.value)}
              className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-[#0F4C5C] focus:outline-none"
            >
              <option value="ALL">Semua Volume</option>
              <option value="UNASSIGNED">Belum Ditentukan</option>
              {volumeOptions.map((vol) => (
                <option key={vol} value={vol}>
                  {vol}
                </option>
              ))}
            </select>
          )}

          <div className="inline-flex rounded-xl border border-slate-200 p-1 bg-slate-50 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`min-h-[34px] inline-flex items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors cursor-pointer ${
                viewMode === 'kanban' ? 'bg-white text-[#0F4C5C] shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" />
              Kanban
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`min-h-[34px] inline-flex items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors cursor-pointer ${
                viewMode === 'table' ? 'bg-white text-[#0F4C5C] shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" />
              Daftar
            </button>
          </div>
        </div>
      </div>

      {/* Kanban View */}
      {viewMode === 'kanban' ? (
        <div>
          {/* Mobile Stage Tabs */}
          <div className="flex md:hidden gap-2 overflow-x-auto pb-2 mb-2">
            {([...ACTIVE_STATUSES, 'published', 'rejected'] as AnyStatus[]).map((st) => {
              const count = filtered.filter((m) => m.status === st).length;
              const active = mobileStage === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setMobileStage(st)}
                  className={`min-h-[38px] shrink-0 rounded-full px-3.5 text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-[#0F4C5C] text-white border-[#0F4C5C]'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  {STATUS_LABELS[st]} ({count})
                </button>
              );
            })}
          </div>

          {/* Mobile Single-Column Active Stage */}
          <div className="md:hidden space-y-3">
            {filtered.filter((m) => mobileStage === 'ALL' || m.status === mobileStage).length === 0 ? (
              <div className="bg-white border border-dashed border-slate-300 rounded-xl p-6 text-center text-sm text-slate-500">
                Belum ada naskah di tahap {mobileStage === 'ALL' ? 'ini' : STATUS_LABELS[mobileStage]}.
              </div>
            ) : (
              filtered
                .filter((m) => mobileStage === 'ALL' || m.status === mobileStage)
                .map(renderCard)
            )}
          </div>

          {/* Desktop 3-Column Active Pipeline + Keluar Section */}
          <div className="hidden md:grid md:grid-cols-3 gap-4 items-start">
            {ACTIVE_STATUSES.map((stage) => {
              const items = filtered.filter((m) => m.status === stage);
              return (
                <div key={stage} className="bg-slate-100/80 border border-slate-200/80 rounded-2xl p-3.5 space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <h2 className="text-sm font-semibold text-slate-800">{STATUS_LABELS[stage]}</h2>
                    <span className="rounded-full bg-white border border-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700 tabular-nums">
                      {items.length}
                    </span>
                  </div>
                  {items.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-white/60 p-5 text-center text-xs text-slate-500">
                      Kosong
                    </div>
                  ) : (
                    <div className="space-y-3">{items.map(renderCard)}</div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Desktop Outgoing / Terminal Outcomes */}
          {filtered.some((m) => m.status === 'published' || m.status === 'rejected') && (
            <div className="hidden md:block mt-5 bg-white border border-slate-200 rounded-2xl p-4">
              <h2 className="text-sm font-semibold text-slate-800 mb-3">
                Arus Keluar (Terbit &amp; Ditolak)
              </h2>
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                {filtered
                  .filter((m) => m.status === 'published' || m.status === 'rejected')
                  .map(renderCard)}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Table / List View */
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Tidak ada naskah yang cocok dengan filter pencarian.
            </div>
          ) : (
            <>
              {/* Mobile Stacked Cards */}
              <div className="md:hidden divide-y divide-slate-200">
                {filtered.map((m) => (
                  <div key={m.id} className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-slate-500">{m.id}</span>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE_STYLES[m.status]}`}
                      >
                        {STATUS_LABELS[m.status]}
                      </span>
                    </div>
                    <button type="button" onClick={() => onSelect(m)} className="text-left w-full">
                      <h3 className="font-serif text-base font-semibold text-slate-900">{m.title}</h3>
                      <p className="text-xs text-slate-600 mt-0.5">{m.author}</p>
                    </button>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <select
                        aria-label={`Ubah status ${m.title}`}
                        value={m.status}
                        onChange={(e) => onStatusChange(m.id, e.target.value as AnyStatus)}
                        className={`min-h-[38px] flex-1 rounded-lg border px-2.5 text-xs font-medium ${STATUS_BADGE_STYLES[m.status]}`}
                      >
                        {ALL_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => onSelect(m)}
                        className="min-h-[38px] rounded-lg border border-slate-200 px-3 text-xs font-semibold text-[#0F4C5C]"
                      >
                        Detail
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4">ID</th>
                      <th className="py-3 px-4">Judul &amp; Penulis</th>
                      <th className="py-3 px-4">Target Volume</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {filtered.map((m) => (
                      <tr key={m.id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-500 whitespace-nowrap">{m.id}</td>
                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => onSelect(m)}
                            className="text-left font-serif font-semibold text-slate-900 hover:text-[#0F4C5C] cursor-pointer"
                          >
                            {m.title}
                          </button>
                          <div className="text-xs text-slate-500 mt-0.5">{m.author}</div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-700 whitespace-nowrap">
                          {m.targetVolume || <span className="text-slate-400">—</span>}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <select
                            aria-label={`Ubah status ${m.title}`}
                            value={m.status}
                            onChange={(e) => onStatusChange(m.id, e.target.value as AnyStatus)}
                            className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium ${STATUS_BADGE_STYLES[m.status]}`}
                          >
                            {ALL_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {STATUS_LABELS[st]}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onSelect(m)}
                            className="text-xs font-semibold text-[#0F4C5C] hover:underline cursor-pointer"
                          >
                            Detail
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
