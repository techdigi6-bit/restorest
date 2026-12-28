import { FormEvent, useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { Modal } from './Modal';
import { KitchenTicketItem, MenuItem, RestaurantTable } from '../types/restaurant';
import { formatRupiah } from '../utils/restaurantLogic';

interface NewOrderModalProps {
  open: boolean;
  onClose: () => void;
  tables: RestaurantTable[];
  menuItems: MenuItem[];
  defaultTableId?: string;
  onCreateOrder: (payload: {
    tableId: string;
    guestName?: string;
    items: Omit<KitchenTicketItem, 'id' | 'done'>[];
  }) => void;
}

export function NewOrderModal({
  open,
  onClose,
  tables,
  menuItems,
  defaultTableId,
  onCreateOrder,
}: NewOrderModalProps) {
  const [tableId, setTableId] = useState('');
  const [guestName, setGuestName] = useState('');
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState('');

  const availableItems = menuItems.filter((m) => m.available);

  useEffect(() => {
    if (!open) return;
    const initialTable =
      tables.find((t) => t.id === defaultTableId) ?? tables[0];
    setTableId(initialTable?.id ?? '');
    setGuestName(initialTable?.currentGuestName ?? '');
    setQuantities({});
    setNotes({});
    setError('');
  }, [open, defaultTableId, tables]);

  const adjustQty = (id: string, delta: number) => {
    setQuantities((prev) => {
      const next = Math.max(0, (prev[id] ?? 0) + delta);
      if (next === 0) {
        const { [id]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [id]: next };
    });
    setError('');
  };

  const selectedEntries = availableItems
    .map((item) => ({ item, quantity: quantities[item.id] ?? 0 }))
    .filter((entry) => entry.quantity > 0);

  const estimatedTotal = selectedEntries.reduce(
    (sum, entry) => sum + entry.item.price * entry.quantity,
    0
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!tableId) {
      setError('Pilih meja terlebih dahulu.');
      return;
    }
    if (selectedEntries.length === 0) {
      setError('Tambahkan minimal satu menu ke pesanan dapur.');
      return;
    }

    onCreateOrder({
      tableId,
      guestName: guestName.trim() || undefined,
      items: selectedEntries.map(({ item, quantity }) => ({
        menuItemId: item.id,
        name: item.name,
        station: item.station,
        quantity,
        note: notes[item.id]?.trim() || undefined,
      })),
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Buat Pesanan Dapur"
      subtitle="Hanya menu berstatus Tersedia yang dapat dikirim ke antrean dapur."
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="order-table" className="block text-xs font-medium text-ink-secondary mb-1.5">
              Meja Tujuan
            </label>
            <select
              id="order-table"
              value={tableId}
              onChange={(e) => {
                const nextId = e.target.value;
                setTableId(nextId);
                const found = tables.find((t) => t.id === nextId);
                if (found?.currentGuestName) setGuestName(found.currentGuestName);
              }}
              className="w-full h-10 px-3 text-sm bg-canvas border border-line rounded-lg text-ink focus:border-accent focus:outline-none"
            >
              {tables.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.code}) · {t.status}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="order-guest" className="block text-xs font-medium text-ink-secondary mb-1.5">
              Nama Tamu (Opsional)
            </label>
            <input
              id="order-guest"
              type="text"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Walk-in"
              className="w-full h-10 px-3 text-sm bg-canvas border border-line rounded-lg text-ink focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-ink-secondary mb-2">
            Pilih Menu Tersedia ({availableItems.length})
          </p>
          {availableItems.length === 0 ? (
            <div className="p-6 text-center text-sm text-ink-secondary bg-canvas border border-line rounded-lg">
              Semua menu sedang habis. Aktifkan ketersediaan di halaman Manajemen Menu.
            </div>
          ) : (
            <div className="divide-y divide-line border border-line rounded-lg max-h-72 overflow-y-auto">
              {availableItems.map((item) => {
                const qty = quantities[item.id] ?? 0;
                return (
                  <div key={item.id} className="px-4 py-3 bg-surface">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink truncate">{item.name}</p>
                        <p className="text-xs text-ink-muted">
                          <span>{item.station}</span>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{formatRupiah(item.price)}</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => adjustQty(item.id, -1)}
                          disabled={qty === 0}
                          aria-label={`Kurangi ${item.name}`}
                          className="h-8 w-8 flex items-center justify-center rounded-lg border border-line text-ink hover:bg-subtle disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-6 text-center font-mono text-sm font-medium tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustQty(item.id, 1)}
                          aria-label={`Tambah ${item.name}`}
                          className="h-8 w-8 flex items-center justify-center rounded-lg border border-line text-ink hover:bg-subtle cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    {qty > 0 && (
                      <input
                        type="text"
                        value={notes[item.id] ?? ''}
                        onChange={(e) =>
                          setNotes((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        placeholder={`Catatan dapur untuk ${item.name} (mis. pedas sedang)`}
                        aria-label={`Catatan untuk ${item.name}`}
                        className="mt-2.5 w-full h-9 px-3 text-xs bg-canvas border border-line rounded-lg text-ink focus:border-accent focus:outline-none"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {error && <p className="text-xs text-red-700">{error}</p>}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-line">
          <div className="text-sm text-ink-secondary">
            Estimasi total:{' '}
            <span className="font-mono font-semibold text-ink tabular-nums">
              {formatRupiah(estimatedTotal)}
            </span>
          </div>
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-ink-secondary hover:text-ink hover:bg-subtle rounded-lg transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-violet hover:bg-violet-700 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              Kirim ke Dapur
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
