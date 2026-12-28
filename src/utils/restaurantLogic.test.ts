import test from 'node:test';
import assert from 'node:assert/strict';
import {
  areAllTicketItemsDone,
  computeDashboardMetrics,
  filterMenuItems,
  generateReservationCode,
  generateTicketCode,
  getElapsedMinutes,
  getNextTicketStatus,
  getTicketUrgency,
  validateMenuItemInput,
  validateReservationInput,
} from './restaurantLogic';
import {
  KitchenStation,
  MenuCategory,
  ReservationStatus,
  TableStatus,
  TableZone,
  TicketStatus,
} from '../types/restaurant';
import { createSeedState } from '../data/seed';

test('getNextTicketStatus follows queued -> cooking -> ready -> served lifecycle', () => {
  assert.equal(getNextTicketStatus(TicketStatus.QUEUED), TicketStatus.COOKING);
  assert.equal(getNextTicketStatus(TicketStatus.COOKING), TicketStatus.READY);
  assert.equal(getNextTicketStatus(TicketStatus.READY), TicketStatus.SERVED);
  assert.equal(getNextTicketStatus(TicketStatus.SERVED), null);
});

test('getTicketUrgency flags warning at 15m and overdue at 25m only for active kitchen tickets', () => {
  assert.equal(getTicketUrgency(10, TicketStatus.QUEUED), 'normal');
  assert.equal(getTicketUrgency(15, TicketStatus.COOKING), 'warning');
  assert.equal(getTicketUrgency(25, TicketStatus.COOKING), 'overdue');
  assert.equal(getTicketUrgency(40, TicketStatus.READY), 'normal');
  assert.equal(getTicketUrgency(50, TicketStatus.SERVED), 'normal');
});

test('getElapsedMinutes calculates floored positive minutes safely', () => {
  const now = Date.parse('2026-12-27T12:20:00Z');
  assert.equal(getElapsedMinutes('2026-12-27T12:02:30Z', now), 17);
  assert.equal(getElapsedMinutes('2026-12-27T12:25:00Z', now), 0);
  assert.equal(getElapsedMinutes('invalid-date', now), 0);
});

test('validateReservationInput enforces capacity and 90-minute double-booking rule', () => {
  const tables = [
    { id: 't1', code: 'M01', name: 'Meja 01', zone: TableZone.MAIN, capacity: 4, status: TableStatus.AVAILABLE },
  ];
  const existing = [
    {
      id: 'r1',
      code: 'RSV-201',
      guestName: 'Andi',
      phone: '081234567890',
      date: '2026-12-27',
      time: '19:00',
      partySize: 2,
      tableId: 't1',
      status: ReservationStatus.CONFIRMED,
      createdAt: '2026-12-27T10:00:00Z',
    },
  ];

  const overCap = validateReservationInput(
    {
      guestName: 'Budi',
      phone: '081299998888',
      date: '2026-12-27',
      time: '21:00',
      partySize: 6,
      tableId: 't1',
      status: ReservationStatus.CONFIRMED,
    },
    tables,
    existing
  );
  assert.equal(overCap.valid, false);
  assert.ok(overCap.errors.partySize);

  const overlap = validateReservationInput(
    {
      guestName: 'Budi',
      phone: '081299998888',
      date: '2026-12-27',
      time: '19:45',
      partySize: 2,
      tableId: 't1',
      status: ReservationStatus.CONFIRMED,
    },
    tables,
    existing
  );
  assert.equal(overlap.valid, false);
  assert.ok(overlap.errors.time);

  const valid = validateReservationInput(
    {
      guestName: 'Budi',
      phone: '081299998888',
      date: '2026-12-27',
      time: '21:00',
      partySize: 4,
      tableId: 't1',
      status: ReservationStatus.CONFIRMED,
    },
    tables,
    existing
  );
  assert.equal(valid.valid, true);
});

test('validateMenuItemInput rejects invalid prices and prep times', () => {
  const invalid = validateMenuItemInput({
    name: '',
    category: MenuCategory.MAIN,
    station: KitchenStation.GRILL,
    price: 500,
    prepTimeMinutes: 0,
    description: '',
    available: true,
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.price);
  assert.ok(invalid.errors.prepTimeMinutes);
  assert.ok(invalid.errors.description);
});

test('generateTicketCode and generateReservationCode increment highest existing number', () => {
  const state = createSeedState(new Date('2026-12-27T12:00:00Z'));
  assert.equal(generateTicketCode(state.tickets), 'K-108');
  assert.equal(generateReservationCode(state.reservations), 'RSV-207');
});

test('computeDashboardMetrics and filterMenuItems return accurate counts', () => {
  const now = new Date('2026-12-27T12:00:00Z');
  const state = createSeedState(now);
  const metrics = computeDashboardMetrics(state, '2026-12-27');
  assert.equal(metrics.totalTables, 12);
  assert.equal(metrics.occupiedTables, 4);
  assert.equal(metrics.activeTickets, 4);
  assert.equal(metrics.readyTickets, 1);

  const soldOut = filterMenuItems(state.menuItems, '', 'ALL', 'SOLD_OUT');
  assert.equal(soldOut.length, 1);
  assert.equal(soldOut[0].name, 'Wedang Jahe Serai Madu');

  assert.equal(areAllTicketItemsDone(state.tickets.find((t) => t.id === 'k-03')!), true);
  assert.equal(areAllTicketItemsDone(state.tickets.find((t) => t.id === 'k-01')!), false);
});
