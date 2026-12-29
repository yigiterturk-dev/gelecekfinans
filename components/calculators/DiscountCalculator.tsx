"use client";
import { useState } from "react";
import { parseDecimalInput } from "@/lib/parse-decimal-input";

/** İndirim hesaplayıcı: oran → indirimli fiyat veya eski/yeni fiyat → indirim oranı. Saf client. */
export default function DiscountCalculator() {
  const [mode, setMode] = useState<"orandan-fiyat" | "fiyattan-oran">("orandan-fiyat");
  const [fiyat, setFiyat] = useState("1500");
  const [deger, setDeger] = useState("25");

  const F = parseDecimalInput(fiyat);
  const D = parseDecimalInput(deger);

  const sonuc = (() => {
    if (!Number.isFinite(F) || F <= 0) return null;
    if (mode === "orandan-fiyat") {
      if (!Number.isFinite(D) || D < 0 || D > 100) return null;
      const indirim = F * (D / 100);
      return { yeni: F - indirim, indirim, oran: D };
    }
    if (!Number.isFinite(D) || D <= 0) return null;
    const indirim = F - D;
    return { yeni: D, indirim, oran: (indirim / F) * 100 };
  })();

  const fmt = (v: number) => "₺" + v.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="calc-box">
      <div className="calc-row">
        <label className="calc-field">
          <span>Hesap türü</span>
          <select value={mode} onChange={(e) => setMode(e.target.value as typeof mode)} aria-label="İndirim hesap türü">
            <option value="orandan-fiyat">İndirim oranı → yeni fiyat</option>
            <option value="fiyattan-oran">Eski ve yeni fiyat → indirim oranı</option>
          </select>
        </label>
        <label className="calc-field">
          <span>{mode === "orandan-fiyat" ? "Etiket fiyatı (₺)" : "Eski fiyat (₺)"}</span>
          <input type="number" inputMode="decimal" min={0} step="any" value={fiyat} onChange={(e) => setFiyat(e.target.value)} aria-label="Fiyat" />
        </label>
        <label className="calc-field">
          <span>{mode === "orandan-fiyat" ? "İndirim oranı (%)" : "Yeni (indirimli) fiyat (₺)"}</span>
          <input type="number" inputMode="decimal" min={0} step="any" value={deger} onChange={(e) => setDeger(e.target.value)} aria-label="İkinci değer" />
        </label>
      </div>
      <div className="calc-result calc-result-grid" aria-live="polite">
        {!sonuc ? (
          <span className="conv-muted">Geçerli fiyat ve oran girin; oran 0-100 arasında olmalı.</span>
        ) : (
          <>
            <div>
              <span className="calc-result-lbl">İndirimli fiyat</span>
              <strong className="calc-out">{fmt(sonuc.yeni)}</strong>
            </div>
            <div>
              <span className="calc-result-lbl">İndirim tutarı</span>
              <strong>{fmt(sonuc.indirim)}</strong>
            </div>
            <div>
              <span className="calc-result-lbl">İndirim oranı</span>
              <strong>%{sonuc.oran.toLocaleString("tr-TR", { maximumFractionDigits: 1 })}</strong>
            </div>
          </>
        )}
      </div>
      <p className="conv-note">KDV ve diğer vergiler hesaba dahil değildir; fiyatlar vergi dahilse sonuç da vergi dahildir.</p>
    </div>
  );
}
