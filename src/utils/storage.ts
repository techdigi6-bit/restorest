import { createSeedState } from '../data/seed';
import { RestaurantState } from '../types/restaurant';

const STORAGE_KEY = 'saji-rasa-state-v1';

function normalizeImageUrl(url?: string): string | undefined {
  if (!url) return undefined;
  return url.replace('/src/assets/images/', '/images/');
}

export function loadRestaurantState(): RestaurantState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createSeedState();
    }
    const parsed = JSON.parse(raw) as Partial<RestaurantState>;
    if (
      Array.isArray(parsed.tables) &&
      Array.isArray(parsed.reservations) &&
      Array.isArray(parsed.menuItems) &&
      Array.isArray(parsed.tickets)
    ) {
      const seedImages = new Map(
        createSeedState()
          .menuItems.filter((item) => item.imageUrl)
          .map((item) => [item.id, item.imageUrl!])
      );

      const hydratedMenuItems = parsed.menuItems.map((item) => {
        const normalized = normalizeImageUrl(item.imageUrl);
        return {
          ...item,
          imageUrl: normalized ?? seedImages.get(item.id),
        };
      });

      return {
        ...(parsed as RestaurantState),
        menuItems: hydratedMenuItems,
      };
    }
    return createSeedState();
  } catch {
    return createSeedState();
  }
}

export function saveRestaurantState(state: RestaurantState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted contexts
  }
}
