import { isSeoNoindex } from "@/lib/articles";
import { prisma } from "@/lib/db";
import { FX_PAIRS, GOLD_TYPES, CRYPTO_COINS, BIST_STOCKS } from "@/lib/market";
import { absoluteImageUrl } from "@/lib/image-url";
import { articleCoverUrl } from "@/lib/article-cover";
import { TOOL_CATALOG } from "@/lib/tool-catalog";
import type { MetadataRoute } from "next";

// Haber sitesi için saatlik tazeleme yeterli; her istekte tüm makaleleri
// çekmek yerine sitemap saatte bir yeniden üretilir (revalidate = 3600 sn).
export const revalidate = 3600;

const BASE = "https://gelecekfinans.com";

// 301 ile başka bir sayfaya yönlenen eski makaleler sitemap'e girmez; Google'a
// yönlenen bir adresi "indeksle" diye bildirmek tarama bütçesini boşa harcar.
const REDIRECTED_ARTICLE_SLUGS = new Set([
  "halka-arz-nedir-ve-halka-arzlara-nasil-katilinir",
  "brut-maastan-net-maas-nasil-hesaplanir",
]);

/**
 * Editoryal metnin en son değiştiği tarihler.
 *
 * ⚠️ ÖLÇÜLDÜ (2026-09-09): sitemap'teki 112 adresin yalnızca 53'ünde
 * `lastmod` vardı (makaleler). Google `lastmod`'u tarama sıralaması için
 * ipucu olarak kullanıyor ve bu sitenin ana sorunu tam olarak tarama
 * bütçesiydi ("Discovered – currently not indexed").
 *
 * 🔑 Tarih UYDURULMAZ. Her zaman "şimdi" yazmak Google'ın `lastmod`'a
 * güvenmeyi bırakmasına yol açar — sinyal kazanmak yerine kaybedilir.
 * Aşağıdaki tarihler ilgili profil/SSS dosyasının gerçekten son
 * değiştirildiği gün; dosya değişirse BURASI da güncellenmeli.
 * Canlı fiyat rakamları sayfada değişse de sayfanın EDİTORYAL içeriği
 * değişmez, dolayısıyla saatlik lastmod iddiası dürüst olmazdı.
 */
const PROFIL_TARIHLERI = {
  hisse: new Date("2026-09-07"),   // lib/stock-profiles.ts
  varlik: new Date("2026-11-23"),  // lib/asset-profiles.ts (altın + döviz) + hub iç bağlantıları
  kripto: new Date("2026-09-07"),  // lib/crypto-profiles.ts
  arac: new Date("2026-11-23"),    // lib/market-faq.ts + lib/tool-guides.tsx (araç rehber metinleri)
  kategori: new Date("2026-09-09"),// lib/category-profiles.ts
} as const;

