/** UI thật (SITE mặc định https://giaangroup-ui.github.io/pibrain/) với 1 user tạm (Admin API), chụp ảnh mobile, xoá sạch khi xong.
 *  Chạy: PIBRAIN_ENV=<file env có SUPABASE_SERVICE_ROLE_KEY> [SITE=http://localhost:4190/] node qa/live-ui.mjs */
import puppeteer from 'puppeteer-core';
import { createRequire } from 'node:module';
import { env } from './env.mjs';
const require = createRequire(new URL('../web/package.json', import.meta.url));
const { createClient } = require('@supabase/supabase-js');
const SITE = process.env.SITE || 'https://giaangroup-ui.github.io/pibrain/';
const SHOTS = new URL('../qa-shots/', import.meta.url).pathname;
const admin = createClient(env.VITE_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const tag = Date.now().toString(36); let uid = null, pass = 0, fail = 0;
const ok = (n, c, x = '') => { c ? pass++ : fail++; console.log(c ? '✔' : '✖', n, c ? '' : x); };
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const errs = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  const email = `pibrain-ui-${tag}@example.com`, password = crypto.randomUUID() + 'Aa1!';
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: 'Kiểm thử QA' } }); if (error) throw error; uid = data.user.id;
  const p = await (await b.createBrowserContext()).newPage();
  await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  p.on('console', (m) => m.type() === 'error' && !/favicon|Failed to load resource.*404/.test(m.text()) && errs.push(m.text()));
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(SITE, { waitUntil: 'networkidle0' });
  ok('màn hình đăng nhập hiện (chưa đăng nhập)', await p.$eval('h1', (x) => x.textContent) === 'PT');
  await shot('live-login.png');
  // đăng nhập thật bằng form
  await p.type('#login-form input[name=username]', email); await p.type('#login-form input[type=password]', password);
  await p.click('#login-form button[type=submit]');
  await p.waitForSelector('.bottom .tab', { timeout: 20000 });
  await p.waitForSelector('.hero', { timeout: 20000 });
  ok('đăng nhập Gmail + mật khẩu → vào Tổng quan', true);
  const go = async (r) => { await p.evaluate((r) => (location.hash = '#/' + r), r); await sleep(400); await p.waitForSelector(`.view[data-route="${r.split('?')[0]}"]`, { timeout: 10000 }); };
  async function fill(values) {
    await p.waitForSelector('dialog[open] form', { timeout: 5000 });
    await p.evaluate((values) => {
      const fields = [...document.querySelectorAll('dialog[open] .field')];
      for (const [label, v] of Object.entries(values)) {
        const f = fields.find((x) => x.querySelector('.field-l').textContent.replace(' *', '').trim() === label);
        if (!f) throw new Error('không thấy ô ' + label);
        const el = f.querySelector('input,select,textarea');
        if (el.type === 'checkbox') el.checked = !!v; else el.value = v;
        el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }, values);
    await p.click('dialog[open] button[type=submit]');
    await p.waitForFunction(() => !document.querySelector('dialog[open]'), { timeout: 10000 });
    await p.waitForNetworkIdle({ idleTime: 500, timeout: 15000 }).catch(() => {}); await sleep(300);
  }
  const clickText = (sel, text) => p.evaluate((sel, text) => { const el = [...document.querySelectorAll(sel)].find((x) => x.textContent.includes(text)); if (!el) throw new Error('không thấy nút ' + text); el.click(); }, sel, text);
  const shot = async (name, y = 0) => { await p.evaluate((y) => { document.querySelectorAll('.toast').forEach((t) => t.remove()); window.scrollTo(0, y); }, y); await sleep(350); await p.screenshot({ path: SHOTS + name }); };
  const body = () => p.evaluate(() => document.querySelector('#content').innerText);
  const waitText = (t, ms = 15000) => p.waitForFunction((t) => document.querySelector('#content').innerText.includes(t), { timeout: ms, polling: 200 }, t).then(() => true, () => false);

  // Tổng quan trống: không có số bịa
  const t0 = await body();
  ok('Tổng quan trống không bịa số (Tổng tài sản = —)', /Tổng tài sản\s*\n?\s*—/.test(t0), t0.slice(0, 300));
  await shot('live-dashboard-empty.png');

  // Kinh doanh: thêm HĐ GA + HP-DESIGN
  await go('kinh-doanh'); await clickText('.view-head button', 'Thêm hợp đồng');
  await fill({ 'Số HĐ': 'GA-01/2027', 'Khách hàng': 'Khách hàng mẫu (QA)', 'Hạng mục': 'Thiết kế nhà phố', 'Ngày ký': '2027-01-15', 'Trạng thái': 'Đang thực hiện', 'Giá trị ký': '850tr', 'Doanh thu đã thực hiện': '300tr', 'Tiền đã thu': '255tr', 'Chi phí': '120tr' });
  const tk = await body();
  ok('GA: công nợ 595 tr và lợi nhuận 180 tr tự tính', tk.includes('595 tr') && tk.includes('180 tr'), tk.slice(0, 600));
  ok('GA Q1: 850 tr / 1 tỷ = 85%', tk.includes('85%'));
  await shot('live-kinh-doanh-mobile.png'); await shot('live-kinh-doanh-mobile-2.png', 560);
  await go('kinh-doanh?entity=HP'); await clickText('.view-head button', 'Thêm hợp đồng');
  await fill({ 'Dự án / đối tác': 'Dự án cộng tác (QA)', 'Giá trị (tổng)': '2 tỷ', 'Phần của anh': '200tr', 'Đã nhận': '50tr' });
  await go('tong-quan');
  const td = await body();
  ok('Tổng quan: GA và HP-DESIGN tách biệt (GA đã ký 850 tr, không cộng 2 tỷ HP)', td.includes('850 tr / 5 tỷ') && !td.includes('2,85 tỷ'), td.slice(0, 900));

  // Tài chính
  await go('tai-chinh'); await clickText('.card-head button', 'Thêm');
  await fill({ 'Loại': 'Tiền mặt/tiết kiệm', 'Mô tả': 'Tiết kiệm (QA)', 'Giá trị': '600tr' });
  await clickText('button', 'Mốc đầu kỳ');
  await fill({ 'Tài sản ròng đầu kỳ (đầu năm 2027)': '500tr', 'Chi tiêu tháng bình quân': '40tr', 'Quỹ dự phòng hiện có': '120tr' });
  const tf = await body();
  ok('Tài chính: mục tiêu +20% = 600 tr, quỹ dự phòng mục tiêu 240 tr', tf.includes('600 tr') && tf.includes('240 tr'), tf.slice(0, 800));
  await shot('live-tai-chinh-mobile.png');

  // Đầu tư
  await go('dau-tu'); await clickText('.view-head button', 'Thêm khoản');
  await fill({ 'Loại': 'CK', 'Mã / tài sản': 'FPT (QA)', 'Số vốn': '100tr', 'Thời điểm đầu tư': '2026-11-02', 'Giá trị hiện tại': '112tr', 'Nguồn vốn': 'Tiền tự có', 'Lý do đầu tư': 'Tăng trưởng dài hạn mảng công nghệ', 'Rủi ro': 'Biến động thị trường', 'Kế hoạch thoái vốn': 'Chốt một phần khi +30%' });
  const ti = await body();
  ok('Đầu tư: lãi +12 tr (12%) tự tính', ti.includes('+12 tr') && ti.includes('12%'), ti.slice(0, 600));
  ok('Đầu tư: nhắc đánh giá tháng hiện', ti.includes('Chưa đánh giá'));
  await shot('live-dau-tu-mobile.png');

  // Lịch: việc + ★
  await go('lich'); await clickText('.view-head button', 'Thêm việc');
  await fill({ 'Việc cần làm': 'Gửi báo giá khách hàng mẫu', 'Hạn': new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10), 'Thuộc': 'GA' });
  await waitText('Gửi báo giá khách hàng mẫu'); await p.click('.task .star'); await p.waitForSelector('.star.on', { timeout: 10000 }).catch(() => {});
  ok('Chọn ★ việc quan trọng hôm nay', (await p.$$('.star.on')).length >= 1);
  await clickText('button', 'Ghi hôm nay');
  await fill({ 'Giờ thức dậy (mục tiêu 05:30)': '05:35', 'Vận động (phút)': '45', 'Có thời gian chất lượng cho gia đình': true });
  ok('Kỷ luật: vận động 45′ ghi nhận', (await body()).includes('45′'));
  await shot('live-lich-mobile.png');

  // OKR
  await go('muc-tieu'); await clickText('.callout button', 'Thêm từ hiến chương'); await waitText('Dành thời gian chất lượng cho gia đình', 30000);
  const to = await body();
  ok('OKR: 8 KR định tính từ hiến chương + KR tự tính', to.includes('Nâng cấp BIM, CAD, GIS và tự động hóa') && to.includes('tự tính'));
  await shot('live-okr-mobile.png');

  // Nhật ký
  await go('nhat-ky?t=morning'); await clickText('.card-head button', 'Viết');
  await fill({ 'Mục tiêu hôm nay': 'Hoàn tất hồ sơ thiết kế (QA)', 'Việc quan trọng #1': 'Gửi báo giá' });
  ok('Nhật ký sáng lưu được', (await body()).includes('Hoàn tất hồ sơ thiết kế'));

  // Trợ lý AI: trạng thái chưa có khoá
  await go('tro-ly'); await p.waitForFunction(() => document.body.innerText.includes('Chưa kết nối bộ não AI') || document.body.innerText.includes('PI —'), { timeout: 30000 }).catch(() => {});
  await sleep(1500);
  const ta = await body();
  ok('Trợ lý AI: hiện trạng thái "Chưa kết nối bộ não AI" khi chưa có khoá', ta.includes('Chưa kết nối bộ não AI'), ta.slice(0, 400));
  await shot('live-tro-ly-mobile.png');

  // Tổng quan đầy đủ
  await go('tong-quan'); await sleep(500);
  const tq = await body();
  ok('Tổng quan có đủ A–E', ['A. Mục tiêu 2027', 'B. Tài chính', 'C. Kinh doanh', 'D. Công việc', 'E. Hành động'].every((s) => tq.includes(s)));
  await shot('live-dashboard-mobile.png'); await shot('live-dashboard-mobile-2.png', 640); await shot('live-dashboard-mobile-3.png', 1500);

  // Sao lưu
  await go('cai-dat');
  ok('Cài đặt: có Xuất/Nhập JSON', (await body()).includes('Xuất JSON'));
  // giữ phiên sau khi tải lại
  await p.reload({ waitUntil: 'networkidle0' }); await p.waitForSelector('.bottom .tab', { timeout: 15000 });
  ok('Tải lại vẫn đăng nhập (nhớ phiên)', true);
  // desktop
  await p.setViewport({ width: 1280, height: 900 }); await go('tong-quan'); await sleep(600);
  await p.screenshot({ path: SHOTS + 'live-dashboard-desktop.png', fullPage: true });
  console.log('version.json:', await p.evaluate(() => fetch('version.json?t=' + Date.now()).then((r) => r.json()).then((j) => j.v).catch(() => '?')));
} catch (e) { fail++; console.log('✖ LỖI', e.message); }
finally {
  ok('0 lỗi console/page', errs.length === 0, errs.slice(0, 5).join('\n'));
  await b.close();
  if (uid) await admin.auth.admin.deleteUser(uid);
  const left = uid ? (await admin.from('brain_items').select('id', { count: 'exact', head: true }).eq('owner', uid)).count : 0;
  console.log(`đã xoá user tạm (dữ liệu còn lại: ${left} dòng)\n${pass} đạt / ${fail} lỗi`);
  process.exit(fail ? 1 : 0);
}
