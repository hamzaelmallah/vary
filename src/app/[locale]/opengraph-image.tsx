import { ImageResponse } from "next/og";

export const alt = "VAYRO — Stronger Together";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Default social share image (product pages use their own photo). */
export default async function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "radial-gradient(ellipse at 50% 40%, #2c2c32 0%, #0a0a0b 70%)",
          color: "#C9CBD1",
        }}
      >
        <svg width="240" height="160" viewBox="0 0 120 80">
          <defs>
            <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#F4F5F7" />
              <stop offset="0.38" stopColor="#C9CBD1" />
              <stop offset="0.58" stopColor="#80838B" />
              <stop offset="0.8" stopColor="#E3E4E8" />
              <stop offset="1" stopColor="#9C9EA6" />
            </linearGradient>
          </defs>
          <path d="M0 0 L30 0 L60 54 L60 80 Z" fill="url(#g)" />
          <path d="M120 0 L90 0 L60 54 L60 80 Z" fill="url(#g)" />
          <path d="M40 0 L52 0 L60 14 L68 0 L80 0 L60 36 Z" fill="url(#g)" />
        </svg>
        <div style={{ marginTop: 48, fontSize: 72, letterSpacing: 36, display: "flex" }}>VAYRO</div>
        <div style={{ marginTop: 16, fontSize: 24, letterSpacing: 12, color: "#A0A2A9", display: "flex" }}>STRONGER TOGETHER</div>
      </div>
    ),
    size,
  );
}
