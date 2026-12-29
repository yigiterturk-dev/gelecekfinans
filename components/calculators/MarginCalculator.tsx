"use client";
import { useState } from "react";
import { parseDecimalInput } from "@/lib/parse-decimal-input";

/** Kâr marjı: maliyet ↔ satış fiyatı ilişkisi; marj ve kâr katlaması ayrı ayrı gösterilir. Saf client. */
export default function MarginCalculator() {
  const [mode, setMode] = useState<"fiyattan" | "marjdan">("fiyattan");
  const [maliyet, setMaliyet] = useState("600");
  const [deger, setDeger] = useState("1000");

  const M = parseDecimalInput(maliyet);
  const D = parseDecimalInput(deger);

  const sonuc = (() => {
    if (!Number.isFinite(M) || M < 0) return null;
    if (mode === "fiyattan") {
      if (!Number.isFinite(D) || D <= 0) return null;
      const kar = D - M;
      return { satis: D, kar, marj: (kar / D) * 100, katlama: M > 0 ? ((D - M) / M) * 100 : null };
    }
    if (!Number.isFinite(D) || D <= 0 || D >= 100) return null;
    const satis = M / (1 - D / 100);
    const kar = satis - M;
    return { satis, kar, marj: D, katlama: M > 0 ? (kar / M) * 100 : null };
  })();

  const fmt = (v: number) => "₺" + v.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const yuzde = (v: number) => "%" + v.toLocaleString("tr-TR", { maximumFractionDigits: 2 });

  return (
    <div className="calc-box">
      <div className="calc-row">
        <label className="calc-field">
          <span>Hesap türü</span>
          <select value={mode} onChange={(e) => setMode(e.target.value as typeof mode)} aria-label="Marj hesap türü">
            <option value="fiyattan">Maliyet + satış fiyatı → marj</option>
            <option value="marjdan">Maliyet + hedef marj → satış fiyatı</option>
          </select>
        </label>
        <label className="calc-field">
          <span>{mode === "fiyattan" ? "Maliyet (₺)" : "Maliyet / alış (₺)"}</span>
          <input type="number" inputMode="decimal" min={0} step="any" value={maliyet} onChange={(e) => setMaliyet(e.target.value)} aria-label="Maliyet" />
        </label>
        <label className="calc-field">
          <span>{mode === "fiyattan" ? "Satış fiyatı (₺)" : "Hedef kâr marjı (%)"}</span>
          <input type="number" inputMode="decimal" min={0} step="any" value={deger} onChange={(e) => setDeger(e.target.value)} aria-label="Satış fiyatı veya marj" />
        </label>
      </div>
      <div className="calc-result calc-result-grid" aria-live="polite">
        {!sonuc ? (
          <span className="conv-muted">Geçerli değerler girin; hedef marj %100&apos;den küçük olmalı.</span>
        ) : (
          <>
            <div>
              <span className="calc-result-lbl">Kâr marjı (satış üzerinden)</span>
              <strong className="calc-out">{yuzde(sonuc.marj)}</strong>
            </div>
            <div>
              <span className="calc-result-lbl">Kâr tutarı</span>
              <strong>{fmt(sonuc.kar)}</strong>
            </div>
            <div>
              <span className="calc-result-lbl">Satış fiyatı</span>
              <strong>{fmt(sonuc.satis)}</strong>
              {sonuc.katlama !== null && <span className="conv-muted">Maliyete göre katlama: {yuzde(sonuc.katlama)}</span>}
            </div>
          </>
        )}
      </div>
      <p className="conv-note">Marj satış fiyatına, katlama maliyete göre hesaplanır; ikisi aynı sayı değildir (maliyete %100 ekleyen satışta marj %50&apos;dir).</p>
    </div>
  );
}
