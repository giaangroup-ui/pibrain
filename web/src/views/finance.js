import { h } from '../util.js';
import { card, progress, icon, formDialog, safe, stat, empty } from '../ui.js';
import { balance, cashflow, cfIncome, cfSpend } from '../calc.js';
import { fmtShort, fmtVnd, fmtPct, fmtDate, fmtMonth, isNum, ym, ymd } from '../fmt.js';
import { ASSET_TYPES, INCOME_KEYS, SPEND_KEYS } from '../charter.js';

const ASSET_F = [{ k: 'type', label: 'Loại', type: 'select', options: ASSET_TYPES, required: true }, { k: 'name', label: 'Mô tả', required: true }, { k: 'value', label: 'Giá trị', type: 'money', required: true }, { k: 'valued_at', label: 'Ngày định giá', type: 'date' }, { k: 'note', label: 'Ghi chú', type: 'textarea', rows: 2 }];
const LIAB_F = [{ k: 'name', label: 'Khoản nợ', required: true }, { k: 'lender', label: 'Bên cho vay' }, { k: 'balance', label: 'Dư nợ', type: 'money', required: true }, { k: 'rate', label: 'Lãi suất (%/năm)', type: 'number', placeholder: 'VD: 8,5' }, { k: 'term', label: 'Kỳ hạn', type: 'select', options: ['Ngắn hạn', 'Dài hạn'] }, { k: 'monthly_payment', label: 'Trả hàng tháng', type: 'money' }, { k: 'due_date', label: 'Ngày đáo hạn', type: 'date' }];
const SNAP_F = [{ k: 'month', label: 'Tháng', type: 'month', required: true }, { k: 'assets', label: 'Tổng tài sản', type: 'money', required: true }, { k: 'liabilities', label: 'Tổng nợ', type: 'money' }, { k: 'note', label: 'Ghi chú', type: 'textarea', rows: 2 }];
const CF_F = [{ k: 'month', label: 'Tháng', type: 'month', required: true, full: true },
  ...INCOME_KEYS.map(([k, l]) => ({ k: 'in_' + k, label: l, type: 'money' })),
  ...SPEND_KEYS.map(([k, l]) => ({ k: 'sp_' + k, label: 'Chi tiêu — ' + l, type: 'money' }))];

