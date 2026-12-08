import Link from "next/link";
import { inter, michroma } from "@/fonts";

// Shown for URLs outside /en and /ar.
export default function GlobalNotFound() {
  return (
    <html lang="en" className={`${inter.variable} ${michroma.variable}`}>
      <body className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-ink text-bone">
        <p className="display text-2xl">Lost the line</p>
        <Link href="/en" className="border border-silver px-8 py-3 text-xs tracking-[0.3em] uppercase">Back home</Link>
      </body>
    </html>
  );
}
