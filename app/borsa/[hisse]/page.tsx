import { serializeJsonLd } from "@/lib/json-ld";
import { datasetDescription } from "@/lib/dataset-desc";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getStock, BIST_STOCKS, BIST_INDEX_SLUG, tl, pctText, fmtUpdated, safeRelatedArticles } from "@/lib/market";
import { MedCard } from "@/components/ArticleCard";
import AdSlot from "@/components/AdSlot";
import MarketFaq from "@/components/MarketFaq";
import { bistFaq } from "@/lib/market-faq";
import { STOCK_PROFILES } from "@/lib/stock-profiles";
import { getGuides } from "@/lib/articles";
import { getStockDividends } from "@/lib/dividends";
import StockDividends from "@/components/StockDividends";
import TradingViewChart from "@/components/TradingViewChart";

export const revalidate = 300;
const BASE = "https://gelecekfinans.com";

export function generateStaticParams() {
  return Object.keys(BIST_STOCKS).map((hisse) => ({ hisse }));
}

export async function generateMetadata({ params }: { params: Promise<{ hisse: string }> }): Promise<Metadata> {
  const { hisse } = await params;
  const cfg = BIST_STOCKS[hisse];
  if (!cfg) return {};
  const title = cfg.index
    ? "BIST 100 Canlı — Endeks Kaç Puan? Güncel XU100 Değeri"
    : `${cfg.name} (${cfg.ticker}) Hisse Fiyatı — Canlı Grafik ve Kaç TL?`;
  const description = cfg.index
    ? "BIST 100 endeksi şu an kaç puan? Borsa İstanbul ana endeksinin güncel değeri, günlük değişimi ve TradingView canlı grafiği."
    : `${cfg.name} (${cfg.ticker}) hisse senedi güncel fiyatı ne kadar, kaç TL? Canlı ${cfg.ticker} grafiği, günlük değişim, 52 haftalık aralık ve temettü bilgisi.`;
  return {
    title,
    description,
    alternates: { canonical: `${BASE}/borsa/${hisse}` },
    openGraph: { type: "website", url: `${BASE}/borsa/${hisse}`, title, description, siteName: "GelecekFinans" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function HisseDetail({ params }: { params: Promise<{ hisse: string }> }) {
  const { hisse } = await params;
  const cfg = BIST_STOCKS[hisse];
  if (!cfg) notFound();

  const [d, related, guides, divs] = await Promise.all([getStock(hisse), safeRelatedArticles("borsa"), getGuides(3, "borsa"), getStockDividends(hisse)]);
  const profile = STOCK_PROFILES[hisse];
  const series = d?.series ?? null;
  const stats = series && series.length >= 10
    ? (() => {
        const max = Math.max(...series);
        const min = Math.min(...series);
        const avg = series.reduce((a, b) => a + b, 0) / series.length;
        const chg = series[0] > 0 ? ((series[series.length - 1] - series[0]) / series[0]) * 100 : null;
        return { max, min, avg, chg, n: series.length };
      })()
    : null;
  const up = (d?.changePct ?? 0) >= 0;
  const money = (n: number) => (cfg.index ? `${tl(n, 2)} puan` : `₺${tl(n, 2)}`);
  // Tümü: eskiden ilk 6 hisse sabitti, son hisseler yalnız /borsa'dan link alıyordu (17 Kas ölçümü).
  const others = Object.entries(BIST_STOCKS).filter(([k]) => k !== hisse);
  const baslik = cfg.index ? "BIST 100 Endeksi" : `${cfg.name} (${cfg.ticker}) Hisse Fiyatı`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Dataset",
        name: baslik,
        description: datasetDescription(cfg.about),
        url: `${BASE}/borsa/${hisse}`,
        creator: { "@type": "Organization", name: "GelecekFinans" },
        ...(d
          ? {
              variableMeasured: {
                "@type": "PropertyValue",
                name: cfg.index ? "BIST 100 endeks değeri" : `1 ${cfg.ticker} hissesi`,
                value: d.price,
                unitText: cfg.index ? "puan" : "TRY",
              },
            }
          : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: BASE },
          { "@type": "ListItem", position: 2, name: "Borsa", item: `${BASE}/borsa` },
          { "@type": "ListItem", position: 3, name: cfg.name, item: `${BASE}/borsa/${hisse}` },
        ],
      },
    ],
  };

  return (
    <div className="container market-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">Ana Sayfa</Link> <span>/</span> <Link href="/borsa">Borsa</Link> <span>/</span> <span>{cfg.name}</span>
      </nav>

      <div className="market-hero">
        <div className="market-hero-head">
          <span className="market-flag market-flag-lg" aria-hidden>{cfg.index ? "📈" : "🏢"}</span>
          <div>
            <h1 className="market-hero-title">{baslik}</h1>
            <p className="market-hero-sub">
              {cfg.index ? "Borsa İstanbul ana endeksi (XU100)" : `Borsa İstanbul · ${cfg.ticker}`}
            </p>
          </div>
        </div>

        {d ? (
          <>
            <div className="market-headline">
              {cfg.index ? <><strong>{tl(d.price, 2)}</strong> puan</> : <>1 {cfg.ticker} = <strong>₺{tl(d.price, 2)}</strong></>}
            </div>
            {d.changePct != null ? (
              <div className={up ? "market-up market-change-lg" : "market-dn market-change-lg"}>
                {up ? "▲" : "▼"} {pctText(d.changePct)} <span className="market-change-abs">(önceki kapanışa göre)</span>
              </div>
            ) : (
              <div className="market-muted">Günlük değişim verisi alınamadı.</div>
            )}
            <div className="market-updated">Kaynak: Yahoo Finance ({cfg.ticker}.IS)</div>
            {d.prevClose != null && (
              <div className="market-stats">
                <span>Önceki Kapanış: <strong>{cfg.index ? `${tl(d.prevClose, 2)} puan` : `₺${tl(d.prevClose, 2)}`}</strong></span>
              </div>
            )}
            {d.updatedAt && <div className="market-updated">Son güncelleme: {fmtUpdated(d.updatedAt)}</div>}
            <p className="market-prose">
              {cfg.name} ({cfg.ticker}) {cfg.index ? "endeksinin" : "hissesinin"} güncel değeri {money(d.price)};{" "}
              {d.changePct != null ? `günlük değişim ${pctText(d.changePct)}` : "günlük değişim verisi alınamadı"}.{" "}
              {cfg.index
                ? "Bu sayfa BIST 100 endeksinin canlı değerini, günlük değişimini ve 52 haftalık istatistiklerini gösterir."
                : `${cfg.name}, Borsa İstanbul'da ${cfg.ticker} koduyla işlem görür; aşağıda canlı grafik, günlük ve 52 haftalık fiyat aralığı ile temettü bilgisi yer alır.`}
            </p>
          </>
        ) : (
          <div className="market-na market-na-lg">
            {cfg.name} verisi şu anda alınamadı. Lütfen daha sonra tekrar deneyin.
          </div>
        )}

        <TradingViewChart symbol={`BIST:${cfg.ticker}`} title={cfg.name} />

        {stats && (
          <div className="market-stats-block">
            <h3 className="market-h3">Son {stats.n} seans özeti</h3>
            <div className="crypto-table-wrap">
              <table className="crypto-table">
                <caption className="sr-only">{cfg.name} son {stats.n} seans kapanış özeti</caption>
                <thead>
                  <tr><th>Ölçü</th><th>Değer</th></tr>
                </thead>
                <tbody>
                  <tr><td>En yüksek kapanış</td><td>{cfg.index ? `${tl(stats.max, 2)} puan` : `₺${tl(stats.max, 2)}`}</td></tr>
                  <tr><td>En düşük kapanış</td><td>{cfg.index ? `${tl(stats.min, 2)} puan` : `₺${tl(stats.min, 2)}`}</td></tr>
                  <tr><td>Ortalama kapanış</td><td>{cfg.index ? `${tl(stats.avg, 2)} puan` : `₺${tl(stats.avg, 2)}`}</td></tr>
                  {stats.chg != null && (
                    <tr><td>Dönem değişimi</td><td>{pctText(stats.chg)}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <p className="market-muted">
              Tablo, bu sayfadaki bir aylık grafiğin kapanış verisinden hesaplanır; seans içi en yüksek/en düşük
              değerleri değil, günlük kapanışları gösterir.
            </p>
          </div>
        )}

        {d?.stats && (
          <div className="market-stats-block">
            <h2 className="market-h2">{cfg.name} ({cfg.ticker}) {cfg.index ? "Endeks" : "Hisse"} İstatistikleri</h2>
            <div className="crypto-table-wrap">
              <table className="crypto-table">
                <caption className="sr-only">{cfg.name} günlük ve 52 haftalık fiyat aralığı</caption>
                <thead>
                  <tr><th>Ölçü</th><th>Değer</th></tr>
                </thead>
                <tbody>
                  {d.stats.dayLow != null && d.stats.dayHigh != null && (
                    <tr><td>Günlük aralık</td><td>{money(d.stats.dayLow)} – {money(d.stats.dayHigh)}</td></tr>
                  )}
                  {d.stats.w52High != null && (
                    <tr><td>52 haftalık en yüksek</td><td>{money(d.stats.w52High)}</td></tr>
                  )}
                  {d.stats.w52Low != null && (
                    <tr><td>52 haftalık en düşük</td><td>{money(d.stats.w52Low)}</td></tr>
                  )}
                  {d.stats.w52High != null && (
                    <tr><td>52 haftalık zirveye uzaklık</td><td>{pctText(((d.price - d.stats.w52High) / d.stats.w52High) * 100)}</td></tr>
                  )}
                  {!cfg.index && d.stats.volume != null && (
                    <tr><td>Günlük işlem hacmi</td><td>{tl(d.stats.volume, 0)} lot</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {d.stats.returns.some((r) => r.pct != null) && (
              <>
                <h2 className="market-h2">{cfg.name} {cfg.index ? "endeksi" : "hissesi"} ne kadar kazandırdı?</h2>
                <div className="crypto-table-wrap">
                  <table className="crypto-table">
                    <caption className="sr-only">{cfg.name} dönemsel getiri</caption>
                    <thead>
                      <tr><th>Dönem</th><th>Değişim</th></tr>
                    </thead>
                    <tbody>
                      {d.stats.returns.filter((r) => r.pct != null).map((r) => (
                        <tr key={r.label}><td>{r.label}</td><td>{pctText(r.pct)}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="market-muted">
                  Değişim, güncel fiyatın ilgili dönemin başındaki kapanışa göre farkıdır. Nominal TL getiridir;
                  temettü ve enflasyon hesaba katılmaz. Geçmiş performans gelecekteki sonuçları göstermez, yatırım
                  tavsiyesi değildir.
                </p>
              </>
            )}
          </div>
        )}
      </div>

      <AdSlot position="inArticle" />

      <section className="section">
        <h2 className="market-h2">{cfg.name} Hakkında</h2>
        {profile
          ? profile.paragraphs.map((p, i) => <p key={i} className="market-prose">{p}</p>)
          : <p className="market-prose">{cfg.about}</p>}
        <p className="market-prose">
          Bu sayfadaki fiyat, borsa seans verisinden derlenir ve yaklaşık 5 dakikada bir güncellenir;
          seans dışında son kapanış değeri gösterilir. Veriler bilgilendirme amaçlıdır, yatırım tavsiyesi niteliği
          taşımaz. Güncel gelişmeler için <Link href="/kategori/borsa">borsa haberleri</Link> sayfamızı takip edin.
        </p>
      </section>

      {divs && <StockDividends data={divs} />}

      <MarketFaq items={[...(profile?.faq ?? []), ...bistFaq(cfg.name, cfg.ticker, cfg.index === true)]} />

      <section className="section market-links">
        <h2 className="market-h2">Diğer Hisseler</h2>
        <div className="market-chips">
          {others.map(([k, c]) => (
            <Link key={k} href={`/borsa/${k}`} className="market-chip">{c.name}{c.index ? "" : ` (${c.ticker})`}</Link>
          ))}
          {hisse !== BIST_INDEX_SLUG && <Link href={`/borsa/${BIST_INDEX_SLUG}`} className="market-chip">BIST 100</Link>}
          {hisse !== BIST_INDEX_SLUG && <Link href={`/borsa/${hisse}/bilanco`} className="market-chip">Bilanço</Link>}
          <Link href="/borsa/temettu-takvimi" className="market-chip">Temettü Takvimi</Link>
          <Link href="/borsa/tatil-gunleri" className="market-chip">Borsa Tatil Günleri</Link>
          <Link href="/doviz/usd-try" className="market-chip">Dolar Kuru</Link>
        </div>
      </section>

      {guides.length > 0 && (
        <section className="section market-links">
          <h2 className="market-h2">Borsa Rehberleri</h2>
          <div className="market-chips">
            {guides.map((g) => (
              <Link key={g.slug} href={`/${g.slug}`} className="market-chip">{g.title}</Link>
            ))}
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="section">
          <h2 className="market-h2">İlgili Borsa Haberleri</h2>
          <div className="resp-grid-4">
            {related.map((a) => <MedCard key={a.filename} article={a} />)}
          </div>
        </section>
      )}
    </div>
  );
}