export function financeView({ db, store }) {
  const b = balance(db), cf = cashflow(db), st = db.settings;
  const crud = (kind, F, title) => (it, defaults = {}) => formDialog({ title: `${it ? 'Sửa' : 'Thêm'} ${title}`, fields: F, values: it || defaults, onDelete: it ? () => store.remove(it) : null })
    .then((v) => v && safe(() => (it ? store.update(it, v) : store.add(kind, v)), 'Đã lưu'));
  const editAsset = crud('asset', ASSET_F, 'tài sản'), editLiab = crud('liability', LIAB_F, 'khoản nợ'), editSnap = crud('snapshot', SNAP_F, 'số chốt tháng');
  const editCf = (m) => {
    const vals = m ? { month: m.month, ...Object.fromEntries(INCOME_KEYS.map(([k]) => ['in_' + k, m.income?.[k]])), ...Object.fromEntries(SPEND_KEYS.map(([k]) => ['sp_' + k, m.spend?.[k]])) } : { month: ym() };
    return formDialog({ title: m ? 'Sửa dòng tiền tháng' : 'Nhập dòng tiền tháng', fields: CF_F, values: vals, onDelete: m ? () => store.remove(m) : null, note: 'Thu nhập GA / HP-DESIGN / GG / Đầu tư / Khác luôn tách riêng.' }).then((v) => {
      if (!v) return;
      const data = { month: v.month, income: Object.fromEntries(INCOME_KEYS.map(([k]) => [k, v['in_' + k]])), spend: Object.fromEntries(SPEND_KEYS.map(([k]) => [k, v['sp_' + k]])) };
      const dup = !m && db.cashflow.find((x) => x.month === v.month);
      return safe(() => (m ? store.update(m, data) : dup ? store.update(dup, data) : store.add('cashflow', data)), 'Đã lưu dòng tiền');
    });
  };
  const editBaseline = () => formDialog({ title: 'Mốc đầu kỳ & quỹ dự phòng', values: st, fields: [
    { k: 'baseline_networth', label: 'Tài sản ròng đầu kỳ (đầu năm 2027)', type: 'money', hint: 'Để trống = lấy số chốt tháng đầu tiên của 2027' },
    { k: 'baseline_date', label: 'Ngày chốt đầu kỳ', type: 'date' },
    { k: 'avg_spend', label: 'Chi tiêu tháng bình quân', type: 'money', hint: 'Để trống = tính trung bình các tháng đã nhập' },
    { k: 'emergency_fund', label: 'Quỹ dự phòng hiện có', type: 'money' }] }).then((v) => v && safe(() => store.setSettings(v), 'Đã lưu'));
  const snapNow = () => {
    if (b.current?.source !== 'live') return editSnap(null, { month: ym() });
    return editSnap(null, { month: ym(), assets: b.assets, liabilities: b.liabilities, note: 'Chốt từ danh sách tài sản / nợ ngày ' + fmtDate(ymd()) });
  };

  const nwCard = card('Tài sản ròng · mục tiêu +20%',
    h('div', { class: 'stats' }, stat('Tổng tài sản', fmtShort(b.assets)), stat('Tổng nợ', fmtShort(b.liabilities)), stat('Tài sản ròng', fmtShort(b.net), null, 'hl'),
      stat('Đầu kỳ', fmtShort(b.baseline?.net), b.baseline?.date ? fmtDate(b.baseline.date) : null), stat('Mục tiêu cuối 2027', fmtShort(b.target)), stat('Tăng trưởng', b.growth != null ? fmtPct(b.growth, 1) : '—', 'mục tiêu 20%')),
    progress(b.progress, { tone: 'gold' }),
    h('div', { class: 'row gap' }, h('button', { class: 'btn sm', onclick: editBaseline }, icon('edit'), 'Mốc đầu kỳ'), h('button', { class: 'btn sm', onclick: snapNow }, icon('check'), 'Chốt số tháng này')),
    b.snaps.length ? h('div', { class: 'table-wrap' }, h('table', { class: 'tbl' }, h('thead', {}, h('tr', {}, ['Tháng', 'Tài sản', 'Nợ', 'Ròng', ''].map((t) => h('th', {}, t)))),
      h('tbody', {}, [...b.snaps].reverse().map((s) => h('tr', {}, h('td', {}, fmtMonth(s.month)), h('td', {}, fmtShort(s.assets)), h('td', {}, fmtShort(s.liabilities)), h('td', {}, h('b', {}, fmtShort(isNum(s.assets) ? s.assets - (s.liabilities ?? 0) : null))),
        h('td', {}, h('button', { class: 'icon-btn sm', 'aria-label': 'Sửa', onclick: () => editSnap(s) }, icon('edit')))))))) : h('p', { class: 'hint' }, 'Mỗi cuối tháng bấm «Chốt số tháng này» để lưu lịch sử tài sản ròng.'));

  const efCard = card('Quỹ dự phòng = 6 tháng chi tiêu',
    h('div', { class: 'stats' }, stat('Chi tiêu bình quân/tháng', fmtShort(cf.avgSpend), cf.avgSource === 'settings' ? 'anh nhập' : cf.avgSource), stat('Mục tiêu quỹ', fmtShort(cf.efTarget)), stat('Hiện có', fmtShort(cf.efNow), cf.efMonths != null ? `≈ ${cf.efMonths.toFixed(1).replace('.', ',')} tháng` : null, 'hl')),
    progress(cf.efProgress, { tone: 'green' }),
    cf.efTarget == null || cf.efNow == null ? h('p', { class: 'hint' }, 'Cần chi tiêu tháng (nhập dòng tiền hoặc số bình quân) và số quỹ hiện có. ', h('button', { class: 'link', onclick: editBaseline }, 'Nhập')) : null);

  const lst = (items, render, onAdd, emptyText) => items.length ? h('div', { class: 'list' }, items.map(render)) : empty(emptyText, h('button', { class: 'btn sm primary', onclick: () => onAdd(null) }, icon('plus'), 'Thêm'));
  const assets = card(null, h('div', { class: 'card-head' }, h('h3', { class: 'card-title' }, `Tài sản · ${fmtShort(b.current?.source === 'live' ? b.assets : null)}`), h('button', { class: 'btn sm', onclick: () => editAsset(null) }, icon('plus'), 'Thêm')),
    lst(db.asset, (a) => h('button', { class: 'item row-item', onclick: () => editAsset(a) }, h('div', { class: 'grow' }, h('b', {}, a.name), h('div', { class: 'muted sm' }, [a.type, a.valued_at ? fmtDate(a.valued_at) : null].filter(Boolean).join(' · '))), h('b', { class: 'amt' }, fmtShort(a.value))), editAsset, 'Chưa có tài sản nào.'),
    h('p', { class: 'hint' }, 'Tổng tài sản = tổng danh sách này (như file Dữ liệu nền). Khoản đầu tư muốn tính vào tài sản ròng thì ghi thêm ở đây với loại Chứng khoán / BĐS.'));
  const liabs = card(null, h('div', { class: 'card-head' }, h('h3', { class: 'card-title' }, `Nợ · ${fmtShort(b.current?.source === 'live' ? b.liabilities : null)}`), h('button', { class: 'btn sm', onclick: () => editLiab(null) }, icon('plus'), 'Thêm')),
    lst(db.liability, (l) => h('button', { class: 'item row-item', onclick: () => editLiab(l) }, h('div', { class: 'grow' }, h('b', {}, l.name), h('div', { class: 'muted sm' }, [l.lender, l.term, isNum(l.rate) ? `${String(l.rate).replace('.', ',')}%/năm` : null, l.due_date ? 'đáo hạn ' + fmtDate(l.due_date) : null].filter(Boolean).join(' · '))), h('b', { class: 'amt' + (l.term === 'Ngắn hạn' ? ' warn' : '') }, fmtShort(l.balance))), editLiab, 'Chưa ghi khoản nợ nào.'));

  const months = [...cf.months].reverse();
  const cfCard = card(null, h('div', { class: 'card-head' }, h('h3', { class: 'card-title' }, 'Dòng tiền & chi tiêu theo tháng'), h('button', { class: 'btn sm', onclick: () => editCf(null) }, icon('plus'), 'Nhập tháng')),
    months.length ? h('div', { class: 'table-wrap' }, h('table', { class: 'tbl' }, h('thead', {}, h('tr', {}, ['Tháng', 'Tổng thu', 'Tổng chi', 'Ròng', ''].map((t) => h('th', {}, t)))),
      h('tbody', {}, months.map((m) => { const i = cfIncome(m), s = cfSpend(m); return h('tr', {}, h('td', {}, fmtMonth(m.month)), h('td', {}, fmtShort(i)), h('td', {}, fmtShort(s)), h('td', { class: isNum(i) && isNum(s) && i - s < 0 ? 'neg' : '' }, isNum(i) && isNum(s) ? fmtShort(i - s) : '—'), h('td', {}, h('button', { class: 'icon-btn sm', 'aria-label': 'Sửa', onclick: () => editCf(m) }, icon('edit')))); })))) : empty('Chưa nhập dòng tiền tháng nào.', h('button', { class: 'btn sm primary', onclick: () => editCf(null) }, icon('plus'), 'Nhập tháng này')),
    isNum(cf.journalSpend) ? h('p', { class: 'hint' }, `Chi tiêu ghi trong nhật ký tối tháng này: ${fmtVnd(cf.journalSpend)}`) : null);

  return h('div', { class: 'view' }, h('div', { class: 'view-head' }, h('h1', {}, 'Tài chính cá nhân')),
    h('div', { class: 'grid2' }, nwCard, efCard), h('div', { class: 'grid2' }, assets, liabs), cfCard);
}
