import localFont from "next/font/local";

export const michroma = localFont({
  src: "./fonts/michroma.woff2",
  weight: "400",
  variable: "--font-michroma",
  display: "swap",
  fallback: ["Arial", "sans-serif"],
});

export const inter = localFont({
  src: "./fonts/inter-var.woff2",
  weight: "100 900",
  variable: "--font-inter",
  display: "swap",
});

export const plexArabic = localFont({
  src: [
    { path: "./fonts/plex-arabic-400.woff2", weight: "400" },
    { path: "./fonts/plex-arabic-500.woff2", weight: "500" },
    { path: "./fonts/plex-arabic-700.woff2", weight: "700" },
  ],
  variable: "--font-plex-arabic",
  display: "swap",
  preload: false,
});
