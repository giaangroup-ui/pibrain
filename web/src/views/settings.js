import { h, toast } from '../util.js';
import { card, icon, confirmDialog, safe } from '../ui.js';
import { notifyState, requestNotify } from '../notify.js';
import { fmtDate, ymd } from '../fmt.js';
import { installButton, canOfferInstall } from '../pwa.js';

export function settingsView({ db, store, api, rerender }) {
  const st = db.settings;
  const counts = Object.entries(db).filter(([, v]) => Array.isArray(v)).reduce((n, [, v]) => n + v.length, 0);
  const exportNow = () => {
    const blob = new Blob([JSON.stringify(store.exportJson(), null, 2)], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: `pt-bo-nao-thu-2-${ymd()}.json` }); document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    safe(() => store.setSettings({ last_export: ymd() }));
  };
  const file = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, onchange: async (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    let obj; try { obj = JSON.parse(await f.text()); } catch { toast('Tệp không đọc được (không phải JSON)'); return; }
    if (!['pt-bo-nao-thu-2', 'pi-nao-thu-2'].includes(obj?.app)) { toast('Tệp không phải bản sao lưu PT'); return; }
    const replace = await confirmDialog(`Tệp có ${obj.items?.length || 0} mục (sao lưu ${fmtDate(String(obj.exported_at || '').slice(0, 10))}).\n\nĐồng ý = THAY THẾ toàn bộ dữ liệu hiện tại.\nHuỷ = chọn gộp thêm.`, 'Thay thế');
    if (!replace && !(await confirmDialog('Gộp thêm các mục trong tệp vào dữ liệu hiện tại?', 'Gộp thêm'))) return;
    const n = await safe(() => store.importJson(obj, { replace })); if (n != null) toast(`Đã nhập ${n} mục`);
  } });
  const ns = notifyState();
  return h('div', { class: 'view' }, h('div', { class: 'view-head' }, h('h1', {}, 'Cài đặt')),
    card('Tài khoản', h('p', {}, h('b', {}, api.displayName || '—')), h('p', { class: 'muted sm' }, [api.email, api.phone].filter(Boolean).join(' · ')),
      h('p', { class: 'hint' }, 'Đăng nhập bằng cùng tài khoản PiChat (Gmail hoặc số điện thoại + mật khẩu). Dữ liệu PT là riêng tư: chỉ tài khoản của anh đọc được.'),
      h('button', { class: 'btn sm danger', onclick: async () => { if (await confirmDialog('Đăng xuất khỏi PT trên máy này?', 'Đăng xuất')) api.signOut(); } }, icon('logout'), 'Đăng xuất')),
    card('Nhắc giờ theo lịch sinh hoạt',
      h('label', { class: 'switch' }, h('input', { type: 'checkbox', checked: st.notify !== false, onchange: (e) => safe(() => store.setSettings({ notify: e.target.checked }), e.target.checked ? 'Đã bật nhắc giờ' : 'Đã tắt nhắc giờ') }), h('span', {}, 'Nhắc theo lịch 05:30 → 22:30, nhật ký tối 21:00, tổng kết Chủ nhật 20:00')),
      h('p', { class: 'muted sm' }, `Thông báo trình duyệt: ${ns.label}`),
      ns.canAsk ? h('button', { class: 'btn sm', onclick: async () => { await requestNotify(); rerender(); } }, icon('bell'), 'Cho phép thông báo') : null,
      h('p', { class: 'hint' }, 'Lưu ý thật: nhắc giờ chỉ chạy khi app đang mở (kể cả chạy nền trên máy tính). Khi app đã đóng hẳn, điện thoại sẽ không reo — cần thêm Web Push ở bản sau. Bản tin tự động hằng ngày vẫn do Pi Cá Nhân gửi trong Grok Bot.')),
    card('Sao lưu & khôi phục',
      h('p', { class: 'muted sm' }, `${counts} mục dữ liệu · lần xuất gần nhất: ${st.last_export ? fmtDate(st.last_export) : 'chưa'}`),
      h('div', { class: 'row gap' }, h('button', { class: 'btn sm primary', onclick: exportNow }, icon('download'), 'Xuất JSON'), h('button', { class: 'btn sm', onclick: () => file.click() }, icon('upload'), 'Nhập JSON'), file),
      h('p', { class: 'hint' }, 'Tệp JSON chứa toàn bộ dữ liệu của anh — cất ở nơi an toàn, không gửi cho người khác.')),
    canOfferInstall() ? card('Cài đặt app', h('p', { class: 'muted sm' }, 'Cài lên điện thoại hoặc máy tính — mở như ứng dụng, không cần vào trình duyệt mỗi lần.'), installButton({ variant: 'banner' })) : null,
    card('Về app', h('p', { class: 'muted sm' }, `PT – Bộ não thứ 2 · phiên bản ${__APP_VERSION__.split('-')[0]} · tự cập nhật khi có bản mới.`)));
}
