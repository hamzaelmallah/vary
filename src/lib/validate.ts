/** Small client-side checks. The database enforces the same rules (see supabase/schema.sql). */
export const isEmail = (v: string) => /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/.test(v.trim());
/** Digits with optional +, spaces, dashes: 7–20 digits. */
export const isPhone = (v: string) => /^\+?[\d\s-]{7,20}$/.test(v.trim()) && v.replace(/\D/g, "").length >= 7;
export const clamp = (v: string, max: number) => v.trim().slice(0, max);
