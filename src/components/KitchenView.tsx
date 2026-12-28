import { useState } from 'react';
import { Clock } from 'lucide-react';
import { KitchenStation, KitchenTicket, TicketStatus } from '../types/restaurant';
import {
  filterKitchenTickets,
  getElapsedMinutes,
  getNextTicketActionLabel,
  getTicketUrgency,
} from '../utils/restaurantLogic';

interface KitchenViewProps {
  tickets: KitchenTicket[];
  avgPrepMinutes: number;
  nowMs: number;
  onAdvanceTicket: (ticketId: string) => void;
  onToggleTicketItem: (ticketId: string, itemId: string) => void;
  onDeleteTicket: (ticketId: string) => void;
}

const ACTIVE_COLUMNS: TicketStatus[] = [
  TicketStatus.QUEUED,
  TicketStatus.COOKING,
  TicketStatus.READY,
];

const COLUMN_STYLE: Record<
  TicketStatus,
  { headerBg: string; title: string; count: string; btn: string }
> = {
  [TicketStatus.QUEUED]: {
    headerBg: 'bg-violet-50 border-violet-200',
    title: 'text-violet-800',
    count: 'text-violet-600',
    btn: 'bg-violet hover:bg-violet-700 text-white',
  },
  [TicketStatus.COOKING]: {
    headerBg: 'bg-amber-50 border-amber-200',
    title: 'text-amber-800',
    count: 'text-amber-700',
    btn: 'bg-amber hover:bg-amber-700 text-white',
  },
  [TicketStatus.READY]: {
    headerBg: 'bg-emerald-50 border-emerald-200',
    title: 'text-emerald-800',
    count: 'text-emerald-700',
    btn: 'bg-emerald hover:bg-emerald-700 text-white',
  },
  [TicketStatus.SERVED]: {
    headerBg: 'bg-slate-50 border-slate-200',
    title: 'text-slate-700',
    count: 'text-slate-500',
    btn: 'bg-slate-700 text-white',
  },
};

