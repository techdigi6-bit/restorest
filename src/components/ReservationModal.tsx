import { FormEvent, useEffect, useState } from 'react';
import { Modal } from './Modal';
import { Reservation, ReservationStatus, RestaurantTable } from '../types/restaurant';
import { ReservationDraft, validateReservationInput } from '../utils/restaurantLogic';
import { formatLocalDate } from '../data/seed';

interface ReservationModalProps {
  open: boolean;
  onClose: () => void;
  tables: RestaurantTable[];
  existingReservations: Reservation[];
  editingReservation?: Reservation | null;
  defaultTableId?: string;
  onSave: (draft: ReservationDraft, editingId?: string) => void;
}

export function ReservationModal({
  open,
  onClose,
  tables,
  existingReservations,
  editingReservation,
  defaultTableId,
  onSave,
}: ReservationModalProps) {
  const [guestName, setGuestName] = useState('');
  const [phone, setPhone] = useState('');
  const [date, setDate] = useState(formatLocalDate());
  const [time, setTime] = useState('19:00');
  const [partySize, setPartySize] = useState(2);
  const [tableId, setTableId] = useState('');
  const [status, setStatus] = useState<ReservationStatus>(ReservationStatus.CONFIRMED);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editingReservation) {
      setGuestName(editingReservation.guestName);
      setPhone(editingReservation.phone);
      setDate(editingReservation.date);
      setTime(editingReservation.time);
      setPartySize(editingReservation.partySize);
      setTableId(editingReservation.tableId);
      setStatus(editingReservation.status);
      setNotes(editingReservation.notes ?? '');
    } else {
      const initialTable =
        tables.find((t) => t.id === defaultTableId) ??
        tables.find((t) => t.capacity >= 2) ??
        tables[0];
      setGuestName('');
      setPhone('');
      setDate(formatLocalDate());
      setTime('19:30');
      setPartySize(2);
      setTableId(initialTable?.id ?? '');
      setStatus(ReservationStatus.CONFIRMED);
      setNotes('');
    }
  }, [open, editingReservation, defaultTableId, tables]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const draft: ReservationDraft = {
      guestName: guestName.trim(),
      phone: phone.trim(),
      date,
      time,
      partySize: Number(partySize),
      tableId,
      status,
      notes: notes.trim() || undefined,
    };

    const result = validateReservationInput(draft, tables, existingReservations, editingReservation?.id);
    if (!result.valid) {
      setErrors(result.errors);
      return;
    }

    onSave(draft, editingReservation?.id);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingReservation ? 'Ubah Reservasi Meja' : 'Tambah Reservasi Baru'}
      subtitle="Sistem otomatis memeriksa kapasitas meja dan bentrok jadwal 90 menit."
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="res-name" className="block text-xs font-medium text-ink-secondary mb-1.5">
              Nama Tamu
            </label>
            <input
              id="res-name"
              type="text"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Contoh: Budi Santoso"
              className="w-full h-10 px-3 text-sm bg-canvas border border-line rounded-lg text-ink focus:border-accent focus:outline-none"
            />
            {errors.guestName && <p className="mt-1 text-xs text-red-700">{errors.guestName}</p>}
          </div>

          <div>
            <label htmlFor="res-phone" className="block text-xs font-medium text-ink-secondary mb-1.5">
              Nomor Telepon
            </label>
            <input
              id="res-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="081234567890"
              className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-canvas border border-line rounded-lg text-ink focus:border-accent focus:outline-none"
            />
            {errors.phone && <p className="mt-1 text-xs text-red-700">{errors.phone}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="res-date" className="block text-xs font-medium text-ink-secondary mb-1.5">
              Tanggal
            </label>
            <input
              id="res-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-canvas border border-line rounded-lg text-ink focus:border-accent focus:outline-none"
            />
            {errors.date && <p className="mt-1 text-xs text-red-700">{errors.date}</p>}
          </div>

          <div>
            <label htmlFor="res-time" className="block text-xs font-medium text-ink-secondary mb-1.5">
              Jam Kedatangan
            </label>
            <input
              id="res-time"
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-canvas border border-line rounded-lg text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="res-party" className="block text-xs font-medium text-ink-secondary mb-1.5">
              Jumlah Tamu
            </label>
            <input
              id="res-party"
              type="number"
              min={1}
              max={16}
              value={partySize}
              onChange={(e) => setPartySize(Number(e.target.value))}
              className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-canvas border border-line rounded-lg text-ink focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        {(errors.time || errors.partySize) && (
          <div className="space-y-1">
            {errors.time && <p className="text-xs text-red-700">{errors.time}</p>}
            {errors.partySize && <p className="text-xs text-red-700">{errors.partySize}</p>}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="res-table" className="block text-xs font-medium text-ink-secondary mb-1.5">
              Pilih Meja
            </label>
            <select
              id="res-table"
              value={tableId}
              onChange={(e) => setTableId(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-canvas border border-line rounded-lg text-ink focus:border-accent focus:outline-none"
            >
              {tables.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.code}) · Maks. {t.capacity} · {t.zone}
                </option>
              ))}
            </select>
            {errors.tableId && <p className="mt-1 text-xs text-red-700">{errors.tableId}</p>}
          </div>

          <div>
            <label htmlFor="res-status" className="block text-xs font-medium text-ink-secondary mb-1.5">
              Status Reservasi
            </label>
            <select
              id="res-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as ReservationStatus)}
              className="w-full h-10 px-3 text-sm bg-canvas border border-line rounded-lg text-ink focus:border-accent focus:outline-none"
            >
              {Object.values(ReservationStatus).map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="res-notes" className="block text-xs font-medium text-ink-secondary mb-1.5">
            Catatan Khusus (Opsional)
          </label>
          <textarea
            id="res-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Kursi bayi, dekat jendela, alergi makanan..."
            className="w-full px-3 py-2 text-sm bg-canvas border border-line rounded-lg text-ink focus:border-accent focus:outline-none resize-none"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-line">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-ink-secondary hover:text-ink hover:bg-subtle rounded-lg transition-colors cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            className="px-5 py-2 text-sm font-semibold text-white bg-teal hover:bg-teal-700 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
          >
            {editingReservation ? 'Simpan Perubahan' : 'Simpan Reservasi'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
