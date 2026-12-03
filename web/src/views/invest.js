import { h } from '../util.js';
import { card, icon, formDialog, safe, stat, empty, segmented } from '../ui.js';
import { portfolio, invReturn, invReturnPct } from '../calc.js';
import { fmtShort, fmtPct, fmtDate, fmtNum, isNum, ymd, fmtMonth } from '../fmt.js';
import { FUNDING } from '../charter.js';

const F = [
  { k: 'type', label: 'Loại', type: 'select', options: [['CK', 'Chứng khoán'], ['BĐS', 'Bất động sản']], required: true, blank: false },
  { k: 'symbol', label: 'Mã / tài sản', required: true, placeholder: 'VD: FPT · Đất nền Long An' },
  { k: 'capital', label: 'Số vốn', type: 'money', required: true },
  { k: 'date', label: 'Thời điểm đầu tư', type: 'date' },
  { k: 'buy_price', label: 'Giá mua', type: 'money', hint: 'Giá / cổ phiếu hoặc giá mua BĐS' },
  { k: 'quantity', label: 'Khối lượng', type: 'number' },
  { k: 'current_value', label: 'Giá trị hiện tại', type: 'money' },
  { k: 'valued_at', label: 'Ngày cập nhật giá trị', type: 'date' },
  { k: 'funding', label: 'Nguồn vốn', type: 'select', options: FUNDING, hint: 'Nguyên tắc: không dùng vay ngắn hạn để đầu tư' },
  { k: 'status', label: 'Trạng thái', type: 'select', options: ['Đang nắm giữ', 'Đã thoái vốn'], default: 'Đang nắm giữ', blank: false },
  { k: 'reason', label: 'Lý do đầu tư', type: 'textarea', rows: 2 },
  { k: 'risk', label: 'Rủi ro', type: 'textarea', rows: 2 },
  { k: 'exit_plan', label: 'Kế hoạch thoái vốn', type: 'textarea', rows: 2 },
  { k: 'note', label: 'Hiệu quả thực tế / ghi chú', type: 'textarea', rows: 2 },
];

