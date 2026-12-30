"use client";
import { useState } from "react";
import { parseDecimalInput } from "@/lib/parse-decimal-input";

/** Kira getirisi: konut fiyatı ve aylık kiradan brüt/net getiri, amortisman yılı. Saf client. */
export default function RentYieldCalculator() {
  const [fiyat, setFiyat] = useState("4500000");
  const [kira, setKira] = useState("18000");
  const [gider, setGider] = useState("0");

  const F = parseDecimalInput(fiyat);
  const K = parseDecimalInput(kira);
  const G = parseDecimalInput(gider) || 0;
  const valid = Number.isFinite(F) && F > 0 && Number.isFinite(K) && K >= 0;

  const brutYil = valid ? K * 12 : null;
  const netYil = brutYil === null ? null : Math.max(0, brutYil - G * 12);
  const brutOran = brutYil === null ? null : (brutYil / F) * 100;
  const netOran = netYil === null ? null : (netYil / F) * 100;
  const amortisman = netYil && netYil > 0 ? F / netYil : null;

  const fmt = (v: number) => "₺" + v.toLocaleString("tr-TR", { maximumFractionDigits: 0 });
  const yuzde = (v: number) => "%" + v.toLocaleString("tr-TR", { maximumFractionDigits: 2 });

  return (
    <div className="calc-box">
      <div className="calc-row">
        <label className="calc-field">
          <span>Konut fiyatı (₺)</span>
          <input type="number" inputMode="decimal" min={0} step="any" value={fiyat} onChange={(e) => setFiyat(e.target.value)} aria-label="Konut fiyatı" />
        </label>
        <label className="calc-field">
          <span>Aylık kira (₺)</span>
          <input type="number" inputMode="decimal" min={0} step="any" value={kira} onChange={(e) => setKira(e.target.value)} aria-label="Aylık kira" />
        </label>
        <label className="calc-field">
          <span>Aylık gider (₺, ops.)</span>
          <input type="number" inputMode="decimal" min={0} step="any" value={gider} onChange={(e) => setGider(e.target.value)} aria-label="Aylık gider" />
        </label>
      </div>
      <div className="calc-result calc-result-grid" aria-live="polite">
        {!valid ? (
          <span className="conv-muted">Konut fiyatı pozitif, kira sıfır veya üzeri olmalı.</span>
        ) : (
          <>
            <div>
              <span className="calc-result-lbl">Brüt kira getirisi</span>
              <strong className="calc-out">{yuzde(brutOran!)}</strong>
              <span className="conv-muted">Yıllık {fmt(brutYil!)}</span>
            </div>
            <div>
              <span className="calc-result-lbl">Net kira getirisi</span>
              <strong>{yuzde(netOran!)}</strong>
              <span className="conv-muted">Gider düşüldükten sonra yıllık {fmt(netYil!)}</span>
            </div>
            <div>
              <span className="calc-result-lbl">Amortisman</span>
              <strong>{amortisman ? `${amortisman.toLocaleString("tr-TR", { maximumFractionDigits: 1 })} yıl` : "—"}</strong>
              <span className="conv-muted">Kirayla kendini kaç yılda öder</span>
            </div>
          </>
        )}
      </div>
      <p className="conv-note">Getiri, bugünkü fiyat ve kiraya göre hesaplanır; kira artışı, değer artışı ve vergi dahil değildir. Karşılaştırma için ilçe sayfalarındaki kira getirisi verisine bakabilirsiniz.</p>
    </div>
  );
}
