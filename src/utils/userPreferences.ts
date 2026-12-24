export const FAVORITES_KEY = 'utilia_favorites_v1';
export const RECENTS_KEY = 'utilia_recents_v1';
const MAX_RECENTS = 4;

function readIdList(key: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string' && id.length > 0);
  } catch {
    return [];
  }
}

function writeIdList(key: string, ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    if (ids.length === 0) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(ids));
    }
  } catch {
    // Ignore private mode / quota errors
  }
}

export function loadFavorites(): string[] {
  return readIdList(FAVORITES_KEY);
}

export function toggleFavoriteTool(toolId: string): string[] {
  const current = loadFavorites();
  const next = current.includes(toolId)
    ? current.filter((id) => id !== toolId)
    : [toolId, ...current];
  writeIdList(FAVORITES_KEY, next);
  return next;
}

export function loadRecents(): string[] {
  return readIdList(RECENTS_KEY);
}

export function recordRecentTool(toolId: string): string[] {
  const current = loadRecents();
  const next = [toolId, ...current.filter((id) => id !== toolId)].slice(0, MAX_RECENTS);
  writeIdList(RECENTS_KEY, next);
  return next;
}

export function removeRecentTool(toolId: string): string[] {
  const current = loadRecents();
  const next = current.filter((id) => id !== toolId);
  writeIdList(RECENTS_KEY, next);
  return next;
}

export function clearFavoritesAndRecents(): void {
  writeIdList(FAVORITES_KEY, []);
  writeIdList(RECENTS_KEY, []);
}
