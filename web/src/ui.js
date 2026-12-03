import { h, toast } from './util.js';
import { parseMoney, parseNumber, fmtVnd, fmtShort, isNum } from './fmt.js';

const S = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const I = {
  home: S('<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),
  target: S('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'),
  briefcase: S('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>'),
  wallet: S('<path d="M3 7a2 2 0 0 1 2-2h13v4"/><rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="16.5" cy="13.5" r="1.3"/>'),
  chart: S('<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>'),
  calendar: S('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>'),
  book: S('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>'),
  spark: S('<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>'),
  gear: S('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  plus: S('<path d="M12 5v14M5 12h14"/>'),
  edit: S('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z"/>'),
  trash: S('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>'),
  star: S('<path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>'),
  check: S('<path d="M20 6L9 17l-5-5"/>'),
  bell: S('<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>'),
  download: S('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5M12 15V3"/>'),
  upload: S('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5M12 3v12"/>'),
  logout: S('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'),
  send: S('<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/>'),
  copy: S('<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'),
  alert: S('<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>'),
  bulb: S('<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>'),
  x: S('<path d="M18 6L6 18M6 6l12 12"/>'),
};
export const icon = (name, cls = 'ic') => h('span', { class: cls, html: I[name] || '' });

export const card = (title, ...kids) => h('section', { class: 'card' }, title ? h('h3', { class: 'card-title' }, title) : null, ...kids);
export function progress(p, { tone = 'blue', label } = {}) {
  const v = isNum(p) ? Math.max(0, Math.min(1, p)) : 0;
  return h('div', { class: 'prog' + (isNum(p) ? '' : ' empty'), role: 'progressbar', 'aria-valuenow': Math.round(v * 100), 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': label || '' },
    h('div', { class: `prog-bar ${tone}`, style: `width:${(v * 100).toFixed(1)}%` }));
}
export const empty = (text, action) => h('div', { class: 'empty' }, h('p', {}, text), action || null);
export const stat = (label, value, sub, tone) => h('div', { class: 'stat' + (tone ? ' ' + tone : '') }, h('div', { class: 'stat-l' }, label), h('div', { class: 'stat-v' }, value), sub ? h('div', { class: 'stat-s' }, sub) : null);
export function segmented(items, active, onPick) {
  return h('nav', { class: 'seg', role: 'tablist' }, items.map(([k, label]) => h('button', { type: 'button', role: 'tab', class: k === active ? 'on' : '', 'aria-selected': k === active, onclick: () => onPick(k) }, label)));
}
export function money(v, short = true) { return short ? fmtShort(v) : fmtVnd(v); }

/** Hộp thoại form chung. fields: [{k,label,type,options,hint,required,placeholder,full}] → Promise<object|null> */
export function formDialog({ title, fields, values = {}, submit = 'Lưu', onDelete, note }) {
  return new Promise((resolve) => {
    const inputs = {};
    const err = h('div', { class: 'form-err', role: 'alert' });
    const close = (v) => { dlg.close(); dlg.remove(); resolve(v); };
    const rows = fields.map((f) => {
      const v = values[f.k];
      let el, extra = null;
      if (f.type === 'textarea') el = h('textarea', { class: 'input ta', rows: f.rows || 3, placeholder: f.placeholder || '' }, v ?? '');
      else if (f.type === 'select') el = h('select', { class: 'input' }, (f.blank !== false ? [h('option', { value: '' }, '— chọn —')] : []), f.options.map((o) => { const [val, lab] = Array.isArray(o) ? o : [o, o]; return h('option', { value: val, selected: String(v ?? f.default ?? '') === String(val) }, lab); }));
      else if (f.type === 'check') el = h('input', { type: 'checkbox', class: 'chk', checked: !!v });
      else if (f.type === 'money') {
        el = h('input', { class: 'input', type: 'text', inputmode: 'decimal', autocomplete: 'off', placeholder: f.placeholder || 'VD: 1,2 tỷ · 350tr · 15.000.000', value: isNum(v) ? new Intl.NumberFormat('vi-VN').format(v) : '' });
        extra = h('div', { class: 'hint money-prev' });
        const upd = () => { const n = parseMoney(el.value); extra.textContent = n == null ? (f.hint || 'Để trống nếu chưa có số') : Number.isNaN(n) ? 'Số chưa đúng' : `= ${fmtVnd(n)}`; extra.classList.toggle('bad', Number.isNaN(n)); };
        el.addEventListener('input', upd); upd();
      } else el = h('input', { class: 'input', type: f.type === 'number' ? 'text' : (f.type || 'text'), inputmode: f.type === 'number' ? 'decimal' : null, placeholder: f.placeholder || '', value: v ?? (f.default ?? ''), min: f.min, max: f.max, step: f.step });
      inputs[f.k] = el;
      return h('label', { class: 'field' + (f.full || f.type === 'textarea' ? ' full' : '') + (f.type === 'check' ? ' check' : '') },
        h('span', { class: 'field-l' }, f.label, f.required ? h('b', { class: 'req' }, ' *') : null), el, extra || (f.hint && f.type !== 'money' ? h('div', { class: 'hint' }, f.hint) : null));
    });
    const form = h('form', { method: 'dialog', class: 'form', onsubmit: (e) => {
      e.preventDefault(); err.textContent = '';
      const out = {};
      for (const f of fields) {
        const el = inputs[f.k];
        let v;
        if (f.type === 'check') v = el.checked;
        else if (f.type === 'money') { v = parseMoney(el.value); if (Number.isNaN(v)) { err.textContent = `«${f.label}»: số tiền chưa đúng`; el.focus(); return; } }
        else if (f.type === 'number') { v = parseNumber(el.value); if (Number.isNaN(v)) { err.textContent = `«${f.label}»: cần là số`; el.focus(); return; } if (v != null && f.min != null && v < f.min) v = f.min; if (v != null && f.max != null && v > f.max) v = f.max; }
        else v = el.value.trim();
        if (f.required && (v === '' || v == null)) { err.textContent = `Hãy nhập «${f.label}»`; el.focus(); return; }
        out[f.k] = v === '' ? null : v;
      }
      close(out);
    } },
      h('div', { class: 'form-grid' }, rows), note ? h('p', { class: 'hint note' }, note) : null, err,
      h('div', { class: 'form-actions' },
        onDelete ? h('button', { type: 'button', class: 'btn danger', onclick: async () => { if (await confirmDialog('Xoá mục này? Không thể hoàn tác.')) { await onDelete(); close(null); } } }, icon('trash'), 'Xoá') : null,
        h('span', { class: 'grow' }),
        h('button', { type: 'button', class: 'btn', onclick: () => close(null) }, 'Huỷ'),
        h('button', { type: 'submit', class: 'btn primary' }, submit)));
    const dlg = h('dialog', { class: 'dlg', 'aria-label': title, oncancel: (e) => { e.preventDefault(); close(null); } },
      h('div', { class: 'dlg-head' }, h('h2', {}, title), h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Đóng', onclick: () => close(null) }, icon('x'))), form);
    document.body.append(dlg); dlg.showModal();
    setTimeout(() => form.querySelector('input:not([type=checkbox]),textarea,select')?.focus(), 30);
  });
}
export function confirmDialog(text, ok = 'Đồng ý') {
  return new Promise((resolve) => {
    const close = (v) => { d.close(); d.remove(); resolve(v); };
    const d = h('dialog', { class: 'dlg small', oncancel: (e) => { e.preventDefault(); close(false); } }, h('p', { class: 'confirm-t' }, text),
      h('div', { class: 'form-actions' }, h('span', { class: 'grow' }), h('button', { class: 'btn', onclick: () => close(false) }, 'Huỷ'), h('button', { class: 'btn primary', onclick: () => close(true) }, ok)));
    document.body.append(d); d.showModal();
  });
}
/** Bọc thao tác lưu: báo lỗi tiếng Việt */
export async function safe(fn, okMsg) {
  try { const r = await fn(); if (okMsg) toast(okMsg); return r; } catch (e) { console.warn(e); toast('Lỗi: ' + (e?.message || e)); return null; }
}
