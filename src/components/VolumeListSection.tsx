import { useState } from 'react';
import { BookMarked, ExternalLink, Plus, Trash2 } from 'lucide-react';
import type { Manuscript, Volume } from '../types/manuscript';

interface VolumeListSectionProps {
  volumes: Volume[];
  manuscripts: Manuscript[];
  activeVolume: string | null;
  onSelectVolume: (volumeName: string) => void;
  onOpenCreateVolume: () => void;
  onDeleteVolume: (volumeName: string) => Promise<void>;
}

export function VolumeListSection({
  volumes,
  manuscripts,
  activeVolume,
  onSelectVolume,
  onOpenCreateVolume,
  onDeleteVolume,
}: VolumeListSectionProps) {
  const [confirmingName, setConfirmingName] = useState<string | null>(null);
  const [deletingName, setDeletingName] = useState<string | null>(null);

  async function handleConfirmDelete(name: string) {
    setDeletingName(name);
    try {
      await onDeleteVolume(name);
      setConfirmingName(null);
    } finally {
      setDeletingName(null);
    }
  }

  return (
    <section
      aria-label="Daftar Volume Terdaftar"
      className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="font-serif text-lg font-semibold text-slate-900">
            Daftar Volume &amp; Edisi Terbit
          </h2>
          <p className="text-xs text-slate-500">
            Klik volume untuk membuka halaman khusus artikel di volume tersebut, atau hapus volume yang tidak dipakai.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenCreateVolume}
          className="min-h-[40px] self-start sm:self-auto inline-flex items-center gap-1.5 rounded-xl bg-[#0F4C5C] px-3.5 text-xs font-semibold text-white hover:bg-[#0B3B48] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Buat Volume
        </button>
      </div>

      {volumes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center space-y-2">
          <p className="text-sm text-slate-600">
            Belum ada volume yang dibuat. Buat volume terlebih dahulu sebelum menginput artikel.
          </p>
          <button
            type="button"
            onClick={onOpenCreateVolume}
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-[#0F4C5C] px-3 text-xs font-semibold text-[#0F4C5C] hover:bg-teal-50 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Buat Volume Pertama
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {volumes.map((vol) => {
            const count = manuscripts.filter((m) => m.targetVolume === vol.name).length;
            const isActive = activeVolume === vol.name;
            const isConfirming = confirmingName === vol.name;
            const isDeleting = deletingName === vol.name;

            return (
              <article
                key={vol.name}
                className={`rounded-xl border p-4 transition-colors flex flex-col justify-between gap-3 ${
                  isActive
                    ? 'border-[#0F4C5C] bg-teal-50/30 ring-1 ring-[#0F4C5C]'
                    : 'border-slate-200 bg-slate-50/40 hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectVolume(vol.name)}
                      className="text-left group cursor-pointer focus:outline-none"
                    >
                      <div className="flex items-center gap-1.5 font-serif text-base font-semibold text-slate-900 group-hover:text-[#0F4C5C]">
                        <BookMarked className="h-4 w-4 text-[#0F4C5C] shrink-0" />
                        <span>{vol.name}</span>
                      </div>
                    </button>
                    <span className="shrink-0 rounded-full bg-white border border-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700 tabular-nums">
                      {count} naskah
                    </span>
                  </div>
                  {vol.description && (
                    <p className="mt-1 text-xs text-slate-600">{vol.description}</p>
                  )}
                </div>

                {isConfirming ? (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-2.5 space-y-2">
                    <p className="text-[11px] font-medium text-red-900">
                      Hapus volume ini beserta tab sheet-nya di Google Spreadsheet?
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => void handleConfirmDelete(vol.name)}
                        className="flex-1 min-h-[34px] rounded-lg bg-red-600 px-2.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
                      >
                        {isDeleting ? 'Menghapus...' : 'Ya, Hapus'}
                      </button>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => setConfirmingName(null)}
                        className="min-h-[34px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectVolume(vol.name)}
                      className="min-h-[36px] inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F4C5C] hover:underline cursor-pointer"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      {isActive ? 'Sedang Dibuka' : 'Buka Isi Volume'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setConfirmingName(vol.name)}
                      aria-label={`Hapus volume ${vol.name}`}
                      className="min-h-[36px] inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Hapus
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
