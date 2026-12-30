"use client";
import { useState } from "react";
import { parseDecimalInput } from "@/lib/parse-decimal-input";

/** Zam hesaplayıcı: eski tutar ve zam oranından yeni tutar; ya da iki tutardan zam oranı. Saf client. */
export default function RaiseCalculator() {
  const [mode, setMode] = useState<"orandan" | "tutardan">("orandan");
  const [eski, setEski] = useState("30000");
  const [deger, setDeger] = useState("25");

  const E = parseDecimalInput(eski);
  const D = parseDecimalInput(deger);

  const sonuc = (() => {
    if (!Number.isFinite(E) || E <= 0) return null;
    if (mode === "orandan") {
      if (!Number.isFinite(D) || D < -100) return null;
      const zam = E * (D / 100);
      return { yeni: E + zam, zam, oran: D, aylik: zam };
    }
    if (!Number.isFinite(D) || D <= 0) return null;
    return { yeni: D, zam: D - E, oran: ((D - E) / E) * 100, aylik: D - E };
  })();

  const fmt = (v: number) => "₺" + v.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="calc-box">
      <div className="calc-row">
        <label className="calc-field">
          <span>Hesap türü</span>
          <select value={mode} onChange={(e) => setMode(e.target.value as typeof mode)} aria-label="Zam hesap türü">
            <option value="orandan">Zam oranı → yeni tutar</option>
            <option value="tutardan">Eski ve yeni tutar → zam oranı</option>
          </select>
        </label>
        <label className="calc-field">
          <span>{mode === "orandan" ? "Mevcut tutar (₺)" : "Eski tutar (₺)"}</span>
          <input type="number" inputMode="decimal" min={0} step="any" value={eski} onChange={(e) => setEski(e.target.value)} aria-label="Mevcut tutar" />
        </label>
        <label className="calc-field">
          <span>{mode === "orandan" ? "Zam oranı (%)" : "Yeni tutar (₺)"}</span>
          <input type="number" inputMode="decimal" step="any" value={deger} onChange={(e) => setDeger(e.target.value)} aria-label="Zam oranı veya yeni tutar" />
        </label>
      </div>
      <div className="calc-result calc-result-grid" aria-live="polite">
        {!sonuc ? (
          <span className="conv-muted">Geçerli tutar girin (zam oranı -%100&apos;den küçük olamaz).</span>
        ) : (
          <>
            <div>
              <span className="calc-result-lbl">Yeni tutar</span>
              <strong className="calc-out">{fmt(sonuc.yeni)}</strong>
            </div>
            <div>
              <span className="calc-result-lbl">Aylık fark</span>
              <strong>{fmt(sonuc.aylik)}</strong>
            </div>
            <div>
              <span className="calc-result-lbl">Zam oranı</span>
              <strong>%{sonuc.oran.toLocaleString("tr-TR", { maximumFractionDigits: 2 })}</strong>
              <span className="conv-muted">Yıllık fark: {fmt(sonuc.aylik * 12)}</span>
            </div>
          </>
        )}
      </div>
      <p className="conv-note">Fark, girilen tutarın aylık olduğu varsayımıyla 12 ile çarpılır; brüt/net ayrımı için brüt-net maaş aracını kullanın.</p>
    </div>
  );
}
