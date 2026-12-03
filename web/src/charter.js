/** Hằng số lấy nguyên văn từ HIẾN CHƯƠNG PI CÁ NHÂN 2027 (bản riêng tư của anh). Đây là MỤC TIÊU, không phải số thực tế. */
export const YEAR = 2027;
export const GA_TARGETS = { Q1: 1_000_000_000, Q2: 1_200_000_000, Q3: 1_300_000_000, Q4: 1_500_000_000 };
export const GA_YEAR_TARGET = 5_000_000_000;
export const MIN_CONTRACTS = 6;
export const NW_GROWTH = 0.2;
export const EF_MONTHS = 6;
export const EXERCISE_WEEK = 150;
export const WAKE = '05:30';
export const SLEEP = '22:30';
export const SLEEP_HOURS = 7;
export const ENTITIES = {
  GA: { name: 'GA', full: 'GA – Công ty riêng', role: 'Doanh nghiệp của anh, nền tảng kinh doanh độc lập. Mục tiêu 2027: 5 tỷ.', color: '#0444fc' },
  HP: { name: 'HP-DESIGN', full: 'HP-DESIGN – Công việc cộng tác', role: 'Môi trường cộng tác chuyên môn. KHÔNG cộng vào doanh thu GA.', color: '#7a3cf0' },
  GG: { name: 'GG', full: 'GG – Đối tác', role: 'Quan hệ hợp tác kinh doanh. Phân định rõ doanh thu và lợi ích từng bên.', color: '#0f9d7a' },
};
export const OBJECTIVES = {
  O1: { title: 'Tài chính', icon: '💰', note: 'Ưu tiên cao nhất' },
  O2: { title: 'Sự nghiệp', icon: '🏛️' },
  O3: { title: 'Năng lực cá nhân', icon: '🧠' },
  O4: { title: 'Sức khỏe & gia đình', icon: '🌿' },
};
/** KR định tính trong hiến chương — người dùng tự chấm % */
export const CHARTER_MANUAL_KRS = [
  { objective: 'O1', title: 'Quản lý dòng tiền hằng tháng' },
  { objective: 'O2', title: 'Phát triển khách hàng riêng' },
  { objective: 'O2', title: 'Xây dựng hệ thống quản trị doanh nghiệp GA' },
  { objective: 'O3', title: 'Nâng cao năng lực kiến trúc và quy hoạch' },
  { objective: 'O3', title: 'Ứng dụng AI vào thiết kế và quản trị' },
  { objective: 'O3', title: 'Nâng cấp BIM, CAD, GIS và tự động hóa' },
  { objective: 'O3', title: 'Phát triển tư duy quản trị, kinh doanh và đầu tư' },
  { objective: 'O4', title: 'Dành thời gian chất lượng cho gia đình' },
];
export const QUARTERS = {
  Q1: { theme: 'Xây nền', items: ['Rà soát tài sản, nợ và dòng tiền', 'Xây dựng kế hoạch kinh doanh GA', 'Chuẩn hóa dữ liệu và quy trình'] },
  Q2: { theme: 'Tăng tốc', items: ['Phát triển khách hàng', 'Mở rộng quan hệ đối tác', 'Đẩy mạnh ứng dụng AI'] },
  Q3: { theme: 'Tối ưu', items: ['Tối ưu chi phí và lợi nhuận', 'Đánh giá hiệu quả đầu tư', 'Nâng cao hiệu suất hoạt động'] },
  Q4: { theme: 'Hoàn thành', items: ['Hoàn thành các hợp đồng', 'Thu hồi công nợ', 'Tổng kết tài chính', 'Đánh giá mục tiêu năm'] },
};
export const SCHEDULE = [
  { from: '05:30', to: '06:00', title: 'Thức dậy · vệ sinh và vận động', notify: 'Chào buổi sáng anh! 05:30 — dậy, vệ sinh và vận động nhẹ.' },
  { from: '06:00', to: '07:00', title: 'Đọc thông tin, lập kế hoạch ngày', notify: '06:00 — Đọc tin & lập kế hoạch ngày: chọn 3 việc quan trọng nhất.', route: 'nhat-ky' },
  { from: '07:00', to: '11:00', title: 'Công việc chuyên môn quan trọng', notify: '07:00 — Giờ vàng: tập trung việc chuyên môn quan trọng nhất.' },
  { from: '11:00', to: '13:00', title: 'Ăn trưa và nghỉ ngơi', notify: '11:00 — Nghỉ trưa, ăn uống và thư giãn.' },
  { from: '13:00', to: '17:30', title: 'Điều hành, họp và xử lý công việc', notify: '13:00 — Điều hành, họp và xử lý công việc.' },
  { from: '17:30', to: '20:00', title: 'Thể thao, gia đình', notify: '17:30 — Thể thao và thời gian cho gia đình.' },
  { from: '20:00', to: '21:30', title: 'Học tập, đọc sách, kiểm tra tài chính', notify: '20:00 — Học tập, đọc sách và kiểm tra tài chính.' },
  { from: '21:30', to: '22:30', title: 'Thư giãn và chuẩn bị ngủ', notify: '21:30 — Thư giãn, tắt màn hình, chuẩn bị ngủ.' },
  { from: '22:30', to: '05:30', title: 'Đi ngủ', notify: '22:30 — Đến giờ ngủ rồi anh. Chúc anh ngủ ngon!' },
];
export const ASSET_TYPES = ['Tiền mặt/tiết kiệm', 'Chứng khoán', 'BĐS', 'Vàng', 'Xe', 'Khác'];
export const INCOME_KEYS = [['GA', 'Thu nhập — GA'], ['HP', 'Thu nhập — HP-DESIGN'], ['GG', 'Thu nhập — GG'], ['DT', 'Thu nhập — Đầu tư'], ['KHAC', 'Thu nhập — Khác']];
export const SPEND_KEYS = [['SINH_HOAT', 'Sinh hoạt'], ['GIA_DINH', 'Gia đình'], ['TRA_NO', 'Trả nợ'], ['BAO_HIEM', 'Bảo hiểm'], ['HOC_TAP', 'Học tập'], ['KHAC', 'Khác']];
export const CONTRACT_STATUS = ['Đã ký', 'Đang thực hiện', 'Đã hoàn thành', 'Tạm dừng', 'Thanh lý'];
export const FUNDING = ['Tiền tự có', 'Vay dài hạn', 'Vay ngắn hạn', 'Khác'];
export const MOTTO = 'PHÁT TRIỂN CHÍNH MÌNH – XÂY DỰNG GA – LÀM CHỦ TÀI CHÍNH – LÀM CHỦ THỜI GIAN';
