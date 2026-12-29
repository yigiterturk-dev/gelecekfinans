"use client";
import { useState } from "react";
import { parseDecimalInput } from "@/lib/parse-decimal-input";

/** Yüzde hesaplayıcı: bir sayının yüzdesi, iki değer arasındaki değişim ve oran. Saf client. */
export default function PercentCalculator() {
  const [mode, setMode] = useState<"yuzdesi" | "degisim" | "oran">("yuzdesi");
  const [a, setA] = useState("2500");
  const [b, setB] = useState("15");

  const A = parseDecimalInput(a);
  const B = parseDecimalInput(b);

  const sonuc = (() => {
    if (mode === "yuzdesi") {
      if (!Number.isFinite(A) || !Number.isFinite(B)) return null;
      return { ana: A * (B / 100), etiket: `${a || 0} sayısının %${b || 0}'i` };
    }
    if (mode === "degisim") {
      if (!Number.isFinite(A) || !Number.isFinite(B) || A === 0) return null;
      return { ana: ((B - A) / Math.abs(A)) * 100, etiket: "Değişim oranı" };
    }
    if (!Number.isFinite(A) || !Number.isFinite(B) || B === 0) return null;
    return { ana: (A / B) * 100, etiket: "Oran" };
  })();

  const fmtSayi = (v: number) => v.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="calc-box">
      <div className="calc-row">
        <label className="calc-field">
          <span>Hesap türü</span>
          <select value={mode} onChange={(e) => setMode(e.target.value as typeof mode)} aria-label="Yüzde hesap türü">
            <option value="yuzdesi">Bir sayının yüzdesi</option>
            <option value="degisim">İki değer arası değişim (%)</option>
            <option value="oran">Bir sayı, diğerinin yüzde kaçı</option>
          </select>
        </label>
        <label className="calc-field">
          <span>{mode === "degisim" ? "Eski / ilk değer" : mode === "oran" ? "Pay (parça)" : "Sayı"}</span>
          <input type="number" inputMode="decimal" step="any" value={a} onChange={(e) => setA(e.target.value)} aria-label="Birinci değer" />
        </label>
        <label className="calc-field">
          <span>{mode === "yuzdesi" ? "Yüzde (%)" : mode === "degisim" ? "Yeni / son değer" : "Payda (bütün)"}</span>
          <input type="number" inputMode="decimal" step="any" value={b} onChange={(e) => setB(e.target.value)} aria-label="İkinci değer" />
        </label>
      </div>
      <div className="calc-result calc-result-grid" aria-live="polite">
        {!sonuc ? (
          <span className="conv-muted">Geçerli değerler girin (sıfıra bölme yapılamaz).</span>
        ) : (
          <>
            <div>
              <span className="calc-result-lbl">{sonuc.etiket}</span>
              <strong className="calc-out">
                {mode === "yuzdesi" ? fmtSayi(sonuc.ana) : "%" + fmtSayi(sonuc.ana)}
              </strong>
            </div>
            {mode === "degisim" && Number.isFinite(A) && Number.isFinite(B) && (
              <div>
                <span className="calc-result-lbl">Fark</span>
                <strong>{fmtSayi(B - A)}</strong>
                <span className="conv-muted">{sonuc.ana >= 0 ? "Artış" : "Azalış"}</span>
              </div>
            )}
            {mode === "yuzdesi" && Number.isFinite(A) && Number.isFinite(B) && (
              <div>
                <span className="calc-result-lbl">Kalan</span>
                <strong>{fmtSayi(A - sonuc.ana)}</strong>
                <span className="conv-muted">Sayıdan yüzde payı çıkarıldı</span>
              </div>
            )}
          </>
        )}
      </div>
      <p className="conv-note">Değişim oranı ilk değere göre hesaplanır; negatif sonuç azalış demektir.</p>
    </div>
  );
}
