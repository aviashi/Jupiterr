import { useState, type FormEvent } from 'react';
import { BookMarked, Plus, Trash2, X } from 'lucide-react';
import { validateVolumeName, type Manuscript, type Volume } from '../types/manuscript';
import type { CreateVolumeInput } from '../lib/api';

interface VolumeModalProps {
  open: boolean;
  volumes: Volume[];
  manuscripts: Manuscript[];
  onClose: () => void;
  onCreateVolume: (input: CreateVolumeInput) => Promise<void>;
  onDeleteVolume: (name: string) => Promise<void>;
}

export function VolumeModal({
  open,
  volumes,
  manuscripts,
  onClose,
  onCreateVolume,
  onDeleteVolume,
}: VolumeModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingName, setDeletingName] = useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const validationError = validateVolumeName(name);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await onCreateVolume({
        name: name.trim(),
        description: description.trim() || undefined,
      });
      setName('');
      setDescription('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal membuat volume.';
      setError(
        msg === 'VOLUME_ALREADY_EXISTS'
          ? 'Volume dengan nama ini sudah ada.'
          : msg
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="volume-modal-title"
    >
      <div className="w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-2xl shadow-xl max-h-[92dvh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div>
            <h2 id="volume-modal-title" className="font-serif text-lg font-semibold text-slate-900">
              Kelola &amp; Buat Volume
            </h2>
            <p className="text-xs text-slate-500">
              Membuat volume otomatis menambahkan tab sheet baru di Google Spreadsheet.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal volume"
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto">
          <form onSubmit={handleSubmit} className="space-y-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
            <h3 className="text-xs font-semibold text-slate-700">Buat Volume Baru</h3>

            {error && (
              <div role="alert" className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="vol-name" className="block text-xs font-medium text-slate-700 mb-1">
                Nama Volume / Edisi <span className="text-red-600">*</span>
              </label>
              <input
                id="vol-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Vol. 6 No. 2 (2027)"
                className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 text-sm focus:border-[#0F4C5C] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="vol-desc" className="block text-xs font-medium text-slate-700 mb-1">
                Keterangan (opsional)
              </label>
              <input
                id="vol-desc"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Contoh: Edisi November 2027"
                className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 text-sm focus:border-[#0F4C5C] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F4C5C] px-4 text-sm font-semibold text-white hover:bg-[#0B3B48] disabled:opacity-60 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              {saving ? 'Membuat Volume & Sheet...' : 'Buat Volume'}
            </button>
          </form>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-700">
              Daftar Volume Terdaftar ({volumes.length})
            </h3>
            {volumes.length === 0 ? (
              <p className="text-xs text-slate-500 rounded-xl border border-dashed border-slate-300 p-4 text-center">
                Belum ada volume dibuat. Buat volume pertama di atas.
              </p>
            ) : (
              <ul className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                {volumes.map((v) => {
                  const count = manuscripts.filter((m) => m.targetVolume === v.name).length;
                  return (
                    <li key={v.name} className="px-3.5 py-2.5 bg-white flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-sm font-medium text-slate-900">
                          <BookMarked className="h-3.5 w-3.5 text-[#0F4C5C] shrink-0" />
                          <span className="truncate">{v.name}</span>
                        </div>
                        {v.description && (
                          <p className="text-xs text-slate-500 truncate mt-0.5">{v.description}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 tabular-nums">
                          {count} naskah
                        </span>
                        <button
                          type="button"
                          disabled={deletingName === v.name}
                          onClick={async () => {
                            setDeletingName(v.name);
                            try {
                              await onDeleteVolume(v.name);
                            } finally {
                              setDeletingName(null);
                            }
                          }}
                          aria-label={`Hapus ${v.name}`}
                          className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
