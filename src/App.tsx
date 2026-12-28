import { useEffect, useMemo, useState } from 'react';
import { Menu, Plus } from 'lucide-react';
import {
  ActiveView,
  KitchenTicket,
  KitchenTicketItem,
  MenuItem,
  Reservation,
  ReservationStatus,
  RestaurantState,
  TableStatus,
  TicketStatus,
} from './types/restaurant';
import { createSeedState, formatLocalDate } from './data/seed';
import {
  MenuItemDraft,
  ReservationDraft,
  computeDashboardMetrics,
  generateReservationCode,
  generateTicketCode,
  getNextTicketStatus,
} from './utils/restaurantLogic';
import { loadRestaurantState, saveRestaurantState } from './utils/storage';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { ReservationsView } from './components/ReservationsView';
import { MenuView } from './components/MenuView';
import { KitchenView } from './components/KitchenView';
import { ReservationModal } from './components/ReservationModal';
import { MenuModal } from './components/MenuModal';
import { NewOrderModal } from './components/NewOrderModal';

const VIEW_META: Record<
  ActiveView,
  { title: string; subtitle: string; ctaLabel: string; ctaClass: string; crumbAccent: string }
> = {
  dashboard: {
    title: 'Ringkasan Operasional',
    subtitle: 'Pantau ketersediaan meja, jadwal tamu, dan antrean dapur hari ini.',
    ctaLabel: 'Buat Pesanan',
    ctaClass: 'bg-cobalt hover:bg-blue-700',
    crumbAccent: 'text-cobalt',
  },
  reservations: {
    title: 'Pemesanan Meja',
    subtitle: 'Kelola denah ruang makan, status meja, dan jadwal reservasi tamu.',
    ctaLabel: 'Tambah Reservasi',
    ctaClass: 'bg-teal hover:bg-teal-700',
    crumbAccent: 'text-teal',
  },
  menu: {
    title: 'Manajemen Menu',
    subtitle: 'Atur katalog hidangan, harga jual, stasiun dapur, dan ketersediaan stok.',
    ctaLabel: 'Tambah Menu',
    ctaClass: 'bg-coral hover:bg-orange-700',
    crumbAccent: 'text-coral',
  },
  kitchen: {
    title: 'Manajemen Kitchen',
    subtitle: 'Lacak antrean memasak per stasiun dari pesanan masuk hingga siap saji.',
    ctaLabel: 'Buat Pesanan',
    ctaClass: 'bg-violet hover:bg-violet-700',
    crumbAccent: 'text-violet',
  },
};

