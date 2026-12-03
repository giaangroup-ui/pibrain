import { h, toast } from './util.js';
import { icon } from './ui.js';
import { createStore } from './store.js';
import { startNotifier } from './notify.js';
import { dashboardView } from './views/dashboard.js';
import { okrView } from './views/okr.js';
import { businessView } from './views/business.js';
import { financeView } from './views/finance.js';
import { investView } from './views/invest.js';
import { scheduleView } from './views/schedule.js';
import { journalView } from './views/journal.js';
import { aiView } from './views/ai.js';
import { settingsView } from './views/settings.js';

export const ROUTES = {
  'tong-quan': { label: 'Tổng quan', icon: 'home', view: dashboardView, tab: 'tong-quan' },
  'muc-tieu': { label: 'Mục tiêu', icon: 'target', view: okrView, tab: 'muc-tieu' },
  'kinh-doanh': { label: 'Kinh doanh', icon: 'briefcase', view: businessView, tab: 'tien' },
  'tai-chinh': { label: 'Tài chính', icon: 'wallet', view: financeView, tab: 'tien' },
  'dau-tu': { label: 'Đầu tư', icon: 'chart', view: investView, tab: 'tien' },
  'lich': { label: 'Lịch & kỷ luật', icon: 'calendar', view: scheduleView, tab: 'ngay' },
  'nhat-ky': { label: 'Nhật ký', icon: 'book', view: journalView, tab: 'ngay' },
  'tro-ly': { label: 'Trợ lý AI', icon: 'spark', view: aiView, tab: 'tro-ly' },
  'cai-dat': { label: 'Cài đặt', icon: 'gear', view: settingsView, tab: null },
};
const TABS = [['tong-quan', 'Tổng quan', 'home'], ['muc-tieu', 'Mục tiêu', 'target'], ['tien', 'Tiền', 'wallet'], ['ngay', 'Ngày', 'calendar'], ['tro-ly', 'Trợ lý', 'spark']];
const GROUPS = { tien: [['kinh-doanh', 'Kinh doanh'], ['tai-chinh', 'Tài chính'], ['dau-tu', 'Đầu tư']], ngay: [['lich', 'Lịch & kỷ luật'], ['nhat-ky', 'Nhật ký']] };
const lastIn = (g) => sessionStorage.getItem('pibrain-last-' + g) || GROUPS[g][0][0];

function parseHash() {
  const [path, qs] = location.hash.replace(/^#\/?/, '').split('?');
  return { route: ROUTES[path] ? path : 'tong-quan', params: Object.fromEntries(new URLSearchParams(qs || '')) };
}

export function startApp(api, root) {
  const store = createStore(api);
  const main = h('main', { class: 'content', id: 'content' });
  const sub = h('div', { class: 'subnav' });
  const side = h('nav', { class: 'side', 'aria-label': 'Điều hướng' });
  const bottom = h('nav', { class: 'bottom', 'aria-label': 'Điều hướng chính' });
  const top = h('header', { class: 'top' },
    h('a', { class: 'brand', href: '#/tong-quan' }, h('img', { src: 'icons/icon-192.png', alt: '', width: 32, height: 32 }), h('span', { class: 'brand-t' }, h('b', {}, 'PT'), h('small', {}, 'Bộ não thứ 2'))),
    h('span', { class: 'grow' }),
    h('button', { class: 'icon-btn', id: 'install-btn', hidden: true, 'aria-label': 'Cài app', title: 'Cài app', onclick: () => window.__pichatInstall?.() }, icon('download')),
    h('a', { class: 'icon-btn', href: '#/cai-dat', 'aria-label': 'Cài đặt', title: 'Cài đặt' }, icon('gear')));
  root.replaceChildren(h('div', { class: 'shell' }, top, side, h('div', { class: 'main-col' }, sub, main), bottom));
  if (window.__pichatInstall) document.getElementById('install-btn')?.removeAttribute('hidden');

  const go = (route, params = {}) => {
    const [r, qs] = route.split('?');
    const p = { ...Object.fromEntries(new URLSearchParams(qs || '')), ...params };
    const q = new URLSearchParams(Object.entries(p).filter(([, v]) => v != null && v !== '')).toString();
    location.hash = '#/' + r + (q ? '?' + q : '');
  };
  let curEl = null;
  function render(force = true) {
    const { route, params } = parseHash();
    const R = ROUTES[route];
    if (!force && curEl?.keep) return;
    const tab = R.tab;
    if (GROUPS[tab]) sessionStorage.setItem('pibrain-last-' + tab, route);
    bottom.replaceChildren(...TABS.map(([k, label, ic]) => h('a', { class: 'tab' + (tab === k ? ' on' : ''), href: '#/' + (GROUPS[k] ? lastIn(k) : k), 'data-tab': k, 'aria-current': tab === k ? 'page' : null }, icon(ic), h('span', {}, label))));
    side.replaceChildren(...Object.entries(ROUTES).map(([k, v]) => h('a', { class: 'side-i' + (k === route ? ' on' : ''), href: '#/' + k, 'data-route': k }, icon(v.icon), h('span', {}, v.label))));
    sub.replaceChildren(...(GROUPS[tab] ? [h('div', { class: 'subtabs' }, GROUPS[tab].map(([k, l]) => h('a', { class: k === route ? 'on' : '', href: '#/' + k, 'data-route': k }, l)))] : []));
    const y = window.scrollY;
    if (!store.loaded) { main.replaceChildren(h('div', { class: 'loading' }, h('div', { class: 'spinner' }), h('p', { class: 'muted' }, 'Đang tải dữ liệu…'))); return; }
    try { curEl = R.view({ db: store.db, store, api, params, go, rerender: () => render(false) }); }
    catch (e) { console.error(e); curEl = h('div', { class: 'view' }, h('p', { class: 'callout bad' }, 'Lỗi hiển thị: ' + e.message)); }
    curEl.dataset.route = route;
    main.replaceChildren(curEl);
    if (force) window.scrollTo(0, 0); else window.scrollTo(0, y);
  }
  const onHash = () => render(true);
  addEventListener('hashchange', onHash);
  const offChange = store.on('change', () => render(false));
  const reload = () => store.load().catch((e) => toast('Không tải được dữ liệu: ' + e.message));
  const onVis = () => document.visibilityState === 'visible' && store.loaded && reload();
  document.addEventListener('visibilitychange', onVis);
  render(true);
  reload().then(() => render(true));
  const stopNotify = startNotifier(() => store.db.settings || {}, (r) => go(r));
  return { destroy() { removeEventListener('hashchange', onHash); offChange(); document.removeEventListener('visibilitychange', onVis); stopNotify(); }, store };
}
