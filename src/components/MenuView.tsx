import { useState } from 'react';
import { LayoutGrid, List, Plus, Search } from 'lucide-react';
import { MenuCategory, MenuItem } from '../types/restaurant';
import { filterMenuItems, formatRupiah } from '../utils/restaurantLogic';
import { DishImage } from './DishImage';

interface MenuViewProps {
  menuItems: MenuItem[];
  onOpenNewMenu: () => void;
  onEditMenu: (item: MenuItem) => void;
  onDeleteMenu: (id: string) => void;
  onToggleAvailability: (id: string) => void;
}

const CATEGORY_TEXT_COLOR: Record<MenuCategory, string> = {
  [MenuCategory.MAIN]: 'text-coral',
  [MenuCategory.APPETIZER]: 'text-teal',
  [MenuCategory.DRINK]: 'text-cobalt',
  [MenuCategory.DESSERT]: 'text-violet',
};

export function MenuView({
  menuItems,
  onOpenNewMenu,
  onEditMenu,
  onDeleteMenu,
  onToggleAvailability,
}: MenuViewProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<MenuCategory | 'ALL'>('ALL');
  const [availability, setAvailability] = useState<'ALL' | 'AVAILABLE' | 'SOLD_OUT'>('ALL');
  const [layout, setLayout] = useState<'grid' | 'table'>('grid');

  const filtered = filterMenuItems(menuItems, query, category, availability);

  return (
    <div className="space-y-6">
      {/* Category & View Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-subtle rounded-xl overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setCategory('ALL')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              category === 'ALL'
                ? 'bg-coral text-white'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            Semua ({menuItems.length})
          </button>
          {Object.values(MenuCategory).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                category === cat
                  ? 'bg-coral text-white'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-56">
            <Search className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari menu..."
              aria-label="Cari menu"
              className="w-full h-9 pl-9 pr-3 text-sm bg-surface border border-line rounded-xl text-ink focus:border-coral focus:outline-none"
            />
          </div>

          <select
            value={availability}
            onChange={(e) => setAvailability(e.target.value as 'ALL' | 'AVAILABLE' | 'SOLD_OUT')}
            aria-label="Filter ketersediaan menu"
            className="h-9 pl-3 pr-7 text-xs font-semibold bg-surface border border-line rounded-xl text-ink focus:border-coral focus:outline-none"
          >
            <option value="ALL">Semua Stok</option>
            <option value="AVAILABLE">Tersedia</option>
            <option value="SOLD_OUT">Habis</option>
          </select>

          <div className="inline-flex items-center p-0.5 bg-subtle rounded-xl">
            <button
              type="button"
              onClick={() => setLayout('grid')}
              aria-label="Tampilan kartu menu"
              aria-pressed={layout === 'grid'}
              className={`p-1.5 rounded-lg cursor-pointer ${
                layout === 'grid' ? 'bg-surface text-coral border border-line' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setLayout('table')}
              aria-label="Tampilan tabel menu"
              aria-pressed={layout === 'table'}
              className={`p-1.5 rounded-lg cursor-pointer ${
                layout === 'table' ? 'bg-surface text-coral border border-line' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="bg-surface border border-line rounded-2xl p-12 text-center">
          <p className="text-sm text-ink-secondary">
            Tidak ada menu yang sesuai dengan pencarian atau filter.
          </p>
          <button
            type="button"
            onClick={onOpenNewMenu}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-coral hover:bg-orange-700 rounded-xl cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Menu Baru
          </button>
        </div>
      ) : layout === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((item) => (
            <article
              key={item.id}
              className={`flex flex-col bg-surface border border-line rounded-2xl overflow-hidden hover:border-line-strong hover:shadow-md hover:shadow-slate-900/5 transition-all ${
                item.available ? '' : 'opacity-80'
              }`}
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-subtle border-b border-line">
                <DishImage
                  src={item.imageUrl}
                  alt={item.name}
                  category={item.category}
                  className={`w-full h-full ${item.available ? '' : 'grayscale-[40%]'}`}
                />
              </div>

              <div className="flex-1 flex flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-display text-base font-bold text-ink leading-snug">
                    {item.name}
                  </h3>
                  <span className="font-mono text-sm font-semibold text-coral tabular-nums whitespace-nowrap shrink-0 pt-0.5">
                    {formatRupiah(item.price)}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-ink-muted whitespace-nowrap truncate">
                  <span className={`font-semibold ${CATEGORY_TEXT_COLOR[item.category]}`}>
                    {item.category}
                  </span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>{item.station}</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{item.prepTimeMinutes} mnt</span>
                </p>

                <p className="mt-3 text-sm text-ink-secondary line-clamp-2 flex-1">
                  {item.description}
                </p>

                <div className="mt-4 pt-3.5 border-t border-line flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleAvailability(item.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer whitespace-nowrap ${
                      item.available
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                        : 'border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100'
                    }`}
                  >
                    {item.available ? 'Tersedia' : 'Habis'}
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEditMenu(item)}
                      aria-label={`Edit ${item.name}`}
                      className="px-2.5 py-1.5 text-xs font-semibold text-cobalt hover:bg-blue-50 rounded-lg cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteMenu(item.id)}
                      aria-label={`Hapus ${item.name}`}
                      className="px-2.5 py-1.5 text-xs font-semibold text-rose hover:bg-rose-50 rounded-lg cursor-pointer"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="bg-surface border border-line rounded-2xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="border-b border-line bg-canvas/60 text-xs font-semibold text-ink-muted">
                <th className="py-3 pl-5 pr-3">Menu</th>
                <th className="py-3 px-3">Kategori</th>
                <th className="py-3 px-3">Stasiun</th>
                <th className="py-3 px-3 text-right">Waktu</th>
                <th className="py-3 px-3 text-right">Harga</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 pl-3 pr-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-sm">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-canvas/70 transition-colors">
                  <td className="py-3 pl-5 pr-3">
                    <p className="font-semibold text-ink">{item.name}</p>
                    <p className="text-xs text-ink-muted truncate max-w-xs">{item.description}</p>
                  </td>
                  <td className={`py-3 px-3 text-xs font-semibold whitespace-nowrap ${CATEGORY_TEXT_COLOR[item.category]}`}>
                    {item.category}
                  </td>
                  <td className="py-3 px-3 text-xs text-ink-secondary whitespace-nowrap">
                    {item.station}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-ink-secondary whitespace-nowrap">
                    {item.prepTimeMinutes} mnt
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-xs font-semibold tabular-nums text-coral whitespace-nowrap">
                    {formatRupiah(item.price)}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onToggleAvailability(item.id)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-lg border cursor-pointer ${
                        item.available
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-rose-200 bg-rose-50 text-rose-800'
                      }`}
                    >
                      {item.available ? 'Tersedia' : 'Habis'}
                    </button>
                  </td>
                  <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onEditMenu(item)}
                      className="px-2.5 py-1 text-xs font-semibold text-cobalt hover:bg-blue-50 rounded-lg cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteMenu(item.id)}
                      className="ml-1 px-2.5 py-1 text-xs font-semibold text-rose hover:bg-rose-50 rounded-lg cursor-pointer"
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
