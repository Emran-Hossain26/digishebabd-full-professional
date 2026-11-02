// Recently viewed (F28) + compare (F30) — lightweight localStorage lists.

const RECENT_KEY = "dsb:recent";
const COMPARE_KEY = "dsb:compare";
const RECENT_MAX = 8;
const COMPARE_MAX = 4;

function read(key: string): string[] {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "[]") as string[];
  } catch {
    return [];
  }
}

function write(key: string, ids: string[]) {
  localStorage.setItem(key, JSON.stringify(ids));
  window.dispatchEvent(new Event("dsb-lists")); // same-tab listeners (cross-tab via 'storage')
}

export function getRecent(): string[] {
  return read(RECENT_KEY);
}

export function pushRecent(productId: string) {
  const list = [productId, ...read(RECENT_KEY).filter((id) => id !== productId)].slice(0, RECENT_MAX);
  write(RECENT_KEY, list);
}

export function getCompare(): string[] {
  return read(COMPARE_KEY);
}

export function toggleCompare(productId: string): string[] {
  const cur = read(COMPARE_KEY);
  const next = cur.includes(productId) ? cur.filter((id) => id !== productId) : [...cur, productId].slice(-COMPARE_MAX);
  write(COMPARE_KEY, next);
  return next;
}

export function clearCompare() {
  write(COMPARE_KEY, []);
}