// lastModified yalnızca ilgili sayfa içeriğinin gerçekten değiştiği tarihtir.
// 23 Kasım'da içerik güncellenen kurumsal sayfalar ayrı tarih alır; iletişim ve
// kullanım koşulları önceki editoryal tarihlerinde kalır.
const STATIK_SAYFA_TARIHI = new Date("2026-09-09");
const GUNCEL_KURUMSAL_SAYFA_TARIHI = new Date("2026-11-23");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Sitemap sorgusu sayfa görüntüleme istatistiklerine ihtiyaç duymaz. Doğrudan
  // makale tablosunu okumak hem daha ucuzdur hem yeni yayınların sitemap'e
  // başka bir sorgunun başarısına bağlı kalmadan girmesini sağlar.
  // DB erişilemezse (kota, bakım, ağ) sitemap boş makale listesiyle üretilir.
  // Öncesinde bu sorgu build'i tümden düşürüyordu: veritabanı kilitliyken
  // DEPLOY BİLE YAPILAMIYORDU — yani düzeltmeyi yayına almak imkânsızdı.
  let articles: Array<{
    slug: string;
    category: string;
    publishedAt: Date | null;
    updatedAt: Date;
    imageUrl: string | null;
    automationMeta?: unknown;
  }> = [];
  try {
    articles = await prisma.article.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { publishedAt: "desc" },
      take: 5000,
      select: { slug: true, category: true, publishedAt: true, updatedAt: true, imageUrl: true, automationMeta: true },
    });
    // İnce sayfa işaretli (noindex) yazılar ve başka sayfaya yönlenen eski
    // makaleler sitemap'e girmez.
    articles = articles.filter(
      (a) => !isSeoNoindex(a.automationMeta) && !REDIRECTED_ARTICLE_SLUGS.has(a.slug),
    );
  } catch (err) {
    console.error("[sitemap] makale sorgusu başarısız, statik girdilerle devam:", err);
  }
  const articleEntries = articles.map((a) => ({
    url: `${BASE}/${a.slug}`,
    lastModified: a.updatedAt,
    changeFrequency: "daily" as const,
    priority: 0.8,
    // Görsel kendi alan adımızdan bildirilir (bkz. lib/image-url.ts); blob alt
    // alan adı Google Görseller'de siteye atıf kazandırmıyor.
    ...(articleCoverUrl(a) ? { images: [absoluteImageUrl(articleCoverUrl(a), BASE)!] } : {}),
  }));

  // En yeni makale tarihi: anasayfa ve arşiv gerçekten o an tazeleniyor.
  const enYeniMakale = articles[0]?.updatedAt;

  const publishedCategories = new Set(articles.map((article) => article.category));
  const categories = ["kripto", "borsa", "doviz", "altin", "ekonomi"];
  // Kategori sayfasının lastmod'u = o kategorideki EN YENİ makale. Kategori
  // metni 9 Eylül'de yazıldı; ikisinden hangisi yeniyse o geçerli.
  const kategoriEnYeni = new Map<string, Date>();
  for (const a of articles) {
    const v = kategoriEnYeni.get(a.category);
    if (!v || a.updatedAt > v) kategoriEnYeni.set(a.category, a.updatedAt);
  }
  const catEntries = categories.filter((c) => publishedCategories.has(c)).map((c) => {
    const sonMakale = kategoriEnYeni.get(c);
    const metin = PROFIL_TARIHLERI.kategori;
    return {
      url: `${BASE}/kategori/${c}`,
      lastModified: sonMakale && sonMakale > metin ? sonMakale : metin,
      changeFrequency: "daily" as const,
      priority: 0.7,
    };
  });

  // Canlı piyasa verisi sayfaları (yüksek arama hacmi)
  const HUB_TARIHI: Record<string, Date> = {
    "/doviz": PROFIL_TARIHLERI.varlik,
    "/altin": PROFIL_TARIHLERI.varlik,
    "/borsa": PROFIL_TARIHLERI.hisse,
    "/borsa/temettu-takvimi": new Date("2026-11-17"),
    "/borsa/tatil-gunleri": new Date("2026-11-21"),
    "/kripto": PROFIL_TARIHLERI.kripto,
    "/faiz": PROFIL_TARIHLERI.arac,
    "/enflasyon": new Date("2026-11-21"),
    "/araclar": PROFIL_TARIHLERI.arac,
  };
  const marketHubs = Object.keys(HUB_TARIHI).map((u) => ({
    url: `${BASE}${u}`,
    lastModified: HUB_TARIHI[u],
    changeFrequency: "hourly" as const,
    priority: 0.9,
  }));
  const fxEntries = Object.keys(FX_PAIRS).map((p) => ({
    url: `${BASE}/doviz/${p}`,
    lastModified: PROFIL_TARIHLERI.varlik,
    changeFrequency: "hourly" as const,
    priority: 0.85,
  }));
  const goldEntries = Object.keys(GOLD_TYPES).map((t) => ({
    url: `${BASE}/altin/${t}`,
    lastModified: PROFIL_TARIHLERI.varlik,
    changeFrequency: "hourly" as const,
    priority: 0.85,
  }));
  const cryptoEntries = Object.keys(CRYPTO_COINS).map((c) => ({
    url: `${BASE}/kripto/${c}`,
    lastModified: PROFIL_TARIHLERI.kripto,
    changeFrequency: "hourly" as const,
    priority: 0.85,
  }));
  const bistEntries = Object.keys(BIST_STOCKS).map((h) => ({
    url: `${BASE}/borsa/${h}`,
    lastModified: PROFIL_TARIHLERI.hisse,
    changeFrequency: "hourly" as const,
    priority: 0.85,
  }));
  // Bilanço sayfaları çeyreklik değişir; banka/sanayi ayrımı yok, hepsi aynı şablon ucu.
  const bilancoEntries = Object.entries(BIST_STOCKS)
    .filter(([, c]) => !c.index)
    .map(([h]) => ({
      url: `${BASE}/borsa/${h}/bilanco`,
      lastModified: PROFIL_TARIHLERI.hisse,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }));
  const toolEntries = TOOL_CATALOG.map(({ slug }) => ({
    url: `${BASE}/araclar/${slug}`,
    lastModified: PROFIL_TARIHLERI.arac,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  return [
    // Anasayfa, arşiv ve rehber hub'ı gerçekten en yeni yayınla tazeleniyor.
    { url: BASE, lastModified: enYeniMakale, changeFrequency: "hourly", priority: 1 },
    { url: `${BASE}/arsiv`, lastModified: enYeniMakale, changeFrequency: "daily", priority: 0.6 },
    { url: `${BASE}/rehber`, lastModified: enYeniMakale, changeFrequency: "daily", priority: 0.8 },
    // Gömülebilir araçlar ve basın sayfası: dış bağlantı kampanyasının iniş sayfaları.
    { url: `${BASE}/gomulu`, lastModified: PROFIL_TARIHLERI.arac, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/basin`, lastModified: PROFIL_TARIHLERI.arac, changeFrequency: "monthly", priority: 0.4 },
    { url: `${BASE}/hakkimizda`, lastModified: GUNCEL_KURUMSAL_SAYFA_TARIHI, changeFrequency: "monthly", priority: 0.3 },
    { url: `${BASE}/kunye`, lastModified: new Date("2026-11-12"), changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE}/yazarlar`, lastModified: GUNCEL_KURUMSAL_SAYFA_TARIHI, changeFrequency: "monthly", priority: 0.3 },
    { url: `${BASE}/yayincilik-ilkeleri`, lastModified: GUNCEL_KURUMSAL_SAYFA_TARIHI, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE}/iletisim`, lastModified: STATIK_SAYFA_TARIHI, changeFrequency: "monthly", priority: 0.3 },
    { url: `${BASE}/gizlilik-politikasi`, lastModified: GUNCEL_KURUMSAL_SAYFA_TARIHI, changeFrequency: "yearly", priority: 0.2 },
    { url: `${BASE}/cerez-politikasi`, lastModified: GUNCEL_KURUMSAL_SAYFA_TARIHI, changeFrequency: "yearly", priority: 0.2 },
    { url: `${BASE}/kullanim-kosullari`, lastModified: STATIK_SAYFA_TARIHI, changeFrequency: "yearly", priority: 0.2 },
    // Eğitim rehberleri: süreç anlatır, canlı rakam içermez; bu yüzden aylık tazelik iddiası dürüst.
    { url: `${BASE}/borsa/bilanco-takvimi`, lastModified: PROFIL_TARIHLERI.hisse, changeFrequency: "weekly", priority: 0.85 },
    { url: `${BASE}/halka-arz`, lastModified: new Date("2026-11-22"), changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/araci-kurumlar`, lastModified: new Date("2026-11-22"), changeFrequency: "monthly", priority: 0.6 },
    ...marketHubs,
    ...fxEntries,
    ...goldEntries,
    ...cryptoEntries,
    ...bistEntries,
    ...bilancoEntries,
    ...toolEntries,
    ...catEntries,
    ...articleEntries,
  ];
}
