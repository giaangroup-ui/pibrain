import { h } from '../util.js';
import { card, progress, icon, formDialog, safe } from '../ui.js';
import { okr, gaQuarters } from '../calc.js';
import { fmtShort, fmtPct, isNum } from '../fmt.js';
import { OBJECTIVES, CHARTER_MANUAL_KRS, QUARTERS } from '../charter.js';

const KR_FIELDS = [
  { k: 'objective', label: 'Thuộc mục tiêu', type: 'select', options: Object.entries(OBJECTIVES).map(([k, v]) => [k, `${k} – ${v.title}`]), required: true, blank: false },
  { k: 'title', label: 'Kết quả then chốt (KR)', required: true, full: true },
  { k: 'target_text', label: 'Thước đo / đích', placeholder: 'VD: 2 khoá học BIM, 1 quy trình AI' },
  { k: 'progress', label: 'Tiến độ (%)', type: 'number', min: 0, max: 100, placeholder: '0–100' },
  { k: 'note', label: 'Ghi chú', type: 'textarea', rows: 2 },
];

export function okrView({ db, store }) {
  const o = okr(db), gq = gaQuarters(db.contract);
  const checks = db.settings.quarter_checks || {};
  const editKr = (kr) => formDialog({ title: kr ? 'Sửa KR' : 'Thêm KR', fields: KR_FIELDS, values: kr || { objective: 'O3' }, onDelete: kr ? () => store.remove(kr) : null })
    .then((v) => v && safe(() => (kr ? store.update(kr, v) : store.add('kr', v)), 'Đã lưu KR'));
  const seed = () => safe(async () => { for (const k of CHARTER_MANUAL_KRS) await store.add('kr', { ...k, progress: null, target_text: 'Tự chấm theo tiến độ thực tế' }); }, 'Đã thêm các KR định tính từ hiến chương');

  const objCards = Object.entries(o).map(([k, v]) => card(null,
    h('div', { class: 'obj-head' }, h('div', { class: 'obj-ic' }, v.icon), h('div', { class: 'grow' }, h('div', { class: 'okr-k' }, k + (v.note ? ' · ' + v.note : '')), h('h3', {}, v.title)), h('div', { class: 'obj-pct' }, isNum(v.avg) ? fmtPct(v.avg) : '—')),
    progress(v.avg, { tone: k === 'O1' ? 'gold' : 'blue' }),
    h('ul', { class: 'krs' },
      v.auto.map((x) => h('li', { class: 'kr auto' }, h('div', { class: 'kr-top' }, h('span', { class: 'kr-t' }, x.title), h('span', { class: 'badge' }, 'tự tính')), h('div', { class: 'kr-v' }, x.value), progress(x.p), x.hint ? h('div', { class: 'hint' }, x.hint) : null)),
      v.manual.map((x) => h('li', { class: 'kr' }, h('div', { class: 'kr-top' }, h('span', { class: 'kr-t' }, x.title), h('button', { class: 'icon-btn sm', 'aria-label': 'Sửa KR', onclick: () => editKr(x) }, icon('edit'))),
        h('div', { class: 'kr-v' }, isNum(x.progress) ? `${x.progress}%` : 'chưa chấm', x.target_text ? h('span', { class: 'muted' }, ' · ' + x.target_text) : null), progress(x.p)))),
    v.auto.length + v.manual.length === 0 ? h('p', { class: 'muted sm' }, 'Chưa có KR — thêm KR đo được cho mục tiêu này.') : null));

  const qCards = gq.rows.map((r) => card(null,
    h('div', { class: 'q-head' }, h('span', { class: 'q-badge' }, r.q), h('h3', {}, r.theme), h('span', { class: 'grow' }), h('span', { class: 'muted sm' }, `Mục tiêu GA ${fmtShort(r.target)}`)),
    h('div', { class: 'kv' }, h('div', {}, h('span', {}, 'Đã ký'), h('b', {}, `${fmtShort(r.signed)} · ${isNum(r.pSigned) ? fmtPct(r.pSigned) : '—'}`)), h('div', {}, h('span', {}, 'Đã thu'), h('b', {}, fmtShort(r.collected)))),
    progress(r.pSigned),
    h('ul', { class: 'checks' }, QUARTERS[r.q].items.map((it, i) => {
      const key = `${r.q}-${i}`;
      return h('li', {}, h('label', {}, h('input', { type: 'checkbox', checked: !!checks[key], onchange: (e) => safe(() => store.setSettings({ quarter_checks: { ...checks, [key]: e.target.checked } })) }), h('span', {}, it)));
    }))));

  return h('div', { class: 'view' },
    h('div', { class: 'view-head' }, h('h1', {}, 'Mục tiêu 2027 · OKR'), h('button', { class: 'btn sm primary', onclick: () => editKr(null) }, icon('plus'), 'Thêm KR')),
    h('p', { class: 'muted' }, 'Ưu tiên cao nhất: TÀI CHÍNH. KR “tự tính” lấy từ số anh nhập ở các mục khác; KR định tính anh tự chấm %.'),
    !db.kr.length ? h('div', { class: 'callout' }, 'Hiến chương có 8 KR định tính (khách hàng riêng, AI, BIM/CAD/GIS, gia đình…). ', h('button', { class: 'btn sm', onclick: seed }, 'Thêm từ hiến chương')) : null,
    h('div', { class: 'grid2' }, objCards),
    h('h2', { class: 'sec' }, 'Kế hoạch theo quý'),
    h('div', { class: 'grid2' }, qCards));
}
