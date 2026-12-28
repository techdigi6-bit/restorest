export type ActiveView = 'dashboard' | 'reservations' | 'menu' | 'kitchen';

export enum TableZone {
  MAIN = 'Ruang Utama',
  TERRACE = 'Teras Taman',
  VIP = 'Ruang VIP',
}

export enum TableStatus {
  AVAILABLE = 'Tersedia',
  RESERVED = 'Dipesan',
  OCCUPIED = 'Terisi',
  CLEANING = 'Dibersihkan',
}

export enum ReservationStatus {
  CONFIRMED = 'Terkonfirmasi',
  PENDING = 'Menunggu',
  SEATED = 'Duduk',
  COMPLETED = 'Selesai',
  CANCELLED = 'Dibatalkan',
}

export enum MenuCategory {
  MAIN = 'Hidangan Utama',
  APPETIZER = 'Pembuka',
  DRINK = 'Minuman',
  DESSERT = 'Penutup',
}

export enum KitchenStation {
  GRILL = 'Panggangan',
  WOK = 'Tumis & Kuah',
  COLD = 'Dingin & Pembuka',
  BAR = 'Bar & Minuman',
}

export enum TicketStatus {
  QUEUED = 'Menunggu',
  COOKING = 'Dimasak',
  READY = 'Siap Saji',
  SERVED = 'Selesai',
}

export interface RestaurantTable {
  id: string;
  code: string;
  name: string;
  zone: TableZone;
  capacity: number;
  status: TableStatus;
  currentGuestName?: string;
}

export interface Reservation {
  id: string;
  code: string;
  guestName: string;
  phone: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  partySize: number;
  tableId: string;
  status: ReservationStatus;
  notes?: string;
  createdAt: string;
}

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  station: KitchenStation;
  price: number;
  prepTimeMinutes: number;
  description: string;
  imageUrl?: string;
  available: boolean;
  isFeatured?: boolean;
}

export interface KitchenTicketItem {
  id: string;
  menuItemId: string;
  name: string;
  station: KitchenStation;
  quantity: number;
  note?: string;
  done: boolean;
}

export interface KitchenTicket {
  id: string;
  code: string;
  tableId: string;
  tableCode: string;
  guestName?: string;
  status: TicketStatus;
  items: KitchenTicketItem[];
  createdAt: string; // ISO string
  startedAt?: string;
  readyAt?: string;
  servedAt?: string;
}

export interface RestaurantState {
  tables: RestaurantTable[];
  reservations: Reservation[];
  menuItems: MenuItem[];
  tickets: KitchenTicket[];
}
