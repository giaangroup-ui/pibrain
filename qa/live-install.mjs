/** Ảnh nút «Cài đặt app» (mobile + desktop, login + trong app) và hướng dẫn iOS / Zalo / Safari Mac.
 *  SITE=... PIBRAIN_ENV=<env> node qa/live-install.mjs */
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
import { createRequire } from 'node:module';
import { env } from './env.mjs';
const require = createRequire(new URL('../web/package.json', import.meta.url));
const { createClient } = require('@supabase/supabase-js');
const SITE = process.env.SITE || 'https://giaangroup-ui.github.io/pibrain/';
const SHOTS = new URL('../qa-shots/', import.meta.url).pathname;
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const ZALO = IPHONE.replace('Safari/604.1', 'Safari/604.1 Zalo/1.0');
const SAFARI_MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
let pass = 0, fail = 0, uid = null;
const ok = (n, c, x = '') => { c ? pass++ : fail++; console.log(c ? '✔' : '✖', n, c ? '' : x); };
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const admin = createClient(env.VITE_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

async function openPage({ ua, w, h, mobile, dpr = mobile ? 2 : 1 }) {
  const ctx = await b.createBrowserContext();
  const p = await ctx.newPage();
  if (ua) await p.setUserAgent(ua);
  await p.setViewport({ width: w, height: h, isMobile: !!mobile, hasTouch: !!mobile, deviceScaleFactor: dpr });
  await p.goto(SITE, { waitUntil: 'networkidle0', timeout: 30000 });
  await p.waitForSelector('h1', { timeout: 15000 });
  return { ctx, p };
}
async function shot(p, name) {
  await p.evaluate(() => document.querySelectorAll('.toast').forEach((t) => t.remove()));
  await sleep(200);
  await p.screenshot({ path: SHOTS + name + '.png' });
}
async function hasInstall(p, sel = '.install-login, .btn.install, .install-banner') {
  return p.evaluate((sel) => [...document.querySelectorAll(sel)].some((el) => {
    const w = el.closest('[hidden]') || el;
    return !w.hidden && getComputedStyle(w).display !== 'none' && getComputedStyle(w).visibility !== 'hidden';
  }), sel);
}

try {
  // --- Màn đăng nhập ---
  {
    const { ctx, p } = await openPage({ w: 390, h: 844, mobile: true });
    ok('login mobile: nút Cài đặt app hiện', await hasInstall(p, '.install-login'));
    await shot(p, 'install-login-mobile');
    await p.click('.install-login .btn.install');
    await p.waitForSelector('#install-guide[open]', { timeout: 8000 });
    ok('login mobile: hướng dẫn Chrome/chung', (await p.$eval('#install-guide h2', (x) => x.textContent)).includes('điện thoại hoặc máy tính'));
    await ctx.close();
  }
  {
    const { ctx, p } = await openPage({ w: 1280, h: 800, mobile: false });
    ok('login desktop: nút Cài đặt app hiện', await hasInstall(p, '.install-login'));
    await shot(p, 'install-login-desktop');
    await ctx.close();
  }
  {
    const { ctx, p } = await openPage({ ua: IPHONE, w: 390, h: 900, mobile: true });
    ok('iPhone Safari: nút Cài đặt app hiện', await hasInstall(p, '.install-login'));
    await p.click('.install-login .btn.install');
    await p.waitForSelector('#install-guide[open]', { timeout: 8000 });
    const t = await p.$eval('#install-guide', (el) => el.innerText);
    ok('hướng dẫn iOS: Chia sẻ + Thêm vào MH chính', /Chia sẻ/.test(t) && /Thêm vào MH chính/.test(t), t.slice(0, 200));
    await shot(p, 'install-ios-guide');
    await ctx.close();
  }
  {
    const { ctx, p } = await openPage({ ua: ZALO, w: 390, h: 900, mobile: true });
    await p.click('.install-login .btn.install');
    await p.waitForSelector('#install-guide[open]', { timeout: 8000 });
    const t = await p.$eval('#install-guide h2', (x) => x.textContent);
    ok('hướng dẫn Zalo/in-app: mở Safari/Chrome', t.includes('Safari') || t.includes('Chrome'), t);
    await shot(p, 'install-zalo-guide');
    await ctx.close();
  }
  {
    const { ctx, p } = await openPage({ ua: SAFARI_MAC, w: 1280, h: 820, mobile: false });
    await p.click('.install-login .btn.install');
    await p.waitForSelector('#install-guide[open]', { timeout: 8000 });
    const t = await p.$eval('#install-guide', (el) => el.innerText);
    ok('hướng dẫn Safari Mac: Add to Dock', /Add to Dock|Thêm vào Dock/.test(t), t.slice(0, 240));
    await shot(p, 'install-safari-mac-guide');
    await ctx.close();
  }

  // --- Trong app (đăng nhập user tạm) ---
  const email = `pibrain-install-${Date.now().toString(36)}@example.com`, password = crypto.randomUUID() + 'Aa1!';
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: 'QA Cài app' } });
  if (error) throw error; uid = data.user.id;

  async function loginShot({ w, h, mobile, name }) {
    const { ctx, p } = await openPage({ w, h, mobile, dpr: mobile ? 2 : 1 });
    await p.type('#login-form input[name=username]', email);
    await p.type('#login-form input[type=password]', password);
    await p.click('#login-form button[type=submit]');
    await p.waitForSelector('.top .btn.install, .install-banner', { timeout: 20000 });
    await p.waitForSelector('.hero', { timeout: 20000 });
    ok(`${name}: nút header hiện`, await hasInstall(p, '.top .btn.install'));
    ok(`${name}: banner dashboard hiện`, await hasInstall(p, '.install-banner'));
    await shot(p, name);
    await ctx.close();
  }
  await loginShot({ w: 390, h: 844, mobile: true, name: 'install-app-mobile' });
  await loginShot({ w: 1280, h: 800, mobile: false, name: 'install-app-desktop' });

  // standalone → ẩn nút
  {
    const ctx = await b.createBrowserContext();
    const p = await ctx.newPage();
    await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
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
    await p.goto(SITE, { waitUntil: 'networkidle0', timeout: 30000 });
    await p.waitForSelector('h1', { timeout: 15000 });
    ok('standalone: nút đăng nhập ẩn', !(await hasInstall(p, '.install-login')));
    await ctx.close();
  }
} catch (e) { fail++; console.log('✖ LỖI', e.message); }
finally {
  await b.close();
  if (uid) await admin.auth.admin.deleteUser(uid);
  console.log(`đã xoá user tạm\n${pass} đạt / ${fail} lỗi`);
  process.exit(fail ? 1 : 0);
}