export default function App() {
  const [state, setState] = useState<RestaurantState>(() => loadRestaurantState());
  const [activeView, setActiveView] = useState<ActiveView>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [toast, setToast] = useState<string | null>(null);

  // Modals
  const [reservationModalOpen, setReservationModalOpen] = useState(false);
  const [editingReservation, setEditingReservation] = useState<Reservation | null>(null);
  const [reservationDefaultTableId, setReservationDefaultTableId] = useState<string | undefined>();

  const [menuModalOpen, setMenuModalOpen] = useState(false);
  const [editingMenuItem, setEditingMenuItem] = useState<MenuItem | null>(null);

  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [orderDefaultTableId, setOrderDefaultTableId] = useState<string | undefined>();

  useEffect(() => {
    saveRestaurantState(state);
  }, [state]);

  // Refresh elapsed kitchen timers every 30s
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  // Auto-dismiss transient toast feedback
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const todayDate = useMemo(() => formatLocalDate(new Date(nowMs)), [nowMs]);
  const metrics = useMemo(() => computeDashboardMetrics(state, todayDate), [state, todayDate]);

  const showToast = (msg: string) => setToast(msg);

  const handlePrimaryAction = () => {
    if (activeView === 'reservations') {
      setEditingReservation(null);
      setReservationDefaultTableId(undefined);
      setReservationModalOpen(true);
    } else if (activeView === 'menu') {
      setEditingMenuItem(null);
      setMenuModalOpen(true);
    } else {
      setOrderDefaultTableId(undefined);
      setOrderModalOpen(true);
    }
  };

  // --- Reservation & Table Handlers ---
  const handleSaveReservation = (draft: ReservationDraft, editingId?: string) => {
    setState((prev) => {
      if (editingId) {
        const updatedReservations = prev.reservations.map((r) =>
          r.id === editingId ? { ...r, ...draft } : r
        );
        return { ...prev, reservations: updatedReservations };
      }

      const newRes: Reservation = {
        id: `r-${Date.now()}`,
        code: generateReservationCode(prev.reservations),
        ...draft,
        createdAt: new Date().toISOString(),
      };

      const shouldReserveTable =
        draft.date === todayDate &&
        (draft.status === ReservationStatus.CONFIRMED || draft.status === ReservationStatus.PENDING);

      const updatedTables = prev.tables.map((t) => {
        if (t.id !== draft.tableId) return t;
        if (draft.status === ReservationStatus.SEATED) {
          return { ...t, status: TableStatus.OCCUPIED, currentGuestName: draft.guestName };
        }
        if (shouldReserveTable && t.status === TableStatus.AVAILABLE) {
          return { ...t, status: TableStatus.RESERVED, currentGuestName: draft.guestName };
        }
        return t;
      });

      return {
        ...prev,
        tables: updatedTables,
        reservations: [newRes, ...prev.reservations],
      };
    });
    showToast(editingId ? 'Perubahan reservasi disimpan.' : 'Reservasi baru berhasil ditambahkan.');
  };

  const handleUpdateReservationStatus = (reservationId: string, nextStatus: ReservationStatus) => {
    setState((prev) => {
      const target = prev.reservations.find((r) => r.id === reservationId);
      if (!target) return prev;

      const updatedReservations = prev.reservations.map((r) =>
        r.id === reservationId ? { ...r, status: nextStatus } : r
      );

      const updatedTables = prev.tables.map((t) => {
        if (t.id !== target.tableId) return t;
        if (nextStatus === ReservationStatus.SEATED) {
          return { ...t, status: TableStatus.OCCUPIED, currentGuestName: target.guestName };
        }
        if (nextStatus === ReservationStatus.COMPLETED) {
          return { ...t, status: TableStatus.CLEANING, currentGuestName: undefined };
        }
        if (
          nextStatus === ReservationStatus.CANCELLED &&
          t.currentGuestName === target.guestName
        ) {
          return { ...t, status: TableStatus.AVAILABLE, currentGuestName: undefined };
        }
        return t;
      });

      return { ...prev, reservations: updatedReservations, tables: updatedTables };
    });
    showToast(`Status reservasi diperbarui ke ${nextStatus}.`);
  };

  const handleDeleteReservation = (reservationId: string) => {
    setState((prev) => ({
      ...prev,
      reservations: prev.reservations.filter((r) => r.id !== reservationId),
    }));
    showToast('Data reservasi dihapus.');
  };

  const handleUpdateTableStatus = (tableId: string, status: TableStatus) => {
    setState((prev) => ({
      ...prev,
      tables: prev.tables.map((t) =>
        t.id === tableId
          ? {
              ...t,
              status,
              currentGuestName:
                status === TableStatus.AVAILABLE || status === TableStatus.CLEANING
                  ? undefined
                  : t.currentGuestName,
            }
          : t
      ),
    }));
    showToast(`Status meja diperbarui ke ${status}.`);
  };

  // --- Menu Handlers ---
  const handleSaveMenuItem = (draft: MenuItemDraft, editingId?: string) => {
    setState((prev) => {
      if (editingId) {
        return {
          ...prev,
          menuItems: prev.menuItems.map((m) => (m.id === editingId ? { ...m, ...draft } : m)),
        };
      }
      const newItem: MenuItem = {
        id: `m-${Date.now()}`,
        ...draft,
      };
      return { ...prev, menuItems: [newItem, ...prev.menuItems] };
    });
    showToast(editingId ? 'Data menu berhasil diperbarui.' : 'Menu baru berhasil ditambahkan.');
  };

  const handleToggleMenuAvailability = (id: string) => {
    setState((prev) => ({
      ...prev,
      menuItems: prev.menuItems.map((m) =>
        m.id === id ? { ...m, available: !m.available } : m
      ),
    }));
  };

  const handleDeleteMenuItem = (id: string) => {
    setState((prev) => ({
      ...prev,
      menuItems: prev.menuItems.filter((m) => m.id !== id),
    }));
    showToast('Menu dihapus dari daftar.');
  };

  // --- Kitchen Handlers ---
  const handleCreateKitchenOrder = (payload: {
    tableId: string;
    guestName?: string;
    items: Omit<KitchenTicketItem, 'id' | 'done'>[];
  }) => {
    const table = state.tables.find((t) => t.id === payload.tableId);
    if (!table) return;

    const newTicket: KitchenTicket = {
      id: `k-${Date.now()}`,
      code: generateTicketCode(state.tickets),
      tableId: table.id,
      tableCode: table.code,
      guestName: payload.guestName || table.currentGuestName,
      status: TicketStatus.QUEUED,
      createdAt: new Date().toISOString(),
      items: payload.items.map((item, idx) => ({
        ...item,
        id: `ki-${Date.now()}-${idx}`,
        done: false,
      })),
    };

    setState((prev) => ({
      ...prev,
      tickets: [newTicket, ...prev.tickets],
      tables: prev.tables.map((t) =>
        t.id === table.id && t.status === TableStatus.AVAILABLE
          ? {
              ...t,
              status: TableStatus.OCCUPIED,
              currentGuestName: payload.guestName || 'Tamu Walk-in',
            }
          : t
      ),
    }));
    setActiveView('kitchen');
    showToast(`Pesanan ${newTicket.code} dikirim ke antrean dapur.`);
  };

  const handleAdvanceTicket = (ticketId: string) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) => {
        if (t.id !== ticketId) return t;
        const next = getNextTicketStatus(t.status);
        if (!next) return t;
        return {
          ...t,
          status: next,
          startedAt: next === TicketStatus.COOKING ? nowIso : t.startedAt,
          readyAt: next === TicketStatus.READY ? nowIso : t.readyAt,
          servedAt: next === TicketStatus.SERVED ? nowIso : t.servedAt,
          items:
            next === TicketStatus.READY || next === TicketStatus.SERVED
              ? t.items.map((item) => ({ ...item, done: true }))
              : t.items,
        };
      }),
    }));
  };

  const handleToggleTicketItem = (ticketId: string, itemId: string) => {
    setState((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              items: t.items.map((item) =>
                item.id === itemId ? { ...item, done: !item.done } : item
              ),
            }
          : t
      ),
    }));
  };

  const handleDeleteTicket = (ticketId: string) => {
    setState((prev) => ({
      ...prev,
      tickets: prev.tickets.filter((t) => t.id !== ticketId),
    }));
    showToast('Riwayat tiket dihapus.');
  };

  const handleResetDemo = () => {
    const fresh = createSeedState();
    setState(fresh);
    setNowMs(Date.now());
    showToast('Data contoh berhasil dimuat ulang.');
  };

  const meta = VIEW_META[activeView];

  return (
    <div className="min-h-screen flex bg-canvas text-ink">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        counts={{
          reservations: metrics.todayReservations,
          menu: metrics.totalMenu,
          activeTickets: metrics.activeTickets,
        }}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        onResetDemo={handleResetDemo}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean single-line top bar */}
        <header className="sticky top-0 z-30 h-16 bg-surface/95 backdrop-blur-xs border-b border-line px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 -ml-2 rounded-lg text-ink hover:bg-subtle cursor-pointer shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className={`hidden sm:inline font-semibold whitespace-nowrap ${meta.crumbAccent}`}>
                Saji Rasa
              </span>
              <span className="hidden sm:inline text-ink-muted" aria-hidden="true">/</span>
              <h1 className="font-display font-bold text-ink truncate whitespace-nowrap">
                {meta.title}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={handlePrimaryAction}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 ${meta.ctaClass}`}
          >
            <Plus className="h-4 w-4" />
            <span>{meta.ctaLabel}</span>
          </button>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 max-w-[1380px] w-full mx-auto">
          <p className="text-sm text-ink-secondary mb-6">{meta.subtitle}</p>

          {activeView === 'dashboard' && (
            <DashboardView
              metrics={metrics}
              todayDate={todayDate}
              tables={state.tables}
              reservations={state.reservations}
              tickets={state.tickets}
              menuItems={state.menuItems}
              nowMs={nowMs}
              onNavigate={setActiveView}
              onCheckInReservation={(id) =>
                handleUpdateReservationStatus(id, ReservationStatus.SEATED)
              }
              onAdvanceTicket={handleAdvanceTicket}
            />
          )}

          {activeView === 'reservations' && (
            <ReservationsView
              tables={state.tables}
              reservations={state.reservations}
              onOpenNewReservation={(tableId) => {
                setEditingReservation(null);
                setReservationDefaultTableId(tableId);
                setReservationModalOpen(true);
              }}
              onEditReservation={(res) => {
                setEditingReservation(res);
                setReservationDefaultTableId(undefined);
                setReservationModalOpen(true);
              }}
              onUpdateReservationStatus={handleUpdateReservationStatus}
              onDeleteReservation={handleDeleteReservation}
              onUpdateTableStatus={handleUpdateTableStatus}
              onOpenNewOrderForTable={(tableId) => {
                setOrderDefaultTableId(tableId);
                setOrderModalOpen(true);
              }}
            />
          )}

          {activeView === 'menu' && (
            <MenuView
              menuItems={state.menuItems}
              onOpenNewMenu={() => {
                setEditingMenuItem(null);
                setMenuModalOpen(true);
              }}
              onEditMenu={(item) => {
                setEditingMenuItem(item);
                setMenuModalOpen(true);
              }}
              onDeleteMenu={handleDeleteMenuItem}
              onToggleAvailability={handleToggleMenuAvailability}
            />
          )}

          {activeView === 'kitchen' && (
            <KitchenView
              tickets={state.tickets}
              avgPrepMinutes={metrics.avgPrepMinutes}
              nowMs={nowMs}
              onAdvanceTicket={handleAdvanceTicket}
              onToggleTicketItem={handleToggleTicketItem}
              onDeleteTicket={handleDeleteTicket}
            />
          )}
        </main>
      </div>

      {/* Transient non-blocking confirmation toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 bg-ink text-white text-sm font-medium rounded-lg"
        >
          {toast}
        </div>
      )}

      {/* Modals */}
      <ReservationModal
        open={reservationModalOpen}
        onClose={() => setReservationModalOpen(false)}
        tables={state.tables}
        existingReservations={state.reservations}
        editingReservation={editingReservation}
        defaultTableId={reservationDefaultTableId}
        onSave={handleSaveReservation}
      />

      <MenuModal
        open={menuModalOpen}
        onClose={() => setMenuModalOpen(false)}
        editingItem={editingMenuItem}
        onSave={handleSaveMenuItem}
      />

      <NewOrderModal
        open={orderModalOpen}
        onClose={() => setOrderModalOpen(false)}
        tables={state.tables}
        menuItems={state.menuItems}
        defaultTableId={orderDefaultTableId}
        onCreateOrder={handleCreateKitchenOrder}
      />
    </div>
  );
}
