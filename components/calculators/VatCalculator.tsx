"use client";
import { useState } from "react";
import { parseDecimalInput } from "@/lib/parse-decimal-input";

/** KDV hesaplayıcı: KDV hariç tutardan dahil tutara veya tersine, seçilen oranla. Saf client. */
export default function VatCalculator() {
  const [mode, setMode] = useState<"haric-dahil" | "dahil-haric">("haric-dahil");
  const [amount, setAmount] = useState("1000");
  const [rate, setRate] = useState("20");

  const A = parseDecimalInput(amount);
  const r = parseDecimalInput(rate) / 100;
  const valid = Number.isFinite(A) && A > 0 && Number.isFinite(r) && r >= 0 && r < 10;

  const net = valid ? (mode === "haric-dahil" ? A : A / (1 + r)) : null;
  const vat = net === null ? null : net * r;
  const gross = net === null ? null : net + vat!;

  const fmt = (v: number) => "₺" + v.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="calc-box">
      <div className="calc-row">
        <label className="calc-field">
          <span>Hesap yönü</span>
          <select value={mode} onChange={(e) => setMode(e.target.value as typeof mode)} aria-label="KDV hesap yönü">
            <option value="haric-dahil">KDV hariç → dahil</option>
            <option value="dahil-haric">KDV dahil → hariç</option>
          </select>
        </label>
        <label className="calc-field">
          <span>{mode === "haric-dahil" ? "KDV hariç tutar (₺)" : "KDV dahil tutar (₺)"}</span>
          <input type="number" inputMode="decimal" min={0} step="any" value={amount}
            onChange={(e) => setAmount(e.target.value)} aria-label="Tutar" />
        </label>
        <label className="calc-field">
          <span>KDV oranı</span>
          <select value={rate} onChange={(e) => setRate(e.target.value)} aria-label="KDV oranı">
            <option value="1">%1</option>
            <option value="10">%10</option>
            <option value="20">%20</option>
          </select>
        </label>
      </div>
      <div className="calc-result calc-result-grid" aria-live="polite">
        {!valid ? (
          <span className="conv-muted">Geçerli bir tutar girin.</span>
        ) : (
          <>
            <div>
              <span className="calc-result-lbl">KDV hariç (net) tutar</span>
              <strong className="calc-out">{fmt(net!)}</strong>
            </div>
            <div>
              <span className="calc-result-lbl">KDV tutarı</span>
              <strong>{fmt(vat!)}</strong>
            </div>
            <div>
              <span className="calc-result-lbl">KDV dahil (brüt) tutar</span>
              <strong>{fmt(gross!)}</strong>
              <span className="conv-muted">Net tutar + KDV</span>
            </div>
          </>
        )}
      </div>
      <p className="conv-note">Oranlar ülkedeki yürürlükteki KDV dilimlerine göre seçilir; ürün veya hizmetin tabi olduğu oran değişebilir.</p>
    </div>
  );
}
