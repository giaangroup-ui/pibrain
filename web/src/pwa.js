/** PWA: nút «Cài đặt app», hướng dẫn theo từng trình duyệt, service worker, tự cập nhật. */
import { h } from './util.js';
import { installKind, isStandalone as _isStandalone } from './install-detect.js';

const CUR = __APP_VERSION__;
const listeners = new Set();
let deferred = null;

export const isStandalone = () => _isStandalone();
export function currentKind() { return installKind({ hasPrompt: !!deferred }); }
export function canOfferInstall() { return currentKind() !== 'standalone'; }
export function onInstallChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function emit() { for (const fn of listeners) { try { fn(currentKind()); } catch {} } }

const SVG = {
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4"/><path d="M8 8l4-4 4 4"/><path d="M5 12v8h14v-8"/></svg>',
  plusBox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/></svg>',
  dock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',
  download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5M12 15V3"/></svg>',
  safari: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2"/><path d="M8 16l7-9-2 7-5 2z" fill="currentColor" stroke="none"/></svg>',
  chrome: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/><path d="M12 8.5h8.2M8.7 14.2l-4.1 7.1M15.3 14.2 19.4 21"/></svg>',
};

function step(n, icon, title, body) {
  return h('li', { class: 'ig-step' },
    h('span', { class: 'ig-n' }, String(n)),
    h('span', { class: 'ig-ic', html: SVG[icon] || icon }),
    h('div', {}, h('b', {}, title), body ? h('p', {}, body) : null));
}