export function investView({ db, store, params, go }) {
  const pf = portfolio(db);
  const filter = ['CK', 'BĐS'].includes(params.type) ? params.type : 'all';
  const edit = (it) => formDialog({ title: it ? `Sửa khoản đầu tư · ${it.symbol}` : 'Thêm khoản đầu tư', fields: F, values: it || { type: 'CK', status: 'Đang nắm giữ' }, onDelete: it ? () => store.remove(it) : null,
    note: 'Lãi/lỗ = Giá trị hiện tại − Số vốn (tự tính). PI không đưa ra quyết định mua/bán thay anh.' }).then((v) => v && safe(() => (it ? store.update(it, v) : store.add('investment', v)), 'Đã lưu khoản đầu tư'));
  const review = (type) => formDialog({ title: type === 'month' ? `Đánh giá danh mục ${fmtMonth(pf.month)}` : `Cân bằng danh mục ${pf.q.replace('-', ' ')}`, values: { date: ymd() }, fields: [
    { k: 'date', label: 'Ngày', type: 'date', required: true },
    { k: 'emotion_check', label: 'Quyết định có dựa trên cảm xúc không?', type: 'select', options: ['Không — theo kế hoạch', 'Có phần cảm xúc — cần xem lại'] },
    { k: 'note', label: type === 'month' ? 'Nhận xét: khoản nào đúng / sai kỳ vọng, rủi ro mới' : 'Tỷ lệ trước/sau, khoản điều chỉnh', type: 'textarea', rows: 4, required: true }] })
    .then((v) => v && safe(() => store.add('inv_review', { ...v, type, period: type === 'month' ? pf.month : pf.q }), 'Đã ghi nhận'));

  const items = pf.open.concat(db.investment.filter((i) => i.status === 'Đã thoái vốn')).filter((i) => filter === 'all' || i.type === filter);
  const reviews = [...db.inv_review].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 8);

  return h('div', { class: 'view' },
    h('div', { class: 'view-head' }, h('h1', {}, 'Đầu tư'), h('button', { class: 'btn sm primary', onclick: () => edit(null) }, icon('plus'), 'Thêm khoản')),
    h('div', { class: 'callout soft' }, h('b', {}, 'Nguyên tắc: '), 'không dùng vay ngắn hạn · duy trì quỹ dự phòng · không đầu tư theo cảm xúc · đánh giá hàng tháng · cân bằng mỗi quý. PI chỉ phân tích, không quyết định mua bán thay anh.'),
    pf.shortLoan.length ? h('div', { class: 'callout bad' }, icon('alert'), ` Vi phạm nguyên tắc: ${pf.shortLoan.map((i) => i.symbol).join(', ')} dùng vốn vay ngắn hạn.`) : null,
    card(null, h('div', { class: 'stats' }, stat('Tổng vốn', fmtShort(pf.total.capital)), stat('Giá trị hiện tại', fmtShort(pf.total.value), null, 'hl'),
      stat('Lãi / lỗ', fmtShort(pf.total.ret), isNum(pf.total.retPct) ? fmtPct(pf.total.retPct, 1) : null, isNum(pf.total.ret) ? (pf.total.ret >= 0 ? 'good' : 'bad') : ''),
      stat('Chứng khoán', fmtShort(pf.CK.value), `${pf.CK.count} mã`), stat('Bất động sản', fmtShort(pf.BDS.value), `${pf.BDS.count} tài sản`))),
    h('div', { class: 'grid2' },
      h('div', { class: 'remind' + (pf.monthReviewed ? ' done' : '') }, icon(pf.monthReviewed ? 'check' : 'bell'), h('div', { class: 'grow' }, h('b', {}, `Đánh giá tháng ${pf.month.slice(5)}/${pf.month.slice(0, 4)}`), h('div', { class: 'muted sm' }, pf.monthReviewed ? 'Đã đánh giá' : 'Chưa đánh giá — nguyên tắc hàng tháng')), h('button', { class: 'btn sm', onclick: () => review('month') }, pf.monthReviewed ? 'Ghi thêm' : 'Đánh giá')),
      h('div', { class: 'remind' + (pf.quarterRebalanced ? ' done' : pf.lastMonthOfQ ? ' due' : '') }, icon(pf.quarterRebalanced ? 'check' : 'bell'), h('div', { class: 'grow' }, h('b', {}, `Cân bằng ${pf.q.replace('-', ' ')}`), h('div', { class: 'muted sm' }, pf.quarterRebalanced ? 'Đã cân bằng' : pf.lastMonthOfQ ? 'Tháng cuối quý — đến hạn' : 'Làm vào tháng cuối quý')), h('button', { class: 'btn sm', onclick: () => review('quarter') }, 'Ghi nhận'))),
    segmented([['all', 'Tất cả'], ['CK', 'Chứng khoán'], ['BĐS', 'Bất động sản']], filter, (k) => go('dau-tu', { type: k })),
    items.length ? h('div', { class: 'list' }, items.map((i) => { const r = invReturn(i), rp = invReturnPct(i); return h('button', { class: 'item' + (i.status === 'Đã thoái vốn' ? ' dim' : ''), onclick: () => edit(i) },
      h('div', { class: 'item-top' }, h('b', {}, i.symbol), h('span', { class: 'badge' }, i.type === 'CK' ? 'Chứng khoán' : 'BĐS'), i.funding === 'Vay ngắn hạn' ? h('span', { class: 'badge bad' }, 'Vay ngắn hạn') : null, i.status === 'Đã thoái vốn' ? h('span', { class: 'badge' }, 'Đã thoái vốn') : null, h('span', { class: 'grow' }), h('b', { class: isNum(r) ? (r >= 0 ? 'pos' : 'neg') : '' }, isNum(r) ? `${r >= 0 ? '+' : ''}${fmtShort(r)} (${fmtPct(rp, 1)})` : '—')),
      h('div', { class: 'item-nums' }, h('span', {}, 'Vốn ', h('b', {}, fmtShort(i.capital))), h('span', {}, 'Hiện tại ', h('b', {}, fmtShort(i.current_value))), i.buy_price != null ? h('span', {}, 'Giá mua ', h('b', {}, fmtShort(i.buy_price))) : null, i.quantity != null ? h('span', {}, 'KL ', h('b', {}, fmtNum(i.quantity))) : null, i.date ? h('span', {}, fmtDate(i.date)) : null),
      i.reason ? h('div', { class: 'muted sm clamp' }, 'Lý do: ' + i.reason) : null, i.risk ? h('div', { class: 'muted sm clamp' }, 'Rủi ro: ' + i.risk) : null, i.exit_plan ? h('div', { class: 'muted sm clamp' }, 'Thoái vốn: ' + i.exit_plan) : null); }))
      : empty('Chưa có khoản đầu tư nào.', h('button', { class: 'btn sm primary', onclick: () => edit(null) }, icon('plus'), 'Thêm khoản đầu tư')),
    reviews.length ? card('Nhật ký đánh giá danh mục', h('ul', { class: 'log' }, reviews.map((r) => h('li', {}, h('b', {}, `${r.type === 'month' ? 'Tháng' : 'Quý'} ${r.period} · ${fmtDate(r.date)}`), h('div', {}, r.note || ''), r.emotion_check ? h('div', { class: 'muted sm' }, r.emotion_check) : null)))) : null);
}
