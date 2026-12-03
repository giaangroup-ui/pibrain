import { h, toast } from '../util.js';
import { card, progress, stat, icon, empty } from '../ui.js';
import { balance, cashflow, gaQuarters, entityTotals, tasksInfo, okr, insights, textReport, habitsInfo } from '../calc.js';
import { fmtShort, fmtPct, fmtDate, longDate, isNum, daysBetween, ymd } from '../fmt.js';
import { ENTITIES, MOTTO, YEAR } from '../charter.js';
import { installButton, canOfferInstall } from '../pwa.js';

export function dashboardView({ db, go }) {
  const now = new Date();
  const b = balance(db), cf = cashflow(db), gq = gaQuarters(db.contract), t = tasksInfo(db), o = okr(db), ins = insights(db), hb = habitsInfo(db);
  const until = daysBetween(now, new Date(YEAR, 0, 1));
  const hasAny = Object.entries(db).some(([k, v]) => Array.isArray(v) && v.length && k !== 'chat');

  const head = h('div', { class: 'hero' },
    h('div', { class: 'hero-l' }, h('div', { class: 'eyebrow' }, 'PI – BÁO CÁO TỔNG QUAN'), h('h1', {}, longDate(now)),
      h('p', { class: 'muted' }, until > 0 ? `Còn ${until} ngày đến năm ${YEAR} — năm xây nền tảng.` : `Năm ${YEAR} — năm xây dựng nền tảng cho phát triển dài hạn.`)),
    h('button', { class: 'btn sm', onclick: async () => { try { await navigator.clipboard.writeText(textReport(db)); toast('Đã sao chép báo cáo'); } catch { toast('Không sao chép được'); } } }, icon('copy'), 'Sao chép'));

  const intro = !hasAny ? h('div', { class: 'callout' }, h('b', {}, 'Chào anh! '), 'Bảng điều hành chỉ tính từ số liệu anh nhập — chưa có số thì để trống, PI không tự bịa. Bắt đầu với: ',
    h('button', { class: 'link', onclick: () => go('tai-chinh') }, 'tài sản & nợ'), ', ', h('button', { class: 'link', onclick: () => go('kinh-doanh') }, 'hợp đồng GA'), ', ', h('button', { class: 'link', onclick: () => go('lich') }, 'việc hôm nay'), '.') : null;

  // A. Mục tiêu
  const A = card('A. Mục tiêu 2027',
    h('div', { class: 'okr-mini' }, Object.entries(o).map(([k, v]) => h('button', { class: 'okr-chip', onclick: () => go('muc-tieu') },
      h('div', { class: 'row between0' }, h('span', { class: 'okr-k' }, `${v.icon} ${k}`), h('b', {}, isNum(v.avg) ? fmtPct(v.avg) : '—')),
      h('div', { class: 'okr-t' }, v.title), progress(v.avg, { tone: k === 'O1' ? 'gold' : 'blue' })))),
    h('div', { class: 'kv' },
      h('div', {}, h('span', {}, 'Doanh thu GA đã ký'), h('b', {}, `${fmtShort(gq.year.signed)} / 5 tỷ`)),
      h('div', {}, h('span', {}, 'Tăng tài sản ròng'), h('b', {}, b.growth != null ? `${fmtPct(b.growth, 1)} / 20%` : 'chưa có số đầu kỳ')),
      h('div', {}, h('span', {}, 'Vận động tuần này'), h('b', {}, `${hb.exercise ?? 0} / 150 phút`))));

  // B. Tài chính
  const B = card('B. Tài chính',
    h('div', { class: 'stats' },
      stat('Tổng tài sản', fmtShort(b.assets)), stat('Tổng nợ', fmtShort(b.liabilities)),
      stat('Tài sản ròng', fmtShort(b.net), b.current?.source === 'snapshot' ? `số chốt ${b.current.month}` : null, 'hl'),
      stat('Tiền mặt', fmtShort(b.cash)), stat('Đầu tư', fmtShort(b.invest)),
      stat(`Thu / chi T${now.getMonth() + 1}`, cf.income == null && cf.spend == null ? '—' : `${fmtShort(cf.income)} / ${fmtShort(cf.spend)}`)),
    b.assets == null && b.liabilities == null ? empty('Chưa có số tài sản / nợ.', h('button', { class: 'btn sm primary', onclick: () => go('tai-chinh') }, 'Nhập ngay')) : null);

  // C. Kinh doanh — 3 thẻ riêng, không cộng gộp
  const C = card('C. Kinh doanh · 3 tổ chức tách biệt',
    h('div', { class: 'ent-grid' }, Object.keys(ENTITIES).map((e) => {
      const x = entityTotals(db.contract, e);
      return h('button', { class: 'ent', style: `--c:${ENTITIES[e].color}`, onclick: () => go('kinh-doanh', { entity: e }) },
        h('div', { class: 'ent-n' }, ENTITIES[e].name), h('div', { class: 'ent-s' }, `${x.count} HĐ · ${x.active} đang chạy`),
        h('dl', {}, h('dt', {}, 'Đã ký'), h('dd', {}, fmtShort(x.signed)), h('dt', {}, 'Đã thu'), h('dd', {}, fmtShort(x.collected)), h('dt', {}, 'Công nợ'), h('dd', {}, fmtShort(x.receivable)), h('dt', {}, 'Lợi nhuận'), h('dd', {}, fmtShort(x.profit))));
    })),
    h('p', { class: 'hint' }, 'Không cộng doanh thu HP-DESIGN / GG vào GA.'));

  // D. Công việc
  const li = (x, cls) => h('li', { class: cls }, h('span', {}, x.title), x.due ? h('small', {}, fmtDate(x.due)) : null);
  const D = card('D. Công việc',
    h('div', { class: 'tri' },
      h('div', {}, h('h4', {}, `Đang làm (${t.doing.length})`), t.doing.length ? h('ul', { class: 'mini' }, t.doing.slice(0, 5).map((x) => li(x))) : h('p', { class: 'muted sm' }, '—')),
      h('div', {}, h('h4', {}, `Sắp đến hạn (${t.dueSoon.length})`), t.dueSoon.length ? h('ul', { class: 'mini' }, t.dueSoon.slice(0, 5).map((x) => li(x, 'warn'))) : h('p', { class: 'muted sm' }, 'Không có trong 7 ngày')),
      h('div', {}, h('h4', {}, `Tồn đọng (${t.overdue.length})`), t.overdue.length ? h('ul', { class: 'mini' }, t.overdue.slice(0, 5).map((x) => li(x, 'bad'))) : h('p', { class: 'muted sm' }, 'Không có việc quá hạn'))),
    h('button', { class: 'btn sm', onclick: () => go('lich') }, 'Mở danh sách việc'));

  // E. Hành động
  const E = card('E. Hành động',
    h('h4', {}, icon('star'), ' 3 ưu tiên tiếp theo'),
    ins.priorities.length ? h('ol', { class: 'prio' }, ins.priorities.map((p) => h('li', {}, p))) : h('p', { class: 'muted sm' }, 'Chưa có việc nào — thêm việc và đánh dấu ★ cho hôm nay.'),
    h('h4', {}, icon('alert'), ' Rủi ro cần xử lý'),
    ins.risks.length ? h('ul', { class: 'risks' }, ins.risks.map((r) => h('li', {}, r))) : h('p', { class: 'muted sm' }, 'Chưa phát hiện rủi ro từ số liệu đã nhập.'),
    h('h4', {}, icon('bulb'), ' Đề xuất cải thiện'),
    ins.tips.length ? h('ul', { class: 'tips' }, ins.tips.map((r) => h('li', {}, r))) : h('p', { class: 'muted sm' }, '—'));

  return h('div', { class: 'view dash' }, head, canOfferInstall() ? installButton({ variant: 'banner' }) : null, intro, h('div', { class: 'grid2' }, A, B), C, h('div', { class: 'grid2' }, D, E), h('p', { class: 'motto' }, MOTTO));
}