export function showInstallGuide(kind = currentKind()) {
  document.getElementById('install-guide')?.remove();
  const close = () => { dlg.close(); dlg.remove(); };
  let title = 'Cài đặt app PT', lead = 'Cài lên điện thoại hoặc máy tính — mở như ứng dụng, không cần vào trình duyệt mỗi lần.', steps = [];
  if (kind === 'ios') {
    title = 'Cài PT lên màn hình chính';
    lead = 'Trên iPhone / iPad, dùng Safari (không dùng thanh địa chỉ trong Zalo hay Facebook).';
    steps = [
      step(1, 'share', 'Bấm nút Chia sẻ', 'Biểu tượng hình hộp có mũi tên hướng lên, ở thanh dưới (iPhone) hoặc góc trên (iPad).'),
      step(2, 'plusBox', 'Chọn «Thêm vào MH chính»', 'Kéo danh sách xuống nếu chưa thấy. Không phải «Thêm vào mục yêu thích».'),
      step(3, 'download', 'Bấm «Thêm»', 'Icon PT sẽ xuất hiện trên màn hình chính. Lần sau mở từ đó là vào thẳng app.'),
    ];
  } else if (kind === 'inapp') {
    title = 'Mở bằng Safari hoặc Chrome để cài app';
    lead = 'Trình duyệt trong Zalo, Facebook hay Messenger không cho cài app. Hãy mở trang này bằng trình duyệt thật:';
    steps = [
      step(1, 'menu', 'Mở menu ⋯ trong Zalo / Facebook', 'Zalo: góc phải → «Mở bằng trình duyệt» hoặc «Mở bằng Safari». Facebook: ⋯ → «Mở trong trình duyệt».'),
      step(2, 'safari', 'Trên iPhone / iPad', 'Khi đã ở Safari: bấm nút Chia sẻ → «Thêm vào MH chính» → «Thêm».'),
      step(3, 'chrome', 'Trên Android / máy tính', 'Khi đã ở Chrome hoặc Edge: bấm «Cài đặt app» lần nữa, hoặc menu ⋮ → «Cài đặt ứng dụng».'),
    ];
  } else if (kind === 'safari-mac') {
    title = 'Cài PT lên máy Mac (Safari)';
    lead = 'Safari trên máy Mac chưa có hộp thoại cài giống Chrome, nhưng thêm vào Dock là dùng như app.';
    steps = [
      step(1, 'dock', 'Menu Tệp → «Add to Dock» / «Thêm vào Dock»', 'Ở thanh menu trên cùng của Safari (không phải trong trang). Một số phiên bản: Tệp → Chia sẻ → Add to Dock.'),
      step(2, 'download', 'Hoặc dùng Chrome / Edge', 'Cài Chrome hoặc Edge, mở lại địa chỉ này rồi bấm «Cài đặt app» — sẽ có hộp thoại cài sẵn.'),
    ];
  } else if (kind === 'firefox') {
    title = 'Cài PT trên máy tính';
    lead = 'Firefox chưa hỗ trợ cài PWA như Chrome hay Edge.';
    steps = [
      step(1, 'chrome', 'Dùng Chrome hoặc Microsoft Edge', 'Mở https://giaangroup-ui.github.io/pibrain/ bằng Chrome/Edge, rồi bấm «Cài đặt app» — hộp thoại cài sẽ hiện.'),
      step(2, 'dock', 'Hoặc ghim tab / đánh dấu trang', 'Để mở nhanh từ thanh đánh dấu. Cách này chưa ra icon đứng riêng như app.'),
    ];
  } else {
    title = 'Cài PT lên điện thoại hoặc máy tính';
    lead = 'Trên Chrome, Edge hoặc Cốc Cốc (máy tính và Android):';
    steps = [
      step(1, 'download', 'Bấm «Cài đặt app» ở đầu trang', 'Hộp thoại của trình duyệt sẽ hiện — chọn Cài / Install.'),
      step(2, 'menu', 'Nếu hộp thoại chưa hiện: mở menu ⋮', 'Chọn «Cài đặt PT…», «Cài đặt ứng dụng» hoặc «Install page as app».'),
      step(3, 'safari', 'iPhone / iPad thì dùng Safari', 'Bấm Chia sẻ → «Thêm vào MH chính» → «Thêm». Trong Zalo/Facebook: mở bằng Safari trước.'),
    ];
  }
  const dlg = h('dialog', { class: 'dlg ig-dlg', id: 'install-guide', 'aria-label': title, oncancel: (e) => { e.preventDefault(); close(); } },
    h('div', { class: 'dlg-head' }, h('h2', {}, title), h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Đóng', onclick: close, html: '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>' })),
    h('div', { class: 'ig-body' },
      h('p', { class: 'ig-lead' }, lead),
      h('ol', { class: 'ig-steps' }, steps),
      h('button', { type: 'button', class: 'btn primary lg block', onclick: close }, 'Đã hiểu')));
  document.body.append(dlg);
  dlg.showModal();
  return dlg;
}

export async function installApp() {
  if (!canOfferInstall()) return;
  if (deferred) {
    try {
      deferred.prompt();
      await deferred.userChoice;
    } catch {}
    deferred = null;
    emit();
    return;
  }
  showInstallGuide();
}

export function installButton({ variant = 'header' } = {}) {
  const labels = { header: 'Cài đặt app', login: 'Cài đặt app', banner: 'Cài đặt app' };
  const hints = {
    header: 'Cài lên điện thoại hoặc máy tính',
    login: 'Cài lên điện thoại hoặc máy tính — mở như ứng dụng',
    banner: 'Cài lên điện thoại hoặc máy tính',
  };
  const cls = variant === 'login' ? 'btn install lg block' : variant === 'banner' ? 'btn install sm primary' : 'btn install sm';
  const el = h('button', { type: 'button', class: cls, 'aria-label': 'Cài đặt app lên điện thoại hoặc máy tính', title: hints[variant], onclick: () => installApp() },
    h('span', { class: 'ic', html: SVG.download }), labels[variant]);
  const wrap = variant === 'login'
    ? h('div', { class: 'install-login' }, el, h('p', { class: 'muted sm center' }, 'Điện thoại và máy tính đều được. Cài xong mở như ứng dụng.'))
    : variant === 'banner'
      ? h('div', { class: 'install-banner', role: 'region', 'aria-label': 'Cài đặt app' },
          h('div', { class: 'grow' }, h('b', {}, 'Dùng PT như một ứng dụng'), h('p', { class: 'muted sm' }, 'Cài lên điện thoại hoặc máy tính — mở nhanh từ màn hình chính / menu Start, hoạt động khi offline phần giao diện.')),
          el)
      : el;
  const sync = () => { wrap.hidden = !canOfferInstall(); };
  onInstallChange(sync);
  sync();
  return wrap;
}

export function initPwa() {
  if (typeof matchMedia === 'function') {
    matchMedia('(display-mode: standalone)').addEventListener?.('change', emit);
  }
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    emit();
  });
  addEventListener('appinstalled', () => { deferred = null; emit(); });
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return;
  addEventListener('load', () => navigator.serviceWorker.register('sw.js?v=' + encodeURIComponent(CUR), { scope: './' }).catch(() => {}));
  async function check() {
    try {
      const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return;
      const j = await r.json(); if (!j.v || j.v === CUR) return;
      if (document.querySelector('dialog[open]') || document.activeElement?.matches?.('textarea,input')) return;
      if (sessionStorage.getItem('pibrain-upd') === j.v) return;
      sessionStorage.setItem('pibrain-upd', j.v);
      const go = () => { if (!window.__pibrainReloaded) { window.__pibrainReloaded = true; location.reload(); } };
      navigator.serviceWorker.addEventListener('controllerchange', go);
      try { const reg = await navigator.serviceWorker.register('sw.js?v=' + encodeURIComponent(j.v), { scope: './' }); await reg.update(); } catch {}
      setTimeout(go, 8000);
    } catch {}
  }
  setTimeout(check, 5000); setInterval(check, 10 * 60 * 1000);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && check());
}
