// İçerik Güvenlik Politikası (CSP) — derinlemesine savunma.
// NOT: GA/AdSense init + JSON-LD + tema scripti inline olduğu için script-src'de
// 'unsafe-inline' korunuyor (nonce pipeline'ı yok). Asıl kazanç: object-src 'none',
// base-uri/form-action 'self', dış script kaynaklarının beyaz listeyle sınırlanması.
const isProduction = process.env.NODE_ENV === "production";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""} https://www.googletagmanager.com https://www.google-analytics.com https://pagead2.googlesyndication.com https://*.googlesyndication.com https://www.googletagservices.com https://adservice.google.com https://news.google.com https://s3.tradingview.com`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data: https://fonts.gstatic.com",
  "connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net https://*.googlesyndication.com https://news.google.com",
  "frame-src https://googleads.g.doubleclick.net https://*.googlesyndication.com https://*.google.com https://*.tradingview.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  // Safari upgrades localhost assets to HTTPS too; next dev serves plain HTTP.
  ...(isProduction ? ["upgrade-insecure-requests"] : []),
].join("; ");

// Tüm yanıtlara uygulanan temel güvenlik header'ları.
const securityHeaders = [
  // Tıklama hırsızlığına (clickjacking) karşı: sayfa hiçbir iframe içine gömülemez.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: csp },
  // MIME türü tahminini kapat.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Dış sitelere referer sızıntısını sınırla.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  ...(isProduction ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }] : []),
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // Gereksiz tarayıcı API'lerini kapat.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Sunucu kimliğini ifşa eden header'ı kaldır.
  poweredByHeader: false,
  turbopack: {
    root: import.meta.dirname,
  },
  images: {
    formats: ["image/avif", "image/webp"],
    // Görsel optimize edici yalnızca bilinen kaynaklardan proxy yapsın
    // (eski "**" tüm host'lara açıktı = SSRF/DoS/maliyet vektörü).
    // Kaynaklar: lisanslı medya (Unsplash) ve piyasa grafiği.
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "quickchart.io" },
    ],
  },
  async redirects() {
    return [
      // Eski halka arz makalesi ile /halka-arz rehberi aynı niyete oynuyordu
      // (kanibalizasyon). Makale "halka arz hisse" sorgusunda 1.4. sıradaydı;
      // kalıcı 301 ile otoritesini daha zengin rehber sayfasına aktarıyoruz.
      {
        source: "/halka-arz-nedir-ve-halka-arzlara-nasil-katilinir",
        destination: "/halka-arz",
        permanent: true,
      },
      // GSC (27.12): "brüt maaş hesaplama" poz 21'de ama gösterimler 404'e gidiyor;
      // makale "-tam-rehber" ekiyle taşınmış, eski slug sitemap ve DB iç linklerinde kalmış.
      {
        source: "/brut-maastan-net-maas-nasil-hesaplanir",
        destination: "/brut-maastan-net-maas-nasil-hesaplanir-tam-rehber",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      // Tüm yollar için temel güvenlik header'ları.
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      // Gizli yönetim paneli arama motorlarına HİÇ düşmesin (robots.txt'te yazılı değil).
      {
        source: "/sys-k3m8p/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
        ],
      },
    ];
  },
};

export default nextConfig;
