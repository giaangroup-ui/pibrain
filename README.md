# PT – Bộ não thứ 2

Hệ thống điều hành cá nhân theo **Hiến chương PI CÁ NHÂN 2027** (bản đầy đủ giữ riêng tư, không đưa lên repo công khai): một app riêng (PWA), cài được trên điện thoại và máy tính, tự cập nhật.

**Live:** https://giaangroup-ui.github.io/pibrain/

## Chức năng (v1)
| Mục | Nội dung |
|---|---|
| Tổng quan | “PI – BÁO CÁO TỔNG QUAN” mục A–E, tính **chỉ từ số đã nhập** (ô trống = —, không bịa số); nút Sao chép báo cáo |
| Mục tiêu | OKR O1–O4: KR tự tính (tài sản ròng +20%, quỹ dự phòng, doanh thu GA, số HĐ, vận động, giờ dậy/ngủ) + 8 KR định tính tự chấm %; kế hoạch Q1–Q4 có checklist |
| Kinh doanh | GA / HP-DESIGN / GG **tách biệt, không cộng gộp**; HĐ: giá trị ký, đã thực hiện, đã thu, công nợ, chi phí, lợi nhuận; GA theo quý 1 / 1,2 / 1,3 / 1,5 tỷ |
| Tài chính | Tài sản, nợ, số chốt tháng, mục tiêu +20% so với đầu kỳ, dòng tiền tháng (thu 5 nguồn tách riêng, chi 6 nhóm), quỹ dự phòng 6 tháng |
| Đầu tư | Chứng khoán / BĐS: vốn, ngày, giá mua, KL, giá trị hiện tại, lý do, rủi ro, thoái vốn, nguồn vốn (cảnh báo vay ngắn hạn), lãi/lỗ; nhắc đánh giá tháng & cân bằng quý. Không có tự động mua/bán |
| Lịch & kỷ luật | Lịch sinh hoạt mục 7 (đánh dấu khung giờ hiện tại), ★ 3 việc quan trọng nhất hôm nay, việc có hạn / quá hạn, kỷ luật: dậy, ngủ, phút vận động / 150, thời gian gia đình |
| Nhật ký | Sáng / Tối / Tuần / Tháng / Quý theo mục 8 |
| Trợ lý AI | Edge Function `brain-ai` → Google Gemini, system prompt = hiến chương (sinh `charter.ts` bằng `gen-charter.py` từ file riêng, không commit), ngữ cảnh = báo cáo tổng hợp dữ liệu của anh |
| Cài đặt | Nhắc giờ khi app đang mở (+ thông báo trình duyệt), Xuất / Nhập JSON, đăng xuất |

## Kiến trúc
- `web/`: Vite PWA (JS thuần), Supabase Auth (Gmail hoặc SĐT + mật khẩu, **cùng tài khoản PiChat**, phiên riêng `pibrain-auth`), service worker + `version.json` để tự cập nhật.
- Supabase project dùng chung với PiChat (`fkccxzworbmxonqtqnnl`): bảng `public.brain_items(owner, kind, data jsonb)`. RLS bật + FORCE; mọi policy `auth.uid() = owner`; anon không có quyền; không có TRUNCATE; trigger giữ nguyên owner. Migration: `supabase/migrations/101_brain.sql`.
- `supabase/functions/brain-ai`: kiểm tra phiên người dùng thật qua Auth, đọc bí mật `GEMINI_API_KEY` (và `GEMINI_MODEL`, mặc định `gemini-3.8-flash`). Khoá không bao giờ xuống trình duyệt. Chưa có khoá → trả `no_key`, app hiện “Chưa kết nối bộ não AI”.
- Nút **Cài đặt app** hiện trên màn đăng nhập, thanh đầu trang và bảng Tổng quan cho tới khi app đã được cài (hoặc đang chạy ở chế độ standalone). Chrome/Edge/Android: hộp thoại cài gốc. iPhone/iPad Safari: hướng dẫn Chia sẻ → Thêm vào MH chính. Zalo/Facebook: hướng dẫn mở Safari/Chrome. Safari macOS: Tệp → Add to Dock. Firefox: hướng dẫn dùng Chrome/Edge.
- GitHub Actions: `npm test` → build (kiểm tra bundle không chứa khoá bí mật) → GitHub Pages. Secrets: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (chỉ khoá anon).

## Bật Trợ lý AI (khi có khoá Gemini)
1. Tạo khoá tại https://aistudio.google.com/apikey (đăng nhập Gmail → *Create API key*).
2. Đặt khoá làm bí mật của Edge Function (một trong hai cách, **không dán khoá vào chat / mã nguồn**):
   - Dashboard: Supabase → project *pichat* → Edge Functions → **Secrets** → *Add new secret*: tên `GEMINI_API_KEY`, giá trị = khoá → Save.
   - CLI: `supabase secrets set --remote=fkccxzworbmxonqtqnnl GEMINI_API_KEY=<khoá>`
3. Không cần build lại app; mở tab Trợ lý là dùng được.

## Kiểm thử
- `cd tests && npm test` — RLS trên Postgres (PGlite): người khác không đọc/sửa/xoá/chèn hộ, anon bị chặn, không TRUNCATE.
- `cd web && npm test` — tính toán (không bịa số, không cộng gộp 3 tổ chức, +20%, quỹ 6 tháng, cảnh báo vay ngắn hạn).
- `PIBRAIN_ENV=<file env có SUPABASE_SERVICE_ROLE_KEY> node qa/live-api.mjs` — RLS + Edge Function trên máy chủ thật (2 user tạm, tự xoá).
- `PIBRAIN_ENV=… node qa/live-ui.mjs` — giao diện thật, ảnh mobile vào `qa-shots/` (1 user tạm, tự xoá). `node qa/cleanup.mjs` xoá user QA còn sót.

## Giới hạn hiện tại (nói thật)
- Nhắc giờ chỉ chạy khi app đang mở; app đóng hẳn thì không có thông báo đẩy (cần Web Push – bản sau).
- Không kết nối ngân hàng / chứng khoán: số liệu do anh nhập hoặc nhập lại từ file JSON.
