import type { DashboardSummary } from '../types/manuscript';
import { ArrowDownLeft, ArrowUpRight, FileText, SearchCheck, Printer } from 'lucide-react';

interface SummaryCardsProps {
  summary: DashboardSummary;
}

export function SummaryCards({ summary }: SummaryCardsProps) {
  const cards = [
    {
      label: 'Masuk Bulan Ini',
      value: summary.totalInThisMonth,
      hint: 'Naskah baru terdaftar',
      borderClass: 'border-l-[#0F4C5C]',
      icon: ArrowDownLeft,
      iconClass: 'text-[#0F4C5C]',
    },
    {
      label: 'Submission',
      value: summary.byStatus.submission,
      hint: 'Pemeriksaan awal',
      borderClass: 'border-l-sky-600',
      icon: FileText,
      iconClass: 'text-sky-700',
    },
    {
      label: 'Review',
      value: summary.byStatus.review,
      hint: 'Proses mitra bestari',
      borderClass: 'border-l-amber-600',
      icon: SearchCheck,
      iconClass: 'text-amber-700',
    },
    {
      label: 'Production',
      value: summary.byStatus.production,
      hint: 'Layout & copyediting',
      borderClass: 'border-l-teal-600',
      icon: Printer,
      iconClass: 'text-teal-700',
    },
    {
      label: 'Keluar / Selesai',
      value: summary.totalOut,
      hint: `${summary.byStatus.published} terbit · ${summary.byStatus.rejected} ditolak`,
      borderClass: 'border-l-emerald-700',
      icon: ArrowUpRight,
      iconClass: 'text-emerald-700',
    },
  ];

  return (
    <section aria-label="Ringkasan arus naskah" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        const spanLast = idx === cards.length - 1 ? 'col-span-2 sm:col-span-1' : '';
        return (
          <div
            key={card.label}
            className={`bg-white border border-slate-200 border-l-4 ${card.borderClass} rounded-xl p-3.5 sm:p-4 shadow-2xs ${spanLast}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-600">{card.label}</span>
              <Icon className={`h-4 w-4 shrink-0 ${card.iconClass}`} />
            </div>
            <p className="mt-1.5 text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums">
              {card.value}
            </p>
            <p className="mt-1 text-xs text-slate-500 truncate">{card.hint}</p>
          </div>
        );
      })}
    </section>
  );
}
