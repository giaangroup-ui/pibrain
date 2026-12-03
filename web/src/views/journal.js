import { h } from '../util.js';
import { card, icon, formDialog, safe, segmented, empty } from '../ui.js';
import { tasksInfo, habitsInfo, gaQuarters, balance, portfolio, okr, cashflow } from '../calc.js';
import { fmtDate, ymd, isoWeek, ym, fmtShort, fmtPct, fmtVnd, isNum } from '../fmt.js';

export const JTYPES = {
  morning: { label: 'Sáng', title: 'Kế hoạch buổi sáng', when: 'Mỗi sáng 06:00', period: () => ymd(), fields: [
    { k: 'focus', label: 'Mục tiêu hôm nay', type: 'textarea', rows: 2, required: true },
    { k: 'top1', label: 'Việc quan trọng #1', full: true }, { k: 'top2', label: 'Việc quan trọng #2', full: true }, { k: 'top3', label: 'Việc quan trọng #3', full: true },
    { k: 'note', label: 'Ghi chú / tin cần đọc', type: 'textarea', rows: 2 }] },
  evening: { label: 'Tối', title: 'Tổng kết buổi tối', when: 'Mỗi tối 21:00', period: () => ymd(), fields: [
    { k: 'summary', label: 'Tổng kết công việc hôm nay', type: 'textarea', rows: 3, required: true },
    { k: 'progress', label: 'Tự đánh giá tiến độ (1–5)', type: 'number', min: 1, max: 5 },
    { k: 'spending', label: 'Chi tiêu hôm nay', type: 'money' },
    { k: 'tomorrow', label: 'Vấn đề cần giải quyết ngày mai', type: 'textarea', rows: 2 }] },
  weekly: { label: 'Tuần', title: 'Tổng kết tuần (Chủ nhật)', when: 'Chủ nhật 20:00', period: () => isoWeek(), fields: [
    { k: 'summary', label: 'Tổng kết tuần', type: 'textarea', rows: 3, required: true },
    { k: 'work', label: 'Đánh giá công việc', type: 'textarea', rows: 2 }, { k: 'finance', label: 'Đánh giá tài chính', type: 'textarea', rows: 2 }, { k: 'health', label: 'Đánh giá sức khỏe', type: 'textarea', rows: 2 },
    { k: 'p1', label: 'Ưu tiên tuần tới #1', full: true }, { k: 'p2', label: 'Ưu tiên tuần tới #2', full: true }, { k: 'p3', label: 'Ưu tiên tuần tới #3', full: true }] },
  monthly: { label: 'Tháng', title: 'Báo cáo cuối tháng', when: 'Ngày cuối tháng 20:00', period: () => ym(), fields: [
    { k: 'ga', label: 'Báo cáo doanh thu GA', type: 'textarea', rows: 2 }, { k: 'assets', label: 'Báo cáo tài sản cá nhân', type: 'textarea', rows: 2 },
    { k: 'invest', label: 'Đánh giá đầu tư', type: 'textarea', rows: 2 }, { k: 'okr', label: 'Đánh giá tiến độ OKR', type: 'textarea', rows: 2, required: true }] },
  quarterly: { label: 'Quý', title: 'Đánh giá cuối quý', when: 'Cuối tháng 3/6/9/12', period: (d = new Date()) => `${d.getFullYear()}-Q${Math.ceil((d.getMonth() + 1) / 3)}`, fields: [
    { k: 'goals', label: 'Đánh giá mục tiêu', type: 'textarea', rows: 2, required: true }, { k: 'plan_vs_actual', label: 'So sánh kế hoạch – thực tế', type: 'textarea', rows: 3 },
    { k: 'adjust', label: 'Đề xuất điều chỉnh', type: 'textarea', rows: 2 }] },
};

