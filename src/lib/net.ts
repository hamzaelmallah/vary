/**
 * A database read that can fail without hanging the page.
 *
 * supabase-js usually reports a failure in `error`, but a dropped connection or a
 * stalled request rejects (or never settles) instead, which left loading spinners
 * on screen forever. Every page load goes through here: it always settles, and a
 * failure is always visible to the caller.
 */
export const READ_TIMEOUT_MS = 12_000;

export async function tryRead<T>(run: () => Promise<T>, timeoutMs = READ_TIMEOUT_MS): Promise<{ data: T; failed: false } | { data: null; failed: true }> {
  try {
    const data = await Promise.race([
      run(),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), timeoutMs)),
    ]);
    return { data, failed: false };
  } catch (e) {
    console.warn("[vayro] read failed:", e);
    return { data: null, failed: true };
  }
}
