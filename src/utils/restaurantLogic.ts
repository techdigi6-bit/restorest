import {
  KitchenStation,
  KitchenTicket,
  MenuCategory,
  MenuItem,
  Reservation,
  ReservationStatus,
  RestaurantState,
  RestaurantTable,
  TableStatus,
  TicketStatus,
} from '../types/restaurant';

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `Rp ${safe.toLocaleString('id-ID')}`;
}

export function getElapsedMinutes(createdAtIso: string, nowMs: number = Date.now()): number {
  const created = Date.parse(createdAtIso);
  if (Number.isNaN(created)) return 0;
  return Math.max(0, Math.floor((nowMs - created) / 60_000));
}

export type TicketUrgency = 'normal' | 'warning' | 'overdue';

export function getTicketUrgency(elapsedMinutes: number, status: TicketStatus): TicketUrgency {
  if (status === TicketStatus.SERVED || status === TicketStatus.READY) {
    return 'normal';
  }
  if (elapsedMinutes >= 25) return 'overdue';
  if (elapsedMinutes >= 15) return 'warning';
  return 'normal';
}

export function getNextTicketStatus(current: TicketStatus): TicketStatus | null {
  switch (current) {
    case TicketStatus.QUEUED:
      return TicketStatus.COOKING;
    case TicketStatus.COOKING:
      return TicketStatus.READY;
    case TicketStatus.READY:
      return TicketStatus.SERVED;
    case TicketStatus.SERVED:
      return null;
  }
}

export function getNextTicketActionLabel(current: TicketStatus): string | null {
  switch (current) {
    case TicketStatus.QUEUED:
      return 'Mulai Masak';
    case TicketStatus.COOKING:
      return 'Siap Saji';
    case TicketStatus.READY:
      return 'Selesai Disajikan';
    case TicketStatus.SERVED:
      return null;
  }
}

export function areAllTicketItemsDone(ticket: KitchenTicket): boolean {
  return ticket.items.length > 0 && ticket.items.every((item) => item.done);
}

export interface ReservationDraft {
  guestName: string;
  phone: string;
  date: string;
  time: string;
  partySize: number;
  tableId: string;
  status: ReservationStatus;
  notes?: string;
}

function timeToMinutes(time: string): number {
  const parts = time.split(':');
  if (parts.length !== 2) return NaN;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) return NaN;
  return h * 60 + m;
}

