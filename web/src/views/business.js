import { h } from '../util.js';
import { card, progress, icon, formDialog, safe, segmented, stat, empty } from '../ui.js';
import { entityTotals, gaQuarters, receivable, profit, contractQuarter } from '../calc.js';
import { fmtShort, fmtVnd, fmtPct, fmtDate, isNum, quarterOf } from '../fmt.js';
import { ENTITIES, CONTRACT_STATUS, MIN_CONTRACTS } from '../charter.js';

function fields(entity) {
  const ga = entity === 'GA';
  return [
    { k: 'code', label: ga ? 'Số HĐ' : 'Mã dự án' },
    { k: 'client', label: ga ? 'Khách hàng' : 'Dự án / đối tác', required: true },
    { k: 'scope', label: 'Hạng mục', full: true },
    ...(ga ? [] : [{ k: 'role', label: 'Vai trò của anh' }]),
    { k: 'signed_date', label: 'Ngày ký', type: 'date' },
    { k: 'quarter', label: 'Quý ghi nhận 2027', type: 'select', options: ['Q1', 'Q2', 'Q3', 'Q4'], hint: 'Để trống = tự lấy theo ngày ký (nếu ký năm 2027)' },
    { k: 'status', label: 'Trạng thái', type: 'select', options: CONTRACT_STATUS },
    { k: 'signed_value', label: ga ? 'Giá trị ký' : 'Giá trị (tổng)', type: 'money' },
    { k: 'realized', label: 'Doanh thu đã thực hiện', type: 'money' },
    { k: 'collected', label: ga ? 'Tiền đã thu' : 'Đã nhận', type: 'money' },
    { k: 'cost', label: 'Chi phí', type: 'money' },
    ...(ga ? [] : [{ k: 'my_share', label: 'Phần của anh', type: 'money' }, { k: 'rights', label: 'Trách nhiệm / quyền lợi', type: 'textarea', rows: 2 }]),
    { k: 'note', label: 'Ghi chú', type: 'textarea', rows: 2 },
  ];
}

export function businessView({ db, store, params, go }) {
  const entity = ENTITIES[params.entity] ? params.entity : 'GA';
  const E = ENTITIES[entity];
  const x = entityTotals(db.contract, entity);
  const list = db.contract.filter((c) => c.entity === entity).sort((a, b) => String(b.signed_date || '').localeCompare(String(a.signed_date || '')));
  const edit = (c) => formDialog({ title: `${c ? 'Sửa' : 'Thêm'} hợp đồng · ${E.name}`, fields: fields(entity), values: c || { status: 'Đã ký' }, onDelete: c ? () => store.remove(c) : null,
    note: 'Công nợ = Giá trị ký − Đã thu · Lợi nhuận = Đã thực hiện − Chi phí (tự tính). Ô trống = chưa có số.' })
    .then((v) => v && safe(() => (c ? store.update(c, v) : store.add('contract', { ...v, entity })), 'Đã lưu hợp đồng'));

  let gaBlock = null;
  if (entity === 'GA') {
    const gq = gaQuarters(db.contract);
    gaBlock = card('Kế hoạch doanh thu GA 2027 (mục tiêu vs thực tế)',
      h('div', { class: 'table-wrap' }, h('table', { class: 'tbl' },
        h('thead', {}, h('tr', {}, ['Quý', 'Mục tiêu', 'Đã ký', 'Đã thực hiện', 'Đã thu', '% ký', 'Số HĐ'].map((t) => h('th', {}, t)))),
        h('tbody', {}, gq.rows.map((r) => h('tr', {}, h('td', {}, h('b', {}, r.q), h('div', { class: 'muted xs' }, r.theme)), h('td', {}, fmtShort(r.target)), h('td', {}, fmtShort(r.signed)), h('td', {}, fmtShort(r.realized)), h('td', {}, fmtShort(r.collected)),
          h('td', {}, h('div', { class: 'pct-cell' }, isNum(r.pSigned) ? fmtPct(r.pSigned) : '—', progress(r.pSigned))), h('td', {}, r.count)))),
        h('tfoot', {}, h('tr', {}, h('td', {}, 'Cả năm'), h('td', {}, '5 tỷ'), h('td', {}, fmtShort(gq.year.signed)), h('td', {}, fmtShort(gq.year.realized)), h('td', {}, fmtShort(gq.year.collected)), h('td', {}, isNum(gq.year.pSigned) ? fmtPct(gq.year.pSigned) : '—'), h('td', {}, `${gq.year.count}/${MIN_CONTRACTS}`))))),
      h('p', { class: 'hint' }, 'Đã ký ≠ đã thực hiện ≠ đã thu ≠ lợi nhuận — theo dõi tách riêng.'));
  }

  return h('div', { class: 'view' },
    h('div', { class: 'view-head' }, h('h1', {}, 'Kinh doanh'), h('button', { class: 'btn sm primary', onclick: () => edit(null) }, icon('plus'), 'Thêm hợp đồng')),
    segmented(Object.entries(ENTITIES).map(([k, v]) => [k, v.name]), entity, (k) => go('kinh-doanh', { entity: k })),
    h('div', { class: 'ent-banner', style: `--c:${E.color}` }, h('b', {}, E.full), h('p', {}, E.role)),
    card(null, h('div', { class: 'stats' }, stat('Số HĐ', String(x.count), `${x.active} đang chạy`), stat(entity === 'GA' ? 'Đã ký' : 'Giá trị', fmtShort(x.signed)), stat('Đã thực hiện', fmtShort(x.realized)),
      stat(entity === 'GA' ? 'Đã thu' : 'Đã nhận', fmtShort(x.collected)), stat('Công nợ phải thu', fmtShort(x.receivable), null, isNum(x.receivable) && x.receivable > 0 ? 'warn' : ''), stat('Chi phí', fmtShort(x.cost)),
      stat('Lợi nhuận', fmtShort(x.profit), null, 'hl'), ...(entity === 'GA' ? [] : [stat('Phần của anh', fmtShort(x.my_share))]))),
    gaBlock,
    h('h2', { class: 'sec' }, `Hợp đồng ${E.name} (${list.length})`),
    list.length ? h('div', { class: 'list' }, list.map((c) => h('button', { class: 'item', onclick: () => edit(c) },
      h('div', { class: 'item-top' }, h('b', {}, [c.code, c.client].filter(Boolean).join(' · ')), c.status ? h('span', { class: 'badge' }, c.status) : null),
      h('div', { class: 'muted sm' }, [c.scope, c.role, c.signed_date ? 'ký ' + fmtDate(c.signed_date) : null, contractQuarter(c)].filter(Boolean).join(' · ')),
      h('div', { class: 'item-nums' }, h('span', {}, 'Ký ', h('b', {}, fmtShort(c.signed_value))), h('span', {}, 'Thực hiện ', h('b', {}, fmtShort(c.realized))), h('span', {}, 'Thu ', h('b', {}, fmtShort(c.collected))),
        h('span', {}, 'Nợ ', h('b', {}, fmtShort(receivable(c)))), h('span', {}, 'LN ', h('b', {}, fmtShort(profit(c)))))))) : empty(`Chưa có hợp đồng ${E.name}.`, h('button', { class: 'btn sm primary', onclick: () => edit(null) }, icon('plus'), 'Thêm hợp đồng đầu tiên')));
}
