/** Định dạng số tiền / ngày kiểu Việt Nam. null/'' = chưa có số → '—' (không bao giờ bịa số). */
export const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
export const num = (v) => (isNum(v) ? v : null);
const nf = new Intl.NumberFormat('vi-VN');
const nf2 = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });
export const fmtVnd = (v) => (isNum(v) ? nf.format(Math.round(v)) + ' đ' : '—');
export function fmtShort(v) {
  if (!isNum(v)) return '—';
  const a = Math.abs(v), s = v < 0 ? '−' : '';
  if (a >= 1e9) return s + nf2.format(a / 1e9) + ' tỷ';
  if (a >= 1e6) return s + nf2.format(a / 1e6) + ' tr';
  return s + nf.format(Math.round(a)) + ' đ';
}
export const fmtPct = (v, d = 0) => (isNum(v) ? new Intl.NumberFormat('vi-VN', { maximumFractionDigits: d }).format(v * 100) + '%' : '—');
export const fmtNum = (v) => (isNum(v) ? nf2.format(v) : '—');
/** "1,2 tỷ" → 1200000000 · "500tr" → 500000000 · "1.000.000" → 1000000 · "" → null */
export function parseMoney(input) {
  let s = String(input ?? '').trim().toLowerCase().replace(/\s+/g, '').replace(/đ|vnd|vnđ/g, '');
  if (!s) return null;
  let mul = 1;
  const suf = [[/(tỷ|ty|tỉ|ti|b)$/, 1e9], [/(triệu|trieu|tr|m)$/, 1e6], [/(nghìn|nghin|ngàn|ngan|k)$/, 1e3]];
  for (const [re, m] of suf) if (re.test(s)) { s = s.replace(re, ''); mul = m; break; }
  let neg = false; if (/^[-−]/.test(s)) { neg = true; s = s.slice(1); }
  if (!/^[\d.,]+$/.test(s)) return NaN;
  if (mul === 1) {
    // số nguyên kiểu VN: dấu . hoặc , ngăn cách nghìn; nếu chỉ có 1 dấu phẩy và ≤2 số lẻ → thập phân
    if (/^\d+,\d{1,2}$/.test(s)) s = s.replace(',', '.');
    else s = s.replace(/[.,](?=\d{3}(\D|$))/g, '').replace(',', '.');
  } else if ((s.match(/[.,]/g) || []).length === 1) s = s.replace(',', '.');
  else s = s.replace(/\./g, '').replace(',', '.');
  const n = Number(s) * mul;
  return Number.isFinite(n) ? (neg ? -n : n) : NaN;
}
export function parseNumber(input) {
  const s = String(input ?? '').trim().replace(',', '.');
  if (!s) return null;
  const n = Number(s); return Number.isFinite(n) ? n : NaN;
}
const p2 = (n) => String(n).padStart(2, '0');
export const ymd = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const ym = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}`;
export const fmtDate = (s) => { if (!s) return '—'; const [y, m, d] = String(s).split('-'); return d ? `${d}/${m}/${y}` : m ? `${m}/${y}` : s; };
export const fmtMonth = (s) => { if (!s) return '—'; const [y, m] = s.split('-'); return `T${m}/${y}`; };
export const parseYmd = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const daysBetween = (a, b) => Math.round((parseYmd(ymd(b)) - parseYmd(ymd(a))) / 864e5);
/** Thứ Hai đầu tuần (ISO) */
export const weekStart = (d = new Date()) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
export function isoWeek(d = new Date()) {
  const x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = x.getUTCDay() || 7; x.setUTCDate(x.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(x.getUTCFullYear(), 0, 1));
  return `${x.getUTCFullYear()}-W${p2(Math.ceil(((x - y0) / 864e5 + 1) / 7))}`;
}
export const quarterOf = (dateStr) => { if (!dateStr) return null; const m = Number(String(dateStr).slice(5, 7)); return m ? 'Q' + Math.ceil(m / 3) : null; };
export const toMin = (t) => { const m = /^(\d{1,2}):(\d{2})$/.exec(t || ''); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
export const WEEKDAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
export const longDate = (d = new Date()) => `${WEEKDAYS[d.getDay()]}, ${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()}`;
