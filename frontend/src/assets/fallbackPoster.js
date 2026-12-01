export const FALLBACK_POSTER_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" width="400" height="600">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#181A20"/>
        <stop offset="100%" stop-color="#0F1014"/>
      </linearGradient>
    </defs>
    <rect width="400" height="600" fill="url(#g)"/>
    <circle cx="200" cy="250" r="56" fill="none" stroke="#F84464" stroke-width="4" opacity="0.7"/>
    <polygon points="186,228 228,250 186,272" fill="#F84464" opacity="0.85"/>
    <text x="200" y="352" font-family="sans-serif" font-size="22" font-weight="700" fill="#FFFFFF" text-anchor="middle">CineBook</text>
    <text x="200" y="382" font-family="sans-serif" font-size="14" fill="#A0A4B8" text-anchor="middle">Poster Preview Unavailable</text>
  </svg>`
)}`;

export const FALLBACK_BACKDROP_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#1A1D26"/>
        <stop offset="50%" stop-color="#0F1014"/>
        <stop offset="100%" stop-color="#22121A"/>
      </linearGradient>
    </defs>
    <rect width="1280" height="720" fill="url(#bg)"/>
    <circle cx="640" cy="360" r="180" fill="#F84464" opacity="0.08"/>
  </svg>`
)}`;