export function KitchenView({
  tickets,
  avgPrepMinutes,
  nowMs,
  onAdvanceTicket,
  onToggleTicketItem,
  onDeleteTicket,
}: KitchenViewProps) {
  const [station, setStation] = useState<KitchenStation | 'ALL'>('ALL');
  const [tab, setTab] = useState<'active' | 'history'>('active');

  const filtered = filterKitchenTickets(tickets, station);
  const servedTickets = filtered
    .filter((t) => t.status === TicketStatus.SERVED)
    .sort((a, b) => Date.parse(b.servedAt ?? b.createdAt) - Date.parse(a.servedAt ?? a.createdAt));

  const countByStatus = (st: TicketStatus) =>
    filtered.filter((t) => t.status === st).length;

  return (
    <div className="space-y-6">
      {/* Vibrant Kitchen KPI Cards */}
      <section
        aria-label="Ringkasan antrean dapur"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3.5"
      >
        <div className="px-5 py-4 rounded-2xl bg-gradient-to-br from-violet-50 to-surface border border-violet-200/80">
          <p className="text-xs font-semibold text-violet-700">Menunggu</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-ink tabular-nums">
            {countByStatus(TicketStatus.QUEUED)}
          </p>
        </div>
        <div className="px-5 py-4 rounded-2xl bg-gradient-to-br from-amber-50 to-surface border border-amber-200/80">
          <p className="text-xs font-semibold text-amber-700">Dimasak</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-amber-800 tabular-nums">
            {countByStatus(TicketStatus.COOKING)}
          </p>
        </div>
        <div className="px-5 py-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-surface border border-emerald-200/80">
          <p className="text-xs font-semibold text-emerald-700">Siap Saji</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-emerald-800 tabular-nums">
            {countByStatus(TicketStatus.READY)}
          </p>
        </div>
        <div className="px-5 py-4 rounded-2xl bg-gradient-to-br from-blue-50 to-surface border border-blue-200/80">
          <p className="text-xs font-semibold text-blue-700">Rata-rata Waktu Masak</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-ink tabular-nums">
            {avgPrepMinutes} <span className="text-sm font-normal text-ink-muted">mnt</span>
          </p>
        </div>
      </section>

      {/* Station & Mode Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-subtle rounded-xl overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setStation('ALL')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              station === 'ALL'
                ? 'bg-violet text-white'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            Semua Stasiun
          </button>
          {Object.values(KitchenStation).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStation(st)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                station === st
                  ? 'bg-violet text-white'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div
          role="tablist"
          aria-label="Tampilan dapur"
          className="inline-flex items-center gap-1 p-1 bg-subtle rounded-xl self-start"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'active'}
            onClick={() => setTab('active')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'active'
                ? 'bg-surface text-violet border border-line'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            Papan Aktif
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'history'}
            onClick={() => setTab('history')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'history'
                ? 'bg-surface text-violet border border-line'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            Riwayat Selesai ({servedTickets.length})
          </button>
        </div>
      </div>

      {tab === 'active' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          {ACTIVE_COLUMNS.map((colStatus) => {
            const colTickets = filtered
              .filter((t) => t.status === colStatus)
              .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
            const style = COLUMN_STYLE[colStatus];

            return (
              <section
                key={colStatus}
                data-testid={`kitchen-column-${colStatus}`}
                aria-label={`Kolom ${colStatus}`}
                className="space-y-3"
              >
                <div
                  className={`flex items-center justify-between px-4 py-2.5 rounded-xl border ${style.headerBg}`}
                >
                  <h2 className={`font-display text-sm font-bold ${style.title}`}>
                    {colStatus}
                  </h2>
                  <span className={`font-mono text-xs font-semibold tabular-nums ${style.count}`}>
                    {colTickets.length} tiket
                  </span>
                </div>

                {colTickets.length === 0 ? (
                  <div className="p-6 text-center text-xs text-ink-muted bg-surface/60 border border-dashed border-line-strong rounded-2xl">
                    Tidak ada tiket di kolom {colStatus.toLowerCase()}.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {colTickets.map((ticket) => {
                      const elapsed = getElapsedMinutes(ticket.createdAt, nowMs);
                      const urgency = getTicketUrgency(elapsed, ticket.status);
                      const nextLabel = getNextTicketActionLabel(ticket.status);

                      return (
                        <article
                          key={ticket.id}
                          className={`bg-surface border rounded-2xl overflow-hidden ${
                            urgency === 'overdue'
                              ? 'border-rose-300'
                              : urgency === 'warning'
                              ? 'border-amber-300'
                              : 'border-line'
                          }`}
                        >
                          <div className="px-4 py-3 border-b border-line flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-sm font-semibold text-ink tabular-nums">
                                  {ticket.code}
                                </span>
                                <span className="text-ink-muted" aria-hidden="true">·</span>
                                <span className="text-sm font-semibold text-ink">
                                  Meja {ticket.tableCode}
                                </span>
                              </div>
                              {ticket.guestName && (
                                <p className="text-xs text-ink-muted mt-0.5">{ticket.guestName}</p>
                              )}
                            </div>

                            <div className="text-right shrink-0">
                              <span
                                className={`inline-flex items-center gap-1 font-mono text-xs font-semibold tabular-nums ${
                                  urgency === 'overdue'
                                    ? 'text-rose'
                                    : urgency === 'warning'
                                    ? 'text-amber-700'
                                    : 'text-ink-secondary'
                                }`}
                              >
                                <Clock className="h-3.5 w-3.5" />
                                {elapsed} mnt
                              </span>
                              {urgency === 'overdue' && (
                                <p className="text-[11px] font-semibold text-rose mt-0.5">
                                  Terlambat
                                </p>
                              )}
                              {urgency === 'warning' && (
                                <p className="text-[11px] font-semibold text-amber-700 mt-0.5">
                                  Perhatian
                                </p>
                              )}
                            </div>
                          </div>

                          <ul className="divide-y divide-line px-4 py-1">
                            {ticket.items.map((item) => (
                              <li key={item.id} className="py-2.5">
                                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                                  <input
                                    type="checkbox"
                                    checked={item.done}
                                    onChange={() => onToggleTicketItem(ticket.id, item.id)}
                                    className="mt-0.5 h-4 w-4 accent-violet rounded cursor-pointer shrink-0"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <p
                                      className={`text-sm leading-snug ${
                                        item.done ? 'line-through text-ink-muted' : 'text-ink font-semibold'
                                      }`}
                                    >
                                      <span className="font-mono tabular-nums mr-1.5 text-violet">
                                        {item.quantity}x
                                      </span>
                                      {item.name}
                                    </p>
                                    <p className="text-xs text-ink-muted mt-0.5">
                                      {item.station}
                                      {item.note ? ` · ${item.note}` : ''}
                                    </p>
                                  </div>
                                </label>
                              </li>
                            ))}
                          </ul>

                          {nextLabel && (
                            <div className="px-4 py-3 bg-canvas/50 border-t border-line">
                              <button
                                type="button"
                                onClick={() => onAdvanceTicket(ticket.id)}
                                className={`w-full py-2 text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap ${style.btn}`}
                              >
                                {nextLabel}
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
          })}
        </div>
      ) : (
        <div className="bg-surface border border-line rounded-2xl overflow-x-auto">
          {servedTickets.length === 0 ? (
            <div className="p-10 text-center text-sm text-ink-secondary">
              Belum ada pesanan yang selesai disajikan.
            </div>
          ) : (
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="border-b border-line bg-canvas/60 text-xs font-semibold text-ink-muted">
                  <th className="py-3 pl-5 pr-3">Tiket</th>
                  <th className="py-3 px-3">Meja</th>
                  <th className="py-3 px-3">Daftar Pesanan</th>
                  <th className="py-3 px-3 text-right">Status</th>
                  <th className="py-3 pl-3 pr-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-sm">
                {servedTickets.map((t) => (
                  <tr key={t.id} className="hover:bg-canvas/70 transition-colors">
                    <td className="py-3.5 pl-5 pr-3 font-mono text-xs font-semibold tabular-nums text-ink whitespace-nowrap">
                      {t.code}
                    </td>
                    <td className="py-3.5 px-3 text-xs font-medium text-ink whitespace-nowrap">
                      Meja {t.tableCode}
                      {t.guestName ? ` · ${t.guestName}` : ''}
                    </td>
                    <td className="py-3.5 px-3 text-xs text-ink-secondary">
                      {t.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                    </td>
                    <td className="py-3.5 px-3 text-right text-xs font-semibold text-emerald whitespace-nowrap">
                      {t.status}
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onDeleteTicket(t.id)}
                        className="px-2.5 py-1 text-xs font-semibold text-rose hover:bg-rose-50 rounded-lg cursor-pointer"
                      >
                        Hapus
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
