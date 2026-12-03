// PT — Trợ lý AI (Supabase Edge Function → Google Gemini API)
// Bí mật cần đặt: GEMINI_API_KEY (bắt buộc), GEMINI_MODEL (tuỳ chọn, mặc định gemini-3.8-flash).
// Khoá KHÔNG bao giờ gửi về trình duyệt.
import { CHARTER } from './charter.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8' } });

const SYSTEM = `${CHARTER}

---
HƯỚNG DẪN TRẢ LỜI CHO PI (trong app "PT"):
- Luôn trả lời bằng tiếng Việt, xưng "em", gọi người dùng là "anh"; ấm áp, ngắn gọn, có cấu trúc.
- Chỉ dùng số liệu có trong phần "DỮ LIỆU CỦA ANH" bên dưới. Ô nào trống thì nói rõ là chưa có số, KHÔNG tự bịa hay ước lượng như thật.
- Phân biệt mục tiêu / kế hoạch / kết quả thực tế. Không cộng doanh thu GA, HP-DESIGN, GG với nhau.
- Đầu tư: phân tích, chỉ ra rủi ro, nhắc nguyên tắc; KHÔNG ra quyết định mua/bán thay anh.
- Tâm lý: lắng nghe, gợi ý dựa trên khoa học; nếu có dấu hiệu khủng hoảng, khuyên anh tìm chuyên gia hoặc người thân.
- Không nói rằng mình đã đặt nhắc lịch, gửi thư hay theo dõi nền — app này chỉ nhắc khi đang mở.
- Khi anh gõ "PI – BÁO CÁO TỔNG QUAN", trình bày đủ các mục A–E theo hiến chương.`;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ ok: false, code: 'method' }, 405);

  // 1) Bắt buộc là người dùng đã đăng nhập thật (khoá anon cũng là JWT hợp lệ nên phải hỏi Auth)
  const auth = req.headers.get('Authorization') || '';
  const url = Deno.env.get('SUPABASE_URL')!;
  const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
  const u = await fetch(`${url}/auth/v1/user`, { headers: { Authorization: auth, apikey: anon } });
  if (!u.ok) return json({ ok: false, code: 'unauthorized', message: 'Phiên đăng nhập không hợp lệ.' }, 401);

  let body: any = {};
  try { body = await req.json(); } catch { return json({ ok: false, code: 'bad_request' }, 400); }

  const key = Deno.env.get('GEMINI_API_KEY');
  if (body.ping) return json({ ok: true, configured: !!key });
  if (!key) return json({ ok: false, code: 'no_key', message: 'Chưa kết nối bộ não AI (thiếu GEMINI_API_KEY).' });

  const context = String(body.context || '').slice(0, 20000);
  const msgs = (Array.isArray(body.messages) ? body.messages : []).slice(-16)
    .filter((m: any) => m && (m.role === 'user' || m.role === 'model') && typeof m.text === 'string' && m.text.trim())
    .map((m: any) => ({ role: m.role, parts: [{ text: m.text.slice(0, 6000) }] }));
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return json({ ok: false, code: 'bad_request' }, 400);

  const model = Deno.env.get('GEMINI_MODEL') || 'gemini-3.8-flash';
  const today = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: `${SYSTEM}\n\nThời điểm hiện tại (giờ Việt Nam): ${today}\n\nDỮ LIỆU CỦA ANH (do app tổng hợp từ số anh đã nhập):\n${context || '(chưa có dữ liệu)'}` }] },
      contents: msgs,
      generationConfig: { temperature: 0.6, maxOutputTokens: 4096 },
    }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const code = r.status === 400 && /API key/i.test(JSON.stringify(j)) ? 'bad_key' : r.status === 429 ? 'quota' : 'gemini_error';
    return json({ ok: false, code, status: r.status, message: j?.error?.message?.slice(0, 300) || 'Gemini lỗi' });
  }
  const text = (j?.candidates?.[0]?.content?.parts || []).map((p: any) => p.text || '').join('').trim();
  return json({ ok: true, text: text || '(Gemini không trả lời — có thể bị bộ lọc an toàn chặn. Anh thử hỏi cách khác.)', model: j?.modelVersion || model });
});
