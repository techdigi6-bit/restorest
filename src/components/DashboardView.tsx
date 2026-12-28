import {
  ArrowRight,
  CalendarClock,
  ChefHat,
  UtensilsCrossed,
  Armchair,
} from 'lucide-react';
import {
  ActiveView,
  KitchenTicket,
  MenuItem,
  Reservation,
  ReservationStatus,
  RestaurantTable,
  TicketStatus,
} from '../types/restaurant';
import {
  DashboardMetrics,
  formatRupiah,
  getElapsedMinutes,
  getNextTicketActionLabel,
  getTicketUrgency,
} from '../utils/restaurantLogic';
import { DishImage } from './DishImage';

interface DashboardViewProps {
  metrics: DashboardMetrics;
  todayDate: string;
  tables: RestaurantTable[];
  reservations: Reservation[];
  tickets: KitchenTicket[];
  menuItems: MenuItem[];
  nowMs: number;
  onNavigate: (view: ActiveView) => void;
  onCheckInReservation: (reservationId: string) => void;
  onAdvanceTicket: (ticketId: string) => void;
}

export function DashboardView({
  metrics,
  todayDate,
  tables,
  reservations,
  tickets,
  menuItems,
  nowMs,
  onNavigate,
  onCheckInReservation,
  onAdvanceTicket,
}: DashboardViewProps) {
  const activeTickets = tickets
    .filter((t) => t.status !== TicketStatus.SERVED)
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))
    .slice(0, 4);

  const todayReservations = reservations
    .filter((r) => r.date === todayDate && r.status !== ReservationStatus.CANCELLED)
    .sort((a, b) => a.time.localeCompare(b.time))
    .slice(0, 5);

  const featuredMenu = menuItems.filter((m) => m.imageUrl).slice(0, 3);

  const getTableLabel = (tableId: string) => {
    const t = tables.find((item) => item.id === tableId);
    return t ? t.name : '-';
  };

  return (
    <div className="space-y-8">
      {/* Modern vibrant 4-color KPI cards */}
      <section
        aria-label="Ringkasan operasional hari ini"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        <div className="p-5 rounded-2xl bg-gradient-to-br from-blue-50 via-surface to-surface border border-blue-200/80">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-blue-700">Meja Terisi</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-ink tabular-nums">
                {metrics.occupiedTables}
                <span className="text-base font-normal text-ink-muted">/{metrics.totalTables}</span>
              </p>
            </div>
            <span className="h-10 w-10 rounded-xl bg-cobalt text-white flex items-center justify-center shrink-0">
              <Armchair className="h-5 w-5" strokeWidth={1.9} />
            </span>
          </div>
          <p className="mt-3 text-xs text-ink-secondary">
            {metrics.reservedTables} meja berstatus dipesan
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-gradient-to-br from-teal-50 via-surface to-surface border border-teal-200/80">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-teal-700">Reservasi Hari Ini</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-ink tabular-nums">
                {metrics.todayReservations}
              </p>
            </div>
            <span className="h-10 w-10 rounded-xl bg-teal text-white flex items-center justify-center shrink-0">
              <CalendarClock className="h-5 w-5" strokeWidth={1.9} />
            </span>
          </div>
          <p className="mt-3 text-xs text-ink-secondary">
            {metrics.pendingReservations} menunggu kedatangan
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-gradient-to-br from-violet-50 via-surface to-surface border border-violet-200/80">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-violet-700">Antrean Dapur</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-ink tabular-nums">
                {metrics.activeTickets}
              </p>
            </div>
            <span className="h-10 w-10 rounded-xl bg-violet text-white flex items-center justify-center shrink-0">
              <ChefHat className="h-5 w-5" strokeWidth={1.9} />
            </span>
          </div>
          <p className="mt-3 text-xs text-ink-secondary">
            {metrics.readyTickets} tiket siap disajikan
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-gradient-to-br from-orange-50 via-surface to-surface border border-orange-200/80">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-orange-700">Menu Tersedia</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-ink tabular-nums">
                {metrics.availableMenu}
                <span className="text-base font-normal text-ink-muted">/{metrics.totalMenu}</span>
              </p>
            </div>
            <span className="h-10 w-10 rounded-xl bg-coral text-white flex items-center justify-center shrink-0">
              <UtensilsCrossed className="h-5 w-5" strokeWidth={1.9} />
            </span>
          </div>
          <p className="mt-3 text-xs text-ink-secondary">
            Rata-rata waktu masak {metrics.avgPrepMinutes} mnt
          </p>
        </div>
      </section>

      {/* 2-Column Operational Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Left: Active Kitchen Queue */}
        <section className="xl:col-span-6 bg-surface border border-line rounded-2xl flex flex-col overflow-hidden">
          <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-line bg-violet-50/45">
            <div>
              <h2 className="font-display text-base font-bold text-ink">
                Antrean Dapur Aktif
              </h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                Prioritas berdasarkan waktu tunggu terlama
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('kitchen')}
              className="flex items-center gap-1.5 text-xs font-semibold text-violet hover:text-violet-800 cursor-pointer whitespace-nowrap shrink-0"
            >
              Buka Kitchen
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex-1 divide-y divide-line">
            {activeTickets.length === 0 ? (
              <div className="p-8 text-center text-sm text-ink-secondary">
                Semua pesanan dapur sudah selesai disajikan.
              </div>
            ) : (
              activeTickets.map((ticket) => {
                const elapsed = getElapsedMinutes(ticket.createdAt, nowMs);
                const urgency = getTicketUrgency(elapsed, ticket.status);
                const actionLabel = getNextTicketActionLabel(ticket.status);
                const totalQty = ticket.items.reduce((s, i) => s + i.quantity, 0);

                const actionClass =
                  ticket.status === TicketStatus.READY
                    ? 'bg-emerald text-white hover:bg-emerald-700 border-emerald'
                    : ticket.status === TicketStatus.COOKING
                    ? 'bg-amber-50 text-amber-800 hover:bg-amber-100 border-amber-200'
                    : 'bg-violet-50 text-violet-800 hover:bg-violet-100 border-violet-200';

                return (
                  <div
                    key={ticket.id}
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-canvas/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5">
                        <span className="font-mono text-sm font-semibold text-ink tabular-nums">
                          {ticket.code}
                        </span>
                        <span className="text-ink-muted" aria-hidden="true">·</span>
                        <span className="text-sm font-semibold text-ink">
                          Meja {ticket.tableCode}
                        </span>
                        <span className="text-ink-muted" aria-hidden="true">·</span>
                        <span
                          className={`text-xs font-semibold ${
                            ticket.status === TicketStatus.READY
                              ? 'text-emerald'
                              : ticket.status === TicketStatus.COOKING
                              ? 'text-amber'
                              : 'text-violet'
                          }`}
                        >
                          {ticket.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-ink-secondary truncate">
                        <span className="font-mono tabular-nums">{totalQty}</span> item
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span
                          className={`font-mono tabular-nums ${
                            urgency === 'overdue'
                              ? 'text-rose font-semibold'
                              : urgency === 'warning'
                              ? 'text-amber font-semibold'
                              : ''
                          }`}
                        >
                          {elapsed} mnt
                        </span>
                        {urgency === 'overdue' && (
                          <span className="ml-1.5 text-rose font-semibold">Terlambat</span>
                        )}
                        {urgency === 'warning' && (
                          <span className="ml-1.5 text-amber font-semibold">Perhatian</span>
                        )}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{ticket.items.map((i) => i.name).join(', ')}</span>
                      </p>
                    </div>

                    {actionLabel && (
                      <button
                        type="button"
                        onClick={() => onAdvanceTicket(ticket.id)}
                        className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center ${actionClass}`}
                      >
                        {actionLabel}
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Right: Today's Reservations */}
        <section className="xl:col-span-6 bg-surface border border-line rounded-2xl flex flex-col overflow-hidden">
          <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-line bg-teal-50/45">
            <div>
              <h2 className="font-display text-base font-bold text-ink">
                Jadwal Reservasi Hari Ini
              </h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                Tamu terkonfirmasi dan menunggu kedatangan
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reservations')}
              className="flex items-center gap-1.5 text-xs font-semibold text-teal hover:text-teal-800 cursor-pointer whitespace-nowrap shrink-0"
            >
              Kelola Meja
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex-1 overflow-x-auto">
            {todayReservations.length === 0 ? (
              <div className="p-8 text-center text-sm text-ink-secondary">
                Belum ada jadwal reservasi untuk hari ini.
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-line text-xs font-semibold text-ink-muted">
                    <th className="py-3 pl-6 pr-3">Jam</th>
                    <th className="py-3 px-3">Tamu</th>
                    <th className="py-3 px-3">Meja</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 pl-3 pr-6 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-sm">
                  {todayReservations.map((res) => {
                    const canCheckIn =
                      res.status === ReservationStatus.CONFIRMED ||
                      res.status === ReservationStatus.PENDING;
                    return (
                      <tr key={res.id} className="hover:bg-canvas/70 transition-colors">
                        <td className="py-3.5 pl-6 pr-3 font-mono text-xs font-medium tabular-nums text-ink whitespace-nowrap">
                          {res.time}
                        </td>
                        <td className="py-3.5 px-3">
                          <p className="font-semibold text-ink whitespace-nowrap">{res.guestName}</p>
                          <p className="text-xs text-ink-muted font-mono tabular-nums">
                            {res.partySize} tamu
                          </p>
                        </td>
                        <td className="py-3.5 px-3 text-xs font-medium text-ink-secondary whitespace-nowrap">
                          {getTableLabel(res.tableId)}
                        </td>
                        <td className="py-3.5 px-3 text-xs whitespace-nowrap">
                          <span
                            className={`font-semibold ${
                              res.status === ReservationStatus.SEATED
                                ? 'text-emerald'
                                : res.status === ReservationStatus.PENDING
                                ? 'text-amber'
                                : 'text-cobalt'
                            }`}
                          >
                            {res.status}
                          </span>
                        </td>
                        <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                          {canCheckIn ? (
                            <button
                              type="button"
                              onClick={() => onCheckInReservation(res.id)}
                              className="px-3.5 py-1.5 text-xs font-semibold rounded-xl bg-teal-50 text-teal-800 border border-teal-200 hover:bg-teal hover:text-white hover:border-teal transition-colors cursor-pointer"
                            >
                              Check-In
                            </button>
                          ) : (
                            <span className="text-xs text-ink-muted">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </div>

      {/* Featured Menu Showcase */}
      <section aria-label="Menu unggulan">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="font-display text-lg font-bold text-ink">
            Hidangan Andalan Hari Ini
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('menu')}
            className="flex items-center gap-1.5 text-xs font-semibold text-coral hover:text-orange-700 cursor-pointer whitespace-nowrap"
          >
            Lihat Semua Menu
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {featuredMenu.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate('menu')}
              className="group text-left bg-surface border border-line rounded-2xl overflow-hidden hover:border-orange-300 hover:shadow-md hover:shadow-orange-900/5 transition-all cursor-pointer"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-subtle">
                <DishImage
                  src={item.imageUrl}
                  alt={item.name}
                  category={item.category}
                  className="w-full h-full group-hover:scale-[1.03] transition-transform duration-300"
                />
              </div>
              <div className="p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-display text-sm font-bold text-ink truncate">
                    {item.name}
                  </h3>
                  <span className="font-mono text-xs font-semibold text-coral tabular-nums shrink-0">
                    {formatRupiah(item.price)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-ink-muted whitespace-nowrap truncate">
                  <span>{item.station}</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{item.prepTimeMinutes} mnt</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span className={item.available ? 'text-emerald font-semibold' : 'text-rose font-semibold'}>
                    {item.available ? 'Tersedia' : 'Habis'}
                  </span>
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
