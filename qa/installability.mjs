/** Kiểm tra tiêu chí cài PWA kiểu Lighthouse / Chrome (manifest, icon, SW, HTTPS). SITE=... node qa/installability.mjs */
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
const SITE = process.env.SITE || 'https://giaangroup-ui.github.io/pibrain/';
const root = new URL('../', import.meta.url).pathname;
let pass = 0, fail = 0;
const ok = (n, c, x = '') => { c ? pass++ : fail++; console.log(c ? '✔' : '✖', n, c ? '' : x); };
const base = SITE.endsWith('/') ? SITE : SITE + '/';

const manifestRes = await fetch(base + 'manifest.webmanifest');
ok('manifest.webmanifest HTTP 200', manifestRes.ok, String(manifestRes.status));
const man = await manifestRes.json();
ok('name + short_name', !!(man.name && man.short_name), JSON.stringify({ name: man.name, short_name: man.short_name }));
ok('short_name = PT', man.short_name === 'PT');
ok('start_url có', !!man.start_url);
ok('display là standalone / fullscreen / minimal-ui', ['standalone', 'fullscreen', 'minimal-ui'].includes(man.display), man.display);
ok('không chặn cài bằng prefer_related_applications', man.prefer_related_applications !== true);
const icons = man.icons || [];
const has = (size, purpose) => icons.some((i) => (i.sizes || '').split(' ').includes(size) && (i.type || 'image/png').includes('png') && (!purpose || (i.purpose || 'any').split(' ').includes(purpose)));
ok('icon PNG 192×192 (purpose any)', has('192x192', 'any'));
ok('icon PNG 512×512 (purpose any)', has('512x512', 'any'));
ok('icon maskable 512×512', has('512x512', 'maskable'));
for (const ic of icons) {
  const url = new URL(ic.src, base).href;
  const r = await fetch(url);
  ok(`tải được ${ic.src} (${r.status}, ${r.headers.get('content-type')})`, r.ok && /image\/png|octet-stream/.test(r.headers.get('content-type') || ''));
}
// kích thước file local (khi có trong repo)
for (const [f, w] of [['web/public/icons/icon-192.png', 192], ['web/public/icons/icon-512.png', 512], ['web/public/icons/maskable-512.png', 512]]) {
  ok(`file ${f} tồn tại`, fs.existsSync(root + f));
}

const html = await (await fetch(base)).text();
ok('index có <link rel=manifest>', /rel=["']manifest["']/.test(html));
ok('index có apple-touch-icon', /apple-touch-icon/.test(html));
ok('HTTPS hoặc localhost (ngữ cảnh an toàn)', /^https:|^http:\/\/(localhost|127\.0\.0\.1)/i.test(base), base);

const sw = await (await fetch(base + 'sw.js')).text();
ok('service worker có fetch handler', /addEventListener\(\s*['"]fetch['"]/.test(sw));
ok('service worker có install + activate', /addEventListener\(\s*['"]install['"]/.test(sw) && /addEventListener\(\s*['"]activate['"]/.test(sw));

const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
try {
  const p = await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(base, { waitUntil: 'networkidle0', timeout: 30000 });
  const ev = await p.evaluate(async () => {
    const as = {};
    as.secure = window.isSecureContext;
    as.swApi = 'serviceWorker' in navigator;
    as.manifestLinks = [...document.querySelectorAll('link[rel=manifest]')].map((l) => l.href);
    try {
      const r = await navigator.serviceWorker.register(new URL('sw.js?v=qa', location.href).href, { scope: './' });
      as.swScope = r.scope;
      as.swScript = r.active?.scriptURL || r.installing?.scriptURL || r.waiting?.scriptURL || '';
      // chờ controlling hoặc sẵn sàng
      await navigator.serviceWorker.ready;
      as.swReady = true;
    } catch (e) { as.swError = String(e.message || e); }
    const murl = document.querySelector('link[rel=manifest]')?.href;
    if (murl) {
      const j = await fetch(murl).then((r) => r.json());
      as.fetchedManifest = { name: j.name, display: j.display, icons: (j.icons || []).map((i) => i.sizes + ':' + (i.purpose || 'any')) };
    }
    as.installBtn = !!document.querySelector('.btn.install, .install-login, .install-banner');
    as.installBtnHidden = [...document.querySelectorAll('.install-login, .btn.install')].every((el) => { const w = el.closest('[hidden]') || el; return w.hidden || getComputedStyle(w).display === 'none'; });
    as.standalone = matchMedia('(display-mode: standalone)').matches;
    return as;
  });
  ok('isSecureContext', ev.secure);
  ok('Service Worker API có', ev.swApi);
  ok('đăng ký được service worker', ev.swReady && !ev.swError, ev.swError || ev.swScope);
  ok('nút Cài đặt app hiện trên trang đăng nhập (không standalone)', ev.installBtn && !ev.installBtnHidden && !ev.standalone, JSON.stringify(ev));
  ok('0 lỗi page', errs.length === 0, errs.join('\n'));

  // ẩn khi giả lập standalone

  await p.evaluateOnNewDocument(() => {
    const orig = window.matchMedia.bind(window);
    window.matchMedia = (q) => {
      if (String(q).includes('display-mode: standalone')) {
        return { matches: true, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; }, onchange: null };
      }
      return orig(q);
    };
    Object.defineProperty(navigator, 'standalone', { configurable: true, get: () => true });
  });
  await p.reload({ waitUntil: 'networkidle0' });
  const hidden = await p.evaluate(() => {
    const els = [...document.querySelectorAll('.install-login, .install-banner, .top .btn.install')];
    return { count: els.length, allHidden: els.every((el) => el.hidden || el.closest('[hidden]') || getComputedStyle(el).display === 'none') };
  });
  ok('nút ẩn khi display-mode: standalone', hidden.count === 0 || hidden.allHidden, JSON.stringify(hidden));
} finally { await b.close(); }
console.log(`${pass} đạt / ${fail} lỗi`);
process.exit(fail ? 1 : 0);
