import { FormEvent, useEffect, useState } from 'react';
import { Modal } from './Modal';
import { IMAGE_PRESETS } from '../data/seed';
import { KitchenStation, MenuCategory, MenuItem } from '../types/restaurant';
import { MenuItemDraft, validateMenuItemInput } from '../utils/restaurantLogic';

interface MenuModalProps {
  open: boolean;
  onClose: () => void;
  editingItem?: MenuItem | null;
  onSave: (draft: MenuItemDraft, editingId?: string) => void;
}

export function MenuModal({ open, onClose, editingItem, onSave }: MenuModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<MenuCategory>(MenuCategory.MAIN);
  const [station, setStation] = useState<KitchenStation>(KitchenStation.WOK);
  const [price, setPrice] = useState('55000');
  const [prepTimeMinutes, setPrepTimeMinutes] = useState('12');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [available, setAvailable] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editingItem) {
      setName(editingItem.name);
      setCategory(editingItem.category);
      setStation(editingItem.station);
      setPrice(String(editingItem.price));
      setPrepTimeMinutes(String(editingItem.prepTimeMinutes));
      setDescription(editingItem.description);
      setImageUrl(editingItem.imageUrl ?? '');
      setAvailable(editingItem.available);
    } else {
      setName('');
      setCategory(MenuCategory.MAIN);
      setStation(KitchenStation.GRILL);
      setPrice('65000');
      setPrepTimeMinutes('15');
      setDescription('');
      setImageUrl('');
      setAvailable(true);
    }
  }, [open, editingItem]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const draft: MenuItemDraft = {
      name: name.trim(),
      category,
      station,
      price: Number(price),
      prepTimeMinutes: Number(prepTimeMinutes),
      description: description.trim(),
      imageUrl: imageUrl || undefined,
      available,
    };

    const result = validateMenuItemInput(draft);
    if (!result.valid) {
      setErrors(result.errors);
      return;
    }

    onSave(draft, editingItem?.id);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingItem ? 'Ubah Data Menu' : 'Tambah Menu Baru'}
      subtitle="Atur harga, stasiun dapur tujuan, dan estimasi waktu masak."
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="menu-name" className="block text-xs font-medium text-ink-secondary mb-1.5">
            Nama Hidangan
          </label>
          <input
            id="menu-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Sate Maranggi Purwakarta"
            className="w-full h-10 px-3 text-sm bg-canvas border border-line rounded-lg text-ink focus:border-accent focus:outline-none"
          />
          {errors.name && <p className="mt-1 text-xs text-red-700">{errors.name}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="menu-category" className="block text-xs font-medium text-ink-secondary mb-1.5">
              Kategori
            </label>
            <select
              id="menu-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as MenuCategory)}
              className="w-full h-10 px-3 text-sm bg-canvas border border-line rounded-lg text-ink focus:border-accent focus:outline-none"
            >
              {Object.values(MenuCategory).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="menu-station" className="block text-xs font-medium text-ink-secondary mb-1.5">
              Stasiun Dapur
            </label>
            <select
              id="menu-station"
              value={station}
              onChange={(e) => setStation(e.target.value as KitchenStation)}
              className="w-full h-10 px-3 text-sm bg-canvas border border-line rounded-lg text-ink focus:border-accent focus:outline-none"
            >
              {Object.values(KitchenStation).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="menu-price" className="block text-xs font-medium text-ink-secondary mb-1.5">
              Harga (Rp)
            </label>
            <input
              id="menu-price"
              type="number"
              min={1000}
              step={1000}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-canvas border border-line rounded-lg text-ink focus:border-accent focus:outline-none"
            />
            {errors.price && <p className="mt-1 text-xs text-red-700">{errors.price}</p>}
          </div>

          <div>
            <label htmlFor="menu-prep" className="block text-xs font-medium text-ink-secondary mb-1.5">
              Estimasi Masak (Menit)
            </label>
            <input
              id="menu-prep"
              type="number"
              min={1}
              max={120}
              value={prepTimeMinutes}
              onChange={(e) => setPrepTimeMinutes(e.target.value)}
              className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-canvas border border-line rounded-lg text-ink focus:border-accent focus:outline-none"
            />
            {errors.prepTimeMinutes && (
              <p className="mt-1 text-xs text-red-700">{errors.prepTimeMinutes}</p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="menu-desc" className="block text-xs font-medium text-ink-secondary mb-1.5">
            Deskripsi Singkat
          </label>
          <textarea
            id="menu-desc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Bahan utama, cita rasa, dan pelengkap hidangan..."
            className="w-full px-3 py-2 text-sm bg-canvas border border-line rounded-lg text-ink focus:border-accent focus:outline-none resize-none"
          />
          {errors.description && <p className="mt-1 text-xs text-red-700">{errors.description}</p>}
        </div>

        <div>
          <label htmlFor="menu-image" className="block text-xs font-medium text-ink-secondary mb-1.5">
            Foto Hidangan (Opsional)
          </label>
          <select
            id="menu-image"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            className="w-full h-10 px-3 text-sm bg-canvas border border-line rounded-lg text-ink focus:border-accent focus:outline-none"
          >
            <option value="">Kartu tipografi minimalis (tanpa foto)</option>
            {IMAGE_PRESETS.map((preset) => (
              <option key={preset.url} value={preset.url}>
                Foto: {preset.label}
              </option>
            ))}
          </select>
        </div>

        <label className="flex items-center gap-2.5 text-sm text-ink cursor-pointer select-none pt-1">
          <input
            type="checkbox"
            checked={available}
            onChange={(e) => setAvailable(e.target.checked)}
            className="h-4 w-4 accent-coral rounded cursor-pointer"
          />
          Tersedia untuk dipesan saat ini
        </label>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-line">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-ink-secondary hover:text-ink hover:bg-subtle rounded-xl transition-colors cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            className="px-5 py-2 text-sm font-semibold text-white bg-coral hover:bg-orange-700 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
          >
            {editingItem ? 'Simpan Perubahan' : 'Simpan Menu'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
