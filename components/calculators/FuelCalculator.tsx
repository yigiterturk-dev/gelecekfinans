"use client";
import { useState } from "react";
import { parseDecimalInput } from "@/lib/parse-decimal-input";

/** Yakıt maliyeti: mesafe, ortalama tüketim ve litre fiyatından yol maliyeti. Saf client, fiyat kullanıcıdan. */
export default function FuelCalculator() {
  const [km, setKm] = useState("300");
  const [tuketim, setTuketim] = useState("7.5");
  const [litre, setLitre] = useState("52");

  const K = parseDecimalInput(km);
  const T = parseDecimalInput(tuketim);
  const L = parseDecimalInput(litre);
  const valid = Number.isFinite(K) && K > 0 && Number.isFinite(T) && T > 0 && Number.isFinite(L) && L >= 0;

  const litreToplam = valid ? (K * T) / 100 : null;
  const maliyet = litreToplam === null ? null : litreToplam * L;
  const kmBasi = maliyet === null ? null : maliyet / K;

  const fm = (v: number, birim = "₺") => birim + v.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="calc-box">
      <div className="calc-row">
        <label className="calc-field">
          <span>Mesafe (km)</span>
          <input type="number" inputMode="decimal" min={0} step="any" value={km} onChange={(e) => setKm(e.target.value)} aria-label="Mesafe (km)" />
        </label>
        <label className="calc-field">
          <span>Ortalama tüketim (L/100 km)</span>
          <input type="number" inputMode="decimal" min={0} step="any" value={tuketim} onChange={(e) => setTuketim(e.target.value)} aria-label="Ortalama tüketim" />
        </label>
        <label className="calc-field">
          <span>Yakıt litre fiyatı (₺)</span>
          <input type="number" inputMode="decimal" min={0} step="any" value={litre} onChange={(e) => setLitre(e.target.value)} aria-label="Litre fiyatı" />
        </label>
      </div>
      <div className="calc-result calc-result-grid" aria-live="polite">
        {!valid ? (
          <span className="conv-muted">Mesafe ve tüketim sıfırdan büyük olmalı.</span>
        ) : (
          <>
            <div>
              <span className="calc-result-lbl">Toplam yakıt maliyeti</span>
              <strong className="calc-out">{fm(maliyet!)}</strong>
            </div>
            <div>
              <span className="calc-result-lbl">Harcanan yakıt</span>
              <strong>{litreToplam!.toLocaleString("tr-TR", { maximumFractionDigits: 2 })} L</strong>
            </div>
            <div>
              <span className="calc-result-lbl">Kilometre başına</span>
              <strong>{fm(kmBasi!)}</strong>
            </div>
          </>
        )}
      </div>
      <p className="conv-note">Litre fiyatını kendiniz girersiniz; akaryakıt fiyatları il ve markaya göre değiştiği için sabit fiyat kullanılmaz.</p>
    </div>
  );
}
