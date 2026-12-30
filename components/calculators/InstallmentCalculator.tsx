"use client";
import { useState } from "react";
import { parseDecimalInput } from "@/lib/parse-decimal-input";

/** Taksit hesaplayıcı: vade farkıyla bölünmüş tutar. Saf client, oran kullanıcıdan. */
export default function InstallmentCalculator() {
  const [tutar, setTutar] = useState("12000");
  const [adet, setAdet] = useState("12");
  const [fark, setFark] = useState("0");

  const T = parseDecimalInput(tutar);
  const N = parseDecimalInput(adet);
  const F = parseDecimalInput(fark);
  const valid = Number.isFinite(T) && T > 0 && Number.isFinite(N) && N >= 1 && N <= 60 && Number.isFinite(F) && F >= 0;

  const toplam = valid ? T * (1 + F / 100) : null;
  const taksit = toplam === null ? null : toplam / Math.round(N);
  const farkTutar = toplam === null ? null : toplam - T;

  const fmt = (v: number) => "₺" + v.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="calc-box">
      <div className="calc-row">
        <label className="calc-field">
          <span>Peşin fiyat (₺)</span>
          <input type="number" inputMode="decimal" min={0} step="any" value={tutar} onChange={(e) => setTutar(e.target.value)} aria-label="Peşin fiyat" />
        </label>
        <label className="calc-field">
          <span>Taksit sayısı</span>
          <input type="number" inputMode="numeric" min={1} max={60} step="1" value={adet} onChange={(e) => setAdet(e.target.value)} aria-label="Taksit sayısı" />
        </label>
        <label className="calc-field">
          <span>Vade farkı (%, toplam)</span>
          <input type="number" inputMode="decimal" min={0} step="any" value={fark} onChange={(e) => setFark(e.target.value)} aria-label="Vade farkı" />
        </label>
      </div>
      <div className="calc-result calc-result-grid" aria-live="polite">
        {!valid ? (
          <span className="conv-muted">Tutar pozitif, taksit 1-60 arası, vade farkı 0 veya üzeri olmalı.</span>
        ) : (
          <>
            <div>
              <span className="calc-result-lbl">Aylık taksit</span>
              <strong className="calc-out">{fmt(taksit!)}</strong>
            </div>
            <div>
              <span className="calc-result-lbl">Toplam ödeme</span>
              <strong>{fmt(toplam!)}</strong>
            </div>
            <div>
              <span className="calc-result-lbl">Vade farkı tutarı</span>
              <strong>{fmt(farkTutar!)}</strong>
              <span className="conv-muted">Peşin fiyata göre fazla ödenen</span>
            </div>
          </>
        )}
      </div>
      <p className="conv-note">Vade farkı toplam tutara uygulanır (bileşik faiz değil, basit vade farkı). Banka kredilerinde faiz hesabı için kredi faizi aracını kullanın.</p>
    </div>
  );
}
