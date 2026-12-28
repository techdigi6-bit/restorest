import { useState } from 'react';
import { Plus, Search, Users } from 'lucide-react';
import {
  Reservation,
  ReservationStatus,
  RestaurantTable,
  TableStatus,
  TableZone,
} from '../types/restaurant';
import { filterReservations } from '../utils/restaurantLogic';
import { formatLocalDate } from '../data/seed';
import { Modal } from './Modal';

interface ReservationsViewProps {
  tables: RestaurantTable[];
  reservations: Reservation[];
  onOpenNewReservation: (tableId?: string) => void;
  onEditReservation: (reservation: Reservation) => void;
  onUpdateReservationStatus: (reservationId: string, status: ReservationStatus) => void;
  onDeleteReservation: (reservationId: string) => void;
  onUpdateTableStatus: (tableId: string, status: TableStatus) => void;
  onOpenNewOrderForTable: (tableId: string) => void;
}

const TABLE_STATUS_STYLE: Record<
  TableStatus,
  { card: string; code: string; text: string }
> = {
  [TableStatus.AVAILABLE]: {
    card: 'bg-gradient-to-br from-emerald-50 to-surface border-emerald-200 hover:border-emerald',
    code: 'text-emerald-900',
    text: 'text-emerald',
  },
  [TableStatus.RESERVED]: {
    card: 'bg-gradient-to-br from-amber-50 to-surface border-amber-200 hover:border-amber',
    code: 'text-amber-950',
    text: 'text-amber-700',
  },
  [TableStatus.OCCUPIED]: {
    card: 'bg-gradient-to-br from-blue-50 to-surface border-blue-200 hover:border-cobalt',
    code: 'text-blue-950',
    text: 'text-cobalt',
  },
  [TableStatus.CLEANING]: {
    card: 'bg-gradient-to-br from-slate-100 to-surface border-slate-200 hover:border-slate-400',
    code: 'text-slate-800',
    text: 'text-slate-600',
  },
};

const ZONE_HEADING_COLOR: Record<TableZone, string> = {
  [TableZone.MAIN]: 'text-cobalt',
  [TableZone.TERRACE]: 'text-teal',
  [TableZone.VIP]: 'text-violet',
};

