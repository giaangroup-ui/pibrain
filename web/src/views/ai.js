import { h, esc, toast } from '../util.js';
import { icon, confirmDialog, safe } from '../ui.js';
import { textReport } from '../calc.js';

const md = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^#{1,4}\s*(.+)$/gm, '<b>$1</b>').replace(/^\s*[-*•]\s+/gm, '• ').replace(/\n/g, '<br>');
const QUICK = ['PI – BÁO CÁO TỔNG QUAN', 'Hôm nay em gợi ý 3 việc quan trọng nhất là gì?', 'Phân tích rủi ro tài chính của anh', 'Anh đang căng thẳng, giúp anh sắp xếp lại suy nghĩ'];

export function aiView({ db, store, api }) {
  let status = 'checking'; // checking | ready | no_key | error
  const log = h('div', { class: 'chat-log', 'aria-live': 'polite' });
  const banner = h('div', {});
  const input = h('textarea', { class: 'input chat-in', rows: 1, placeholder: 'Hỏi PI về công việc, tài chính, đầu tư, tâm lý…', 'aria-label': 'Tin nhắn cho PI', onkeydown: (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }, oninput: () => { input.style.height = 'auto'; input.style.height = Math.min(160, input.scrollHeight) + 'px'; } });
  const sendBtn = h('button', { class: 'btn primary send', 'aria-label': 'Gửi', onclick: () => send() }, icon('send'));
  const bubble = (m) => h('div', { class: 'msg ' + (m.role === 'user' ? 'me' : 'pi') }, h('div', { class: 'bubble', html: md(m.text) }));
  const history = () => [...db.chat].sort((a, b) => String(a.at).localeCompare(String(b.at)));
  function renderLog() {
    const hs = history();
    log.replaceChildren(...(hs.length ? hs.map(bubble) : [h('div', { class: 'chat-empty' }, h('div', { class: 'chat-logo' }, h('img', { src: 'icons/icon-192.png', alt: '' })), h('p', {}, 'Em là PI — bộ não thứ hai của anh. Em đọc hiến chương 2027 và số liệu anh đã nhập để giúp anh suy nghĩ, ra quyết định và hành động.'),
      h('div', { class: 'quick' }, QUICK.map((q) => h('button', { class: 'chip', onclick: () => { input.value = q; send(); } }, q))))]));
    log.scrollTop = log.scrollHeight;
  }
  function renderBanner() {
    if (status === 'no_key') banner.replaceChildren(h('div', { class: 'callout warn' }, h('b', {}, '🧠 Chưa kết nối bộ não AI. '), 'Trợ lý cần khoá Google Gemini để trả lời. Khi khoá được cài trên máy chủ, mục này tự hoạt động — anh không phải cài lại app. Trong lúc chờ, bảng ', h('a', { href: '#/tong-quan' }, 'Tổng quan'), ' vẫn tính đầy đủ từ số liệu của anh.'));
    else if (status === 'error') banner.replaceChildren(h('div', { class: 'callout warn' }, 'Chưa kết nối được máy chủ trợ lý. Kiểm tra mạng rồi thử lại.'));
    else banner.replaceChildren();
  }
  async function send() {
    const text = input.value.trim(); if (!text) return;
    if (status === 'no_key') { toast('Chưa kết nối bộ não AI — cần cài khoá Gemini'); return; }
    input.value = ''; input.style.height = 'auto'; sendBtn.disabled = true;
    const um = await safe(() => store.add('chat', { role: 'user', text, at: new Date().toISOString() })); if (!um) { sendBtn.disabled = false; return; }
    renderLog();
    const typing = h('div', { class: 'msg pi' }, h('div', { class: 'bubble typing' }, h('span'), h('span'), h('span'))); log.append(typing); log.scrollTop = log.scrollHeight;
    const messages = history().slice(-16).map((m) => ({ role: m.role === 'user' ? 'user' : 'model', text: m.text }));
    const r = await api.ai({ messages, context: textReport(db) });
    typing.remove(); sendBtn.disabled = false;
    if (r?.ok) { await safe(() => store.add('chat', { role: 'model', text: r.text, at: new Date().toISOString() })); }
    else {
      if (r?.code === 'no_key') { status = 'no_key'; renderBanner(); }
      const msg = { no_key: 'Chưa kết nối bộ não AI (thiếu khoá Gemini trên máy chủ).', bad_key: 'Khoá Gemini không hợp lệ — cần cài lại khoá.', quota: 'Gemini đang hết hạn mức (quota). Thử lại sau ít phút.', unauthorized: 'Phiên đăng nhập hết hạn — hãy đăng nhập lại.' }[r?.code] || 'Trợ lý đang lỗi: ' + (r?.message || 'không rõ');
      log.append(h('div', { class: 'msg pi' }, h('div', { class: 'bubble err' }, msg)));
    }
    renderLog();
  }
  renderLog(); renderBanner();
  api.ai({ ping: true }).then((r) => { status = r?.ok ? (r.configured ? 'ready' : 'no_key') : 'error'; renderBanner(); });
  const el = h('div', { class: 'view chat-view' },
    h('div', { class: 'view-head' }, h('h1', {}, 'Trợ lý PI'), h('button', { class: 'btn sm', onclick: async () => { if (db.chat.length && await confirmDialog('Xoá toàn bộ cuộc trò chuyện với PI?')) { for (const m of [...db.chat]) await store.remove(m); renderLog(); } } }, icon('trash'), 'Xoá')),
    banner, log, h('div', { class: 'composer' }, input, sendBtn),
    h('p', { class: 'hint center' }, 'PI chỉ phân tích, không quyết định thay anh. Số liệu gửi kèm chỉ là bản tóm tắt anh đã nhập.'));
  el.keep = true; // không vẽ lại khi dữ liệu đổi (giữ chữ đang gõ)
  return el;
}
