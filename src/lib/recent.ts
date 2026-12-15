/** Products this browser looked at recently (newest first), for the "Recently viewed" row. */
const KEY = "vayro_recent";
const MAX = 12;

export function readRecent(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, MAX) : [];
  } catch {
    return [];
  }
}

export function rememberViewed(slug: string): void {
  try {
    localStorage.setItem(KEY, JSON.stringify([slug, ...readRecent().filter((s) => s !== slug)].slice(0, MAX)));
  } catch {
    /* private mode */
  }
}
