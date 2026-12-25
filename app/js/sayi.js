// Türkçe sayı okuma/yazma. "1.250,5" → 1250.5 · "12,5" → 12.5 · "12.5" → 12.5 · "1.250" → 1250
export function sayiOku(s) {
  if (typeof s === 'number') return Number.isFinite(s) ? s : null;
  s = String(s ?? '').replace(/[\s₺%]/g, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  if (!/^\d*\.?\d*$/.test(s) || s === '.') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
export const sayi = (n, k = 0) =>
  n == null || !Number.isFinite(n) ? '—' : n.toLocaleString('tr-TR', { maximumFractionDigits: k, minimumFractionDigits: 0 });
export const para = (n, k = 0) =>
  n == null || !Number.isFinite(n) ? '—' : (n < 0 ? '-' : '') + '₺' + Math.abs(n).toLocaleString('tr-TR', { maximumFractionDigits: k, minimumFractionDigits: k });
export const girdi = n => (n == null ? '' : String(n).replace('.', ','));
export const tarihYaz = t => {
  if (!t) return '—';
  const [y, a, g] = t.slice(0, 10).split('-');
  return `${g}.${a}.${y}`;
};
// Yüzdeleri toplamı tam 100 olacak şekilde yuvarlar (en büyük kalan yöntemi).
export function yuzdele(sayilar) {
  const top = Object.values(sayilar).reduce((a, b) => a + b, 0);
  if (!top) return null;
  const s = Object.entries(sayilar).map(([k, v]) => ({ k, t: Math.floor((v * 100) / top), r: ((v * 100) / top) % 1 }));
  let kalan = 100 - s.reduce((a, b) => a + b.t, 0);
  [...s].sort((a, b) => b.r - a.r).forEach(x => { if (kalan-- > 0) x.t++; });
  return Object.fromEntries(s.map(x => [x.k, x.t]));
}