function context(type, db) {
  const t = tasksInfo(db), hb = habitsInfo(db);
  if (type === 'morning') return [t.overdue.length ? `⚠ ${t.overdue.length} việc quá hạn: ${t.overdue.slice(0, 3).map((x) => x.title).join('; ')}` : null, t.dueSoon.length ? `Đến hạn 7 ngày: ${t.dueSoon.slice(0, 4).map((x) => `${x.title} (${fmtDate(x.due)})`).join('; ')}` : null, t.top3.length ? `★ Đã chọn: ${t.top3.map((x) => x.title).join('; ')}` : null].filter(Boolean);
  if (type === 'evening') { const done = db.task.filter((x) => x.done_at === ymd()); return [`Hoàn thành hôm nay: ${done.length ? done.map((x) => x.title).join('; ') : 'chưa đánh dấu việc nào'}`, `Còn mở: ${t.open.length} việc`]; }
  if (type === 'weekly') return [`Vận động: ${hb.exercise ?? 0}/150 phút · dậy đúng giờ ${hb.wakeOk}/${hb.wakeN} · gia đình ${hb.family} ngày`, `Việc quá hạn: ${t.overdue.length}`];
  if (type === 'monthly') { const b = balance(db), cf = cashflow(db), g = gaQuarters(db.contract), pf = portfolio(db); return [`GA đã ký ${fmtShort(g.year.signed)} · đã thu ${fmtShort(g.year.collected)}`, `Tài sản ròng ${fmtShort(b.net)} · thu/chi tháng ${fmtShort(cf.income)}/${fmtShort(cf.spend)}`, `Danh mục ${fmtShort(pf.total.value)} (${fmtPct(pf.total.retPct, 1)}) · đánh giá tháng: ${pf.monthReviewed ? 'đã' : 'chưa'}`]; }
  if (type === 'quarterly') { const o = okr(db); return [Object.entries(o).map(([k, v]) => `${k} ${isNum(v.avg) ? fmtPct(v.avg) : '—'}`).join(' · ')]; }
  return [];
}

export function journalView({ db, store, params, go }) {
  const type = JTYPES[params.t] ? params.t : (new Date().getHours() >= 17 ? (new Date().getDay() === 0 ? 'weekly' : 'evening') : 'morning');
  const J = JTYPES[type], period = J.period();
  const existing = db.journal.find((j) => j.type === type && j.date === period);
  const write = (entry) => formDialog({ title: `${J.title} · ${entry?.date || period}`, fields: J.fields, values: entry || {}, onDelete: entry ? () => store.remove(entry) : null })
    .then((v) => v && safe(() => (entry ? store.update(entry, v) : store.add('journal', { ...v, type, date: period })), 'Đã lưu nhật ký'));
  const history = db.journal.filter((j) => j.type === type).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const show = (j) => J.fields.filter((f) => j[f.k] != null && j[f.k] !== '').map((f) => h('div', { class: 'jf' }, h('span', { class: 'muted sm' }, f.label), h('div', {}, f.type === 'money' ? fmtVnd(j[f.k]) : String(j[f.k]))));
  const ctx = context(type, db);
  return h('div', { class: 'view' },
    h('div', { class: 'view-head' }, h('h1', {}, 'Nhật ký')),
    segmented(Object.entries(JTYPES).map(([k, v]) => [k, v.label]), type, (k) => go('nhat-ky', { t: k })),
    card(null, h('div', { class: 'card-head' }, h('div', {}, h('h3', { class: 'card-title' }, J.title), h('div', { class: 'muted sm' }, `${J.when} · kỳ ${period}`)),
      h('button', { class: 'btn sm primary', onclick: () => write(existing) }, icon(existing ? 'edit' : 'plus'), existing ? 'Sửa' : 'Viết')),
      ctx.length ? h('ul', { class: 'ctx' }, ctx.map((c) => h('li', {}, c))) : null,
      existing ? h('div', { class: 'jentry' }, show(existing)) : h('p', { class: 'muted sm' }, 'Chưa viết cho kỳ này.')),
    h('h2', { class: 'sec' }, 'Các kỳ trước'),
    history.filter((j) => j !== existing).length ? h('div', { class: 'list' }, history.filter((j) => j !== existing).slice(0, 30).map((j) => h('button', { class: 'item', onclick: () => write(j) }, h('div', { class: 'item-top' }, h('b', {}, j.date)), h('div', { class: 'muted sm clamp' }, J.fields.map((f) => j[f.k]).filter((v) => v != null && v !== '').map(String).join(' · '))))) : empty('Chưa có.'));
}
