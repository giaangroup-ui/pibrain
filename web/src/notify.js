/** Nhắc giờ theo lịch sinh hoạt (mục 7, 8 hiến chương). CHỈ chạy khi app đang mở — không phải push nền. */
import { SCHEDULE } from './charter.js';
import { toast } from './util.js';
import { ymd, toMin } from './fmt.js';

export function notifyState() {
  if (!('Notification' in window)) return { label: 'trình duyệt không hỗ trợ — chỉ hiện nhắc trong app', canAsk: false };
  const p = Notification.permission;
  return { label: p === 'granted' ? 'đã cho phép' : p === 'denied' ? 'đã chặn (mở cài đặt trình duyệt để bật lại) — chỉ nhắc trong app' : 'chưa cho phép — hiện nhắc trong app', canAsk: p === 'default' };
}
export async function requestNotify() { try { return await Notification.requestPermission(); } catch { return 'denied'; } }

export function events(now = new Date()) {
  const list = SCHEDULE.map((s) => ({ at: s.from, text: s.notify, route: s.route }));
  list.push({ at: '21:00', text: '21:00 — Tổng kết ngày: viết nhật ký tối, kiểm tra chi tiêu.', route: 'nhat-ky?t=evening' });
  if (now.getDay() === 0) list.push({ at: '20:00', text: 'Chủ nhật 20:00 — Tổng kết tuần và chọn 3 ưu tiên tuần tới.', route: 'nhat-ky?t=weekly' });
  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() === now.getDate();
  if (last) list.push({ at: '20:00', text: 'Cuối tháng — báo cáo doanh thu GA, tài sản, đầu tư và OKR.', route: 'nhat-ky?t=monthly' });
  if (last && (now.getMonth() + 1) % 3 === 0) list.push({ at: '09:00', text: 'Cuối quý — đánh giá mục tiêu, so sánh kế hoạch và thực tế.', route: 'nhat-ky?t=quarterly' });
  return list;
}

export function startNotifier(getSettings, go) {
  const KEY = 'pibrain-notified';
  async function fire(e) {
    const fired = JSON.parse(localStorage.getItem(KEY) || '{}');
    const id = `${ymd()} ${e.at} ${e.text.slice(0, 12)}`;
    if (fired[id]) return; fired[id] = 1;
    for (const k of Object.keys(fired)) if (!k.startsWith(ymd())) delete fired[k];
    localStorage.setItem(KEY, JSON.stringify(fired));
    toast(e.text, { icon: '⏰', onClick: () => e.route && go(e.route) });
    if ('Notification' in window && Notification.permission === 'granted' && document.visibilityState !== 'visible') {
      try { const reg = await navigator.serviceWorker?.getRegistration(); const opt = { body: e.text, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: id, data: { route: e.route } }; reg ? reg.showNotification('PT – Bộ não thứ 2', opt) : new Notification('PT – Bộ não thứ 2', opt); } catch {}
    }
  }
  function tick() {
    if (getSettings().notify === false) return;
    const now = new Date(), m = now.getHours() * 60 + now.getMinutes();
    for (const e of events(now)) { const t = toMin(e.at); if (m >= t && m - t <= 10) fire(e); } // trễ tối đa 10 phút (vd. vừa mở app)
  }
  tick();
  const id = setInterval(tick, 20000);
  return () => clearInterval(id);
}
