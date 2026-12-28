import {
  CalendarClock,
  ChefHat,
  Flame,
  LayoutDashboard,
  RotateCcw,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { ActiveView } from '../types/restaurant';

interface SidebarProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  counts: {
    reservations: number;
    menu: number;
    activeTickets: number;
  };
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onResetDemo: () => void;
}

const NAV_ITEMS: Array<{
  id: ActiveView;
  label: string;
  icon: typeof LayoutDashboard;
  activeBg: string;
  iconTint: string;
}> = [
  {
    id: 'dashboard',
    label: 'Ringkasan',
    icon: LayoutDashboard,
    activeBg: 'bg-cobalt text-white',
    iconTint: 'text-blue-400',
  },
  {
    id: 'reservations',
    label: 'Pemesanan Meja',
    icon: CalendarClock,
    activeBg: 'bg-teal text-white',
    iconTint: 'text-teal-400',
  },
  {
    id: 'menu',
    label: 'Manajemen Menu',
    icon: UtensilsCrossed,
    activeBg: 'bg-coral text-white',
    iconTint: 'text-orange-400',
  },
  {
    id: 'kitchen',
    label: 'Manajemen Kitchen',
    icon: ChefHat,
    activeBg: 'bg-violet text-white',
    iconTint: 'text-violet-400',
  },
];

export function Sidebar({
  activeView,
  onSelectView,
  counts,
  mobileOpen,
  onCloseMobile,
  onResetDemo,
}: SidebarProps) {
  const getCount = (id: ActiveView): number | null => {
    if (id === 'reservations') return counts.reservations;
    if (id === 'menu') return counts.menu;
    if (id === 'kitchen') return counts.activeTickets;
    return null;
  };

  const navContent = (
    <div className="flex flex-col h-full bg-sidebar text-white">
      <div className="flex items-center justify-between px-5 h-16 border-b border-sidebar-line shrink-0">
        <button
          type="button"
          onClick={() => {
            onSelectView('dashboard');
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 cursor-pointer whitespace-nowrap"
        >
          <span className="h-8 w-8 rounded-xl bg-gradient-to-br from-coral via-amber to-teal flex items-center justify-center shrink-0">
            <Flame className="h-4 w-4 text-white" strokeWidth={2.2} />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-white">
            Saji Rasa
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup navigasi"
          className="lg:hidden p-2 -mr-2 rounded-lg text-slate-300 hover:text-white hover:bg-sidebar-surface cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav aria-label="Navigasi utama" className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          const count = getCount(item.id);
          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => {
                onSelectView(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? item.activeBg
                  : 'text-slate-300 hover:bg-sidebar-surface hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 ${active ? 'text-white' : item.iconTint}`}
                  strokeWidth={2}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {count !== null && (
                <span
                  className={`font-mono text-xs tabular-nums shrink-0 ${
                    active ? 'text-white/90' : 'text-slate-400'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-4 py-4 border-t border-sidebar-line shrink-0">
        <button
          type="button"
          onClick={onResetDemo}
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-sidebar-surface transition-colors cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Muat Ulang Data Contoh
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">
        {navContent}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden bg-[#0F172A]/55 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onCloseMobile();
          }}
        >
          <aside className="w-68 max-w-[82vw] h-full">{navContent}</aside>
        </div>
      )}
    </>
  );
}
