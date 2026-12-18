import { useEffect, useState, type FormEvent } from 'react';
import {
  ALL_STATUSES,
  STATUS_LABELS,
  type AnyStatus,
  type Manuscript,
  type StatusLog,
} from '../types/manuscript';
import { ExternalLink, History, Trash2, X } from 'lucide-react';

interface ManuscriptDetailDrawerProps {
  manuscript: Manuscript | null;
  logs: StatusLog[];
  existingVolumes: string[];
  onClose: () => void;
  onSaveUpdate: (id: string, toStatus: AnyStatus, targetVolume: string, notes: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function ManuscriptDetailDrawer({
  manuscript,
  logs,
  existingVolumes,
  onClose,
  onSaveUpdate,
  onDelete,
}: ManuscriptDetailDrawerProps) {
  const [status, setStatus] = useState<AnyStatus>('submission');
  const [targetVolume, setTargetVolume] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (manuscript) {
      setStatus(manuscript.status);
      setTargetVolume(manuscript.targetVolume ?? '');
      setNotes(manuscript.notes ?? '');
      setConfirmDelete(false);
    }
  }, [manuscript]);

  if (!manuscript) return null;

  const itemLogs = logs.filter((l) => l.manuscriptId === manuscript.id);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!manuscript) return;
    setSaving(true);
    try {
      await onSaveUpdate(manuscript.id, status, targetVolume, notes);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!manuscript) return;
    setDeleting(true);
    try {
      await onDelete(manuscript.id);
      onClose();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-slate-900/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
    >
      <div className="w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-none shadow-2xl max-h-[92dvh] sm:max-h-full flex flex-col">
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-200">
          <div>
            <span className="font-mono text-xs font-medium text-slate-500">{manuscript.id}</span>
            <h2 id="drawer-title" className="font-serif text-lg font-semibold text-slate-900 mt-0.5 leading-snug">
              {manuscript.title}
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              {manuscript.author}
              {manuscript.email ? ` · ${manuscript.email}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail"
            className="h-9 w-9 shrink-0 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-6 overflow-y-auto flex-1">
          {manuscript.driveUrl && (
            <a
              href={manuscript.driveUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-[#0F4C5C] hover:bg-slate-100"
            >
              <ExternalLink className="h-4 w-4" />
              Buka Tautan Naskah
            </a>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="drawer-status" className="block text-sm font-medium text-slate-700 mb-1">
                  Status Naskah
                </label>
                <select
                  id="drawer-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as AnyStatus)}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm focus:border-[#0F4C5C] focus:outline-none"
                >
                  {ALL_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {STATUS_LABELS[st]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="drawer-volume" className="block text-sm font-medium text-slate-700 mb-1">
                  Target Volume Terbit
                </label>
                <select
                  id="drawer-volume"
                  value={targetVolume}
                  onChange={(e) => setTargetVolume(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm focus:border-[#0F4C5C] focus:outline-none"
                >
                  <option value="">— Belum ditentukan —</option>
                  {targetVolume && !existingVolumes.includes(targetVolume) && (
                    <option value={targetVolume}>{targetVolume}</option>
                  )}
                  {existingVolumes.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="drawer-notes" className="block text-sm font-medium text-slate-700 mb-1">
                Catatan Perubahan / Editor
              </label>
              <textarea
                id="drawer-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Tambahkan catatan review, revisi, atau jadwal terbit..."
                className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-[#0F4C5C] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[44px] rounded-xl bg-[#0F4C5C] px-4 text-sm font-semibold text-white hover:bg-[#0B3B48] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Menyimpan Perubahan...' : 'Simpan Perubahan'}
            </button>
          </form>

          <div className="pt-4 border-t border-slate-200">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 mb-3">
              <History className="h-4 w-4 text-[#0F4C5C]" />
              Riwayat Mutasi Status
            </div>

            {itemLogs.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada riwayat mutasi tercatat.</p>
            ) : (
              <ol className="space-y-3 border-l-2 border-slate-200 pl-4">
                {itemLogs.map((log) => (
                  <li key={log.logId} className="text-xs">
                    <div className="font-medium text-slate-900">
                      {log.fromStatus === 'new' ? 'Masuk' : STATUS_LABELS[log.fromStatus]} →{' '}
                      {STATUS_LABELS[log.toStatus]}
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      {new Date(log.timestamp).toLocaleString('id-ID')} · oleh {log.actor}
                    </div>
                    {log.notes && <p className="mt-1 text-slate-700 bg-slate-50 rounded-lg p-2">{log.notes}</p>}
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="pt-4 border-t border-slate-200">
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50/70 px-4 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
                Hapus Naskah dari Database
              </button>
            ) : (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 space-y-3">
                <p className="text-xs text-red-900 font-medium">
                  Hapus permanen naskah ini? Data di Google Spreadsheet dan riwayat mutasinya juga akan ikut terhapus.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => void handleConfirmDelete()}
                    className="flex-1 min-h-[38px] rounded-lg bg-red-600 px-3 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
                  >
                    {deleting ? 'Menghapus...' : 'Ya, Hapus Permanen'}
                  </button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => setConfirmDelete(false)}
                    className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