export function validateReservationInput(
  draft: ReservationDraft,
  tables: RestaurantTable[],
  existing: Reservation[],
  editingId?: string
): { valid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};

  if (!draft.guestName.trim()) {
    errors.guestName = 'Nama tamu wajib diisi.';
  }

  const digits = draft.phone.replace(/\D/g, '');
  if (digits.length < 8) {
    errors.phone = 'Nomor telepon minimal 8 digit.';
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date)) {
    errors.date = 'Tanggal reservasi tidak valid.';
  }

  const draftMinutes = timeToMinutes(draft.time);
  if (Number.isNaN(draftMinutes)) {
    errors.time = 'Jam reservasi tidak valid.';
  }

  const selectedTable = tables.find((t) => t.id === draft.tableId);
  if (!selectedTable) {
    errors.tableId = 'Pilih meja yang tersedia.';
  }

  if (!Number.isInteger(draft.partySize) || draft.partySize < 1) {
    errors.partySize = 'Jumlah tamu minimal 1 orang.';
  } else if (selectedTable && draft.partySize > selectedTable.capacity) {
    errors.partySize = `Melebihi kapasitas ${selectedTable.name} (maks. ${selectedTable.capacity} tamu).`;
  }

  // Prevent double booking within 90 minutes on the same table and date
  if (selectedTable && !errors.date && !errors.time && draft.status !== ReservationStatus.CANCELLED) {
    const conflict = existing.find((res) => {
      if (editingId && res.id === editingId) return false;
      if (res.status === ReservationStatus.CANCELLED || res.status === ReservationStatus.COMPLETED) {
        return false;
      }
      if (res.tableId !== draft.tableId || res.date !== draft.date) return false;
      const otherMinutes = timeToMinutes(res.time);
      return Math.abs(otherMinutes - draftMinutes) < 90;
    });
    if (conflict) {
      errors.time = `Bentrok dengan reservasi ${conflict.guestName} pukul ${conflict.time} di ${selectedTable.name}.`;
    }
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export interface MenuItemDraft {
  name: string;
  category: MenuCategory;
  station: KitchenStation;
  price: number;
  prepTimeMinutes: number;
  description: string;
  imageUrl?: string;
  available: boolean;
}

export function validateMenuItemInput(draft: MenuItemDraft): {
  valid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};

  if (!draft.name.trim()) {
    errors.name = 'Nama menu wajib diisi.';
  }
  if (!Number.isFinite(draft.price) || draft.price < 1000) {
    errors.price = 'Harga minimal Rp 1.000.';
  }
  if (!Number.isInteger(draft.prepTimeMinutes) || draft.prepTimeMinutes < 1 || draft.prepTimeMinutes > 120) {
    errors.prepTimeMinutes = 'Waktu saji antara 1 hingga 120 menit.';
  }
  if (!draft.description.trim()) {
    errors.description = 'Deskripsi singkat wajib diisi.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function generateTicketCode(existing: KitchenTicket[]): string {
  const maxNum = existing.reduce((max, t) => {
    const match = t.code.match(/K-(\d+)/);
    const num = match ? Number(match[1]) : 100;
    return num > max ? num : max;
  }, 100);
  return `K-${maxNum + 1}`;
}

export function generateReservationCode(existing: Reservation[]): string {
  const maxNum = existing.reduce((max, r) => {
    const match = r.code.match(/RSV-(\d+)/);
    const num = match ? Number(match[1]) : 200;
    return num > max ? num : max;
  }, 200);
  return `RSV-${maxNum + 1}`;
}

export interface DashboardMetrics {
  occupiedTables: number;
  reservedTables: number;
  totalTables: number;
  todayReservations: number;
  pendingReservations: number;
  activeTickets: number;
  readyTickets: number;
  availableMenu: number;
  totalMenu: number;
  avgPrepMinutes: number;
}

export function computeDashboardMetrics(
  state: RestaurantState,
  todayDate: string
): DashboardMetrics {
  const occupiedTables = state.tables.filter((t) => t.status === TableStatus.OCCUPIED).length;
  const reservedTables = state.tables.filter((t) => t.status === TableStatus.RESERVED).length;
  const todayList = state.reservations.filter(
    (r) => r.date === todayDate && r.status !== ReservationStatus.CANCELLED
  );
  const pendingReservations = todayList.filter(
    (r) => r.status === ReservationStatus.PENDING || r.status === ReservationStatus.CONFIRMED
  ).length;
  const activeTicketsList = state.tickets.filter((t) => t.status !== TicketStatus.SERVED);
  const readyTickets = state.tickets.filter((t) => t.status === TicketStatus.READY).length;
  const availableMenu = state.menuItems.filter((m) => m.available).length;

  const finishedTickets = state.tickets.filter((t) => t.startedAt && (t.readyAt || t.servedAt));
  let avgPrepMinutes = 12;
  if (finishedTickets.length > 0) {
    const totalMs = finishedTickets.reduce((sum, t) => {
      const start = Date.parse(t.startedAt!);
      const end = Date.parse(t.readyAt ?? t.servedAt!);
      if (Number.isNaN(start) || Number.isNaN(end) || end < start) return sum;
      return sum + (end - start);
    }, 0);
    avgPrepMinutes = Math.max(1, Math.round(totalMs / finishedTickets.length / 60_000));
  }

  return {
    occupiedTables,
    reservedTables,
    totalTables: state.tables.length,
    todayReservations: todayList.length,
    pendingReservations,
    activeTickets: activeTicketsList.length,
    readyTickets,
    availableMenu,
    totalMenu: state.menuItems.length,
    avgPrepMinutes,
  };
}

export function filterMenuItems(
  items: MenuItem[],
  query: string,
  category: MenuCategory | 'ALL',
  availability: 'ALL' | 'AVAILABLE' | 'SOLD_OUT'
): MenuItem[] {
  const q = query.trim().toLowerCase();
  return items.filter((item) => {
    if (category !== 'ALL' && item.category !== category) return false;
    if (availability === 'AVAILABLE' && !item.available) return false;
    if (availability === 'SOLD_OUT' && item.available) return false;
    if (q) {
      const haystack = `${item.name} ${item.description} ${item.station} ${item.category}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function filterReservations(
  reservations: Reservation[],
  query: string,
  status: ReservationStatus | 'ALL',
  dateFilter: string | 'ALL'
): Reservation[] {
  const q = query.trim().toLowerCase();
  return reservations
    .filter((res) => {
      if (status !== 'ALL' && res.status !== status) return false;
      if (dateFilter !== 'ALL' && res.date !== dateFilter) return false;
      if (q) {
        const haystack = `${res.guestName} ${res.phone} ${res.code} ${res.notes ?? ''}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      const cmpDate = a.date.localeCompare(b.date);
      if (cmpDate !== 0) return cmpDate;
      return a.time.localeCompare(b.time);
    });
}

export function filterKitchenTickets(
  tickets: KitchenTicket[],
  station: KitchenStation | 'ALL'
): KitchenTicket[] {
  if (station === 'ALL') return tickets;
  return tickets
    .map((ticket) => ({
      ...ticket,
      items: ticket.items.filter((item) => item.station === station),
    }))
    .filter((ticket) => ticket.items.length > 0);
}
