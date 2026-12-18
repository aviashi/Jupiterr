import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { CreateManuscriptInput } from '../lib/api';

interface ManuscriptFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateManuscriptInput) => Promise<void>;
  onOpenVolumeModal: () => void;
  existingVolumes: string[];
  defaultVolume?: string;
}

export function ManuscriptFormModal({
  open,
  onClose,
  onSubmit,
  onOpenVolumeModal,
  existingVolumes,
  defaultVolume = '',
}: ManuscriptFormModalProps) {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [email, setEmail] = useState('');
  const [targetVolume, setTargetVolume] = useState(defaultVolume);
  const [driveUrl, setDriveUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setTargetVolume(defaultVolume || existingVolumes[0] || '');
    }
  }, [open, defaultVolume, existingVolumes]);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || !author.trim() || !targetVolume.trim()) return;
    setSaving(true);
    try {
      await onSubmit({
        title: title.trim(),
        author: author.trim(),
        email: email.trim() || undefined,
        targetVolume: targetVolume.trim(),
        driveUrl: driveUrl.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      setTitle('');
      setAuthor('');
      setEmail('');
      setTargetVolume(defaultVolume || existingVolumes[0] || '');
      setDriveUrl('');
      setNotes('');
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div className="w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-2xl shadow-xl max-h-[92dvh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div>
            <h2 id="modal-title" className="font-serif text-lg font-semibold text-slate-900">
              Catat Naskah Masuk
            </h2>
            <p className="text-xs text-slate-500">Naskah baru otomatis masuk ke tahap Submission.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form"
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          <div>
            <label htmlFor="ms-title" className="block text-sm font-medium text-slate-700 mb-1">
              Judul Artikel <span className="text-red-600">*</span>
            </label>
            <input
              id="ms-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Analisis Kebijakan Energi Terbarukan"
              className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 text-sm focus:border-[#0F4C5C] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ms-author" className="block text-sm font-medium text-slate-700 mb-1">
                Nama Penulis <span className="text-red-600">*</span>
              </label>
              <input
                id="ms-author"
                type="text"
                required
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Contoh: Dr. Rina Kusumawati"
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 text-sm focus:border-[#0F4C5C] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ms-email" className="block text-sm font-medium text-slate-700 mb-1">
                Email Korespondensi
              </label>
              <input
                id="ms-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="penulis@kampus.ac.id"
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 text-sm focus:border-[#0F4C5C] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ms-volume" className="block text-sm font-medium text-slate-700 mb-1">
                Target Volume Terbit <span className="text-red-600">*</span>
              </label>
              <select
                id="ms-volume"
                required
                value={targetVolume}
                onChange={(e) => setTargetVolume(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm focus:border-[#0F4C5C] focus:outline-none"
              >
                <option value="" disabled>
                  Pilih volume terbit...
                </option>
                {existingVolumes.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
              {existingVolumes.length === 0 && (
                <div className="mt-1.5 flex items-center justify-between gap-2 rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-[11px] text-amber-800">
                  <span>Belum ada volume dibuat.</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenVolumeModal();
                    }}
                    className="font-semibold text-[#0F4C5C] underline cursor-pointer"
                  >
                    Buat Volume Dulu
                  </button>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="ms-drive" className="block text-sm font-medium text-slate-700 mb-1">
                Tautan Naskah (Drive / OJS)
              </label>
              <input
                id="ms-drive"
                type="url"
                value={driveUrl}
                onChange={(e) => setDriveUrl(e.target.value)}
                placeholder="https://drive.google.com/..."
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 text-sm focus:border-[#0F4C5C] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ms-notes" className="block text-sm font-medium text-slate-700 mb-1">
              Catatan Awal Editor
            </label>
            <textarea
              id="ms-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Catatan kelengkapan template, bidang ilmu, dll."
              className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-[#0F4C5C] focus:outline-none"
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] rounded-xl bg-[#0F4C5C] px-5 text-sm font-semibold text-white hover:bg-[#0B3B48] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Menyimpan...' : 'Simpan Naskah'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