export function ReservationsView({
  tables,
  reservations,
  onOpenNewReservation,
  onEditReservation,
  onUpdateReservationStatus,
  onDeleteReservation,
  onUpdateTableStatus,
  onOpenNewOrderForTable,
}: ReservationsViewProps) {
  const [mode, setMode] = useState<'floor' | 'list'>('floor');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ReservationStatus | 'ALL'>('ALL');
  const [dateFilter, setDateFilter] = useState<'ALL' | 'TODAY'>('ALL');
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);

  const today = formatLocalDate();
  const filteredReservations = filterReservations(
    reservations,
    searchQuery,
    statusFilter,
    dateFilter === 'TODAY' ? today : 'ALL'
  );

  const selectedTable = tables.find((t) => t.id === selectedTableId) ?? null;
  const selectedTableReservations = selectedTable
    ? reservations
        .filter(
          (r) =>
            r.tableId === selectedTable.id &&
            r.status !== ReservationStatus.CANCELLED &&
            r.status !== ReservationStatus.COMPLETED
        )
        .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
    : [];

  const getTableName = (tableId: string) =>
    tables.find((t) => t.id === tableId)?.name ?? '-';

  const countByStatus = (status: TableStatus) =>
    tables.filter((t) => t.status === status).length;

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Tampilan pemesanan meja"
          className="inline-flex items-center gap-1 p-1 bg-subtle rounded-xl self-start"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'floor'}
            onClick={() => setMode('floor')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'floor'
                ? 'bg-teal text-white'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            Denah Meja
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'list'}
            onClick={() => setMode('list')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'list'
                ? 'bg-teal text-white'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            Daftar Reservasi ({reservations.length})
          </button>
        </div>

        {/* Quiet inline table status legend */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-ink-secondary">
          <span>
            Tersedia <strong className="font-mono tabular-nums text-emerald">{countByStatus(TableStatus.AVAILABLE)}</strong>
          </span>
          <span>
            Dipesan <strong className="font-mono tabular-nums text-amber-700">{countByStatus(TableStatus.RESERVED)}</strong>
          </span>
          <span>
            Terisi <strong className="font-mono tabular-nums text-cobalt">{countByStatus(TableStatus.OCCUPIED)}</strong>
          </span>
          <span>
            Dibersihkan <strong className="font-mono tabular-nums text-slate-600">{countByStatus(TableStatus.CLEANING)}</strong>
          </span>
        </div>
      </div>

      {mode === 'floor' ? (
        <div className="space-y-7">
          {Object.values(TableZone).map((zone) => {
            const zoneTables = tables.filter((t) => t.zone === zone);
            return (
              <section key={zone} aria-label={zone}>
                <div className="flex items-baseline justify-between mb-3 pb-2 border-b border-line">
                  <h2 className={`font-display text-sm font-bold ${ZONE_HEADING_COLOR[zone]}`}>
                    {zone}
                  </h2>
                  <span className="text-xs text-ink-muted font-mono tabular-nums">
                    {zoneTables.length} meja
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {zoneTables.map((table) => {
                    const style = TABLE_STATUS_STYLE[table.status];
                    const nextRes = reservations.find(
                      (r) =>
                        r.tableId === table.id &&
                        r.date === today &&
                        (r.status === ReservationStatus.CONFIRMED ||
                          r.status === ReservationStatus.PENDING)
                    );

                    return (
                      <button
                        key={table.id}
                        type="button"
                        onClick={() => setSelectedTableId(table.id)}
                        className={`text-left p-4 rounded-2xl border transition-all hover:shadow-sm cursor-pointer ${style.card}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className={`font-mono text-base font-semibold tabular-nums ${style.code}`}>
                              {table.code}
                            </p>
                            <p className="text-xs font-medium text-ink-secondary">{table.name}</p>
                          </div>
                          <span className="inline-flex items-center gap-1 text-xs font-mono text-ink-muted tabular-nums">
                            <Users className="h-3.5 w-3.5" />
                            {table.capacity}
                          </span>
                        </div>

                        <div className="mt-4 pt-3 border-t border-black/6 flex items-center justify-between gap-2">
                          <span className={`text-xs font-bold ${style.text}`}>
                            {table.status}
                          </span>
                          <span className="text-xs text-ink-secondary truncate max-w-[145px]">
                            {table.currentGuestName
                              ? table.currentGuestName
                              : nextRes
                              ? `${nextRes.time} · ${nextRes.guestName}`
                              : table.status === TableStatus.CLEANING
                              ? 'Sedang dirapikan'
                              : table.status === TableStatus.OCCUPIED
                              ? 'Tamu di meja'
                              : table.status === TableStatus.RESERVED
                              ? 'Sudah dipesan'
                              : 'Siap digunakan'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Search and filters */}
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama tamu, telepon, atau kode..."
                aria-label="Cari reservasi"
                className="w-full h-10 pl-9 pr-3 text-sm bg-surface border border-line rounded-xl text-ink focus:border-teal focus:outline-none"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as ReservationStatus | 'ALL')}
              aria-label="Filter status reservasi"
              className="h-10 pl-3 pr-7 text-sm bg-surface border border-line rounded-xl text-ink focus:border-teal focus:outline-none"
            >
              <option value="ALL">Semua Status</option>
              {Object.values(ReservationStatus).map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as 'ALL' | 'TODAY')}
              aria-label="Filter tanggal reservasi"
              className="h-10 pl-3 pr-7 text-sm bg-surface border border-line rounded-xl text-ink focus:border-teal focus:outline-none"
            >
              <option value="ALL">Semua Tanggal</option>
              <option value="TODAY">Hari Ini</option>
            </select>
          </div>

          <div className="bg-surface border border-line rounded-2xl overflow-x-auto">
            {filteredReservations.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm text-ink-secondary">
                  Tidak ada reservasi yang cocok dengan filter saat ini.
                </p>
                <button
                  type="button"
                  onClick={() => onOpenNewReservation()}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal hover:bg-teal-700 rounded-xl cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tambah Reservasi Baru
                </button>
              </div>
            ) : (
              <table className="w-full text-left border-collapse min-w-[780px]">
                <thead>
                  <tr className="border-b border-line bg-canvas/60 text-xs font-semibold text-ink-muted">
                    <th className="py-3 pl-5 pr-3">Kode</th>
                    <th className="py-3 px-3">Tamu</th>
                    <th className="py-3 px-3">Jadwal</th>
                    <th className="py-3 px-3">Meja & Kapasitas</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 pl-3 pr-5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-sm">
                  {filteredReservations.map((res) => (
                    <tr key={res.id} className="hover:bg-canvas/70 transition-colors">
                      <td className="py-3.5 pl-5 pr-3 font-mono text-xs font-medium tabular-nums text-ink-secondary whitespace-nowrap">
                        {res.code}
                      </td>
                      <td className="py-3.5 px-3">
                        <p className="font-semibold text-ink">{res.guestName}</p>
                        <p className="text-xs text-ink-muted font-mono tabular-nums">
                          {res.phone}
                          {res.notes ? ` · ${res.notes}` : ''}
                        </p>
                      </td>
                      <td className="py-3.5 px-3 font-mono text-xs tabular-nums text-ink whitespace-nowrap">
                        {res.date} · {res.time}
                      </td>
                      <td className="py-3.5 px-3 text-xs font-medium text-ink-secondary whitespace-nowrap">
                        {getTableName(res.tableId)} ·{' '}
                        <span className="font-mono tabular-nums">{res.partySize}</span> tamu
                      </td>
                      <td className="py-3.5 px-3 text-xs whitespace-nowrap">
                        <span
                          className={`font-bold ${
                            res.status === ReservationStatus.SEATED
                              ? 'text-emerald'
                              : res.status === ReservationStatus.CONFIRMED
                              ? 'text-cobalt'
                              : res.status === ReservationStatus.PENDING
                              ? 'text-amber-700'
                              : res.status === ReservationStatus.CANCELLED
                              ? 'text-rose'
                              : 'text-ink-muted'
                          }`}
                        >
                          {res.status}
                        </span>
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {(res.status === ReservationStatus.PENDING ||
                            res.status === ReservationStatus.CONFIRMED) && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateReservationStatus(res.id, ReservationStatus.SEATED)
                              }
                              className="px-3 py-1.5 text-xs font-semibold text-white bg-teal hover:bg-teal-700 rounded-lg cursor-pointer"
                            >
                              Check-In
                            </button>
                          )}
                          {res.status === ReservationStatus.SEATED && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateReservationStatus(res.id, ReservationStatus.COMPLETED)
                              }
                              className="px-3 py-1.5 text-xs font-semibold text-cobalt bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-lg cursor-pointer"
                            >
                              Selesai
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onEditReservation(res)}
                            className="px-2.5 py-1.5 text-xs font-semibold text-ink-secondary hover:text-ink hover:bg-subtle rounded-lg cursor-pointer"
                          >
                            Edit
                          </button>
                          {res.status !== ReservationStatus.CANCELLED &&
                            res.status !== ReservationStatus.COMPLETED && (
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateReservationStatus(res.id, ReservationStatus.CANCELLED)
                                }
                                className="px-2.5 py-1.5 text-xs font-semibold text-rose hover:bg-rose-50 rounded-lg cursor-pointer"
                              >
                                Batalkan
                              </button>
                            )}
                          {res.status === ReservationStatus.CANCELLED && (
                            <button
                              type="button"
                              onClick={() => onDeleteReservation(res.id)}
                              className="px-2.5 py-1.5 text-xs font-semibold text-rose hover:bg-rose-50 rounded-lg cursor-pointer"
                            >
                              Hapus
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Table Detail Modal */}
      <Modal
        open={selectedTable !== null}
        onClose={() => setSelectedTableId(null)}
        title={selectedTable ? `${selectedTable.name} (${selectedTable.code})` : ''}
        subtitle={
          selectedTable
            ? `${selectedTable.zone} · Kapasitas maksimal ${selectedTable.capacity} tamu`
            : undefined
        }
      >
        {selectedTable && (
          <div className="space-y-5">
            <div>
              <p className="text-xs font-semibold text-ink-secondary mb-2">Ubah Status Meja</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {Object.values(TableStatus).map((st) => {
                  const active = selectedTable.status === st;
                  const activeStyle =
                    st === TableStatus.AVAILABLE
                      ? 'bg-emerald text-white border-emerald'
                      : st === TableStatus.RESERVED
                      ? 'bg-amber text-white border-amber'
                      : st === TableStatus.OCCUPIED
                      ? 'bg-cobalt text-white border-cobalt'
                      : 'bg-slate-700 text-white border-slate-700';

                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onUpdateTableStatus(selectedTable.id, st)}
                      className={`px-3 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? activeStyle
                          : 'bg-canvas text-ink border-line hover:border-line-strong'
                      }`}
                    >
                      {st}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-line pt-4">
              <p className="text-xs font-semibold text-ink-secondary mb-2">
                Reservasi Aktif di Meja Ini ({selectedTableReservations.length})
              </p>
              {selectedTableReservations.length === 0 ? (
                <p className="text-sm text-ink-muted py-2">
                  Belum ada reservasi aktif untuk meja ini.
                </p>
              ) : (
                <div className="divide-y divide-line border border-line rounded-xl overflow-hidden">
                  {selectedTableReservations.map((r) => (
                    <div
                      key={r.id}
                      className="px-4 py-3 flex items-center justify-between gap-3 bg-surface"
                    >
                      <div>
                        <p className="text-sm font-semibold text-ink">{r.guestName}</p>
                        <p className="text-xs text-ink-muted font-mono tabular-nums">
                          {r.date} · {r.time} · {r.partySize} tamu · {r.status}
                        </p>
                      </div>
                      {(r.status === ReservationStatus.CONFIRMED ||
                        r.status === ReservationStatus.PENDING) && (
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateReservationStatus(r.id, ReservationStatus.SEATED);
                            setSelectedTableId(null);
                          }}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-teal hover:bg-teal-700 rounded-lg cursor-pointer"
                        >
                          Check-In
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-3 border-t border-line">
              <button
                type="button"
                onClick={() => {
                  const id = selectedTable.id;
                  setSelectedTableId(null);
                  onOpenNewReservation(id);
                }}
                className="flex-1 px-4 py-2.5 text-sm font-semibold border border-teal-200 bg-teal-50 text-teal-800 rounded-xl hover:bg-teal-100 transition-colors cursor-pointer"
              >
                Buat Reservasi Meja Ini
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = selectedTable.id;
                  setSelectedTableId(null);
                  onOpenNewOrderForTable(id);
                }}
                className="flex-1 px-4 py-2.5 text-sm font-semibold text-white bg-violet hover:bg-violet-700 rounded-xl transition-colors cursor-pointer"
              >
                Kirim Pesanan Dapur
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
