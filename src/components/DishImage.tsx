import { useState } from 'react';
import { Coffee, Cookie, Flame, Salad } from 'lucide-react';
import { MenuCategory } from '../types/restaurant';

interface DishImageProps {
  src?: string;
  alt: string;
  category: MenuCategory;
  className?: string;
}

const CATEGORY_FALLBACK: Record<
  MenuCategory,
  { bg: string; icon: typeof Flame; labelColor: string }
> = {
  [MenuCategory.MAIN]: {
    bg: 'from-orange-100 via-amber-50 to-rose-100 text-orange-900',
    icon: Flame,
    labelColor: 'text-orange-700',
  },
  [MenuCategory.APPETIZER]: {
    bg: 'from-teal-100 via-emerald-50 to-cyan-100 text-teal-900',
    icon: Salad,
    labelColor: 'text-teal-700',
  },
  [MenuCategory.DRINK]: {
    bg: 'from-blue-100 via-sky-50 to-indigo-100 text-blue-900',
    icon: Coffee,
    labelColor: 'text-blue-700',
  },
  [MenuCategory.DESSERT]: {
    bg: 'from-violet-100 via-fuchsia-50 to-rose-100 text-violet-900',
    icon: Cookie,
    labelColor: 'text-violet-700',
  },
};

export function DishImage({ src, alt, category, className = '' }: DishImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    const preset = CATEGORY_FALLBACK[category];
    const Icon = preset.icon;
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br ${preset.bg} px-5 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <span className="h-11 w-11 rounded-2xl bg-white/75 flex items-center justify-center mb-3">
          <Icon className="h-5 w-5" strokeWidth={1.9} />
        </span>
        <span className="font-display text-base font-bold leading-snug line-clamp-2">
          {alt}
        </span>
        <span className={`mt-1 text-xs font-semibold ${preset.labelColor}`}>{category}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
