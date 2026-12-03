/** Tính toán thuần (không bịa số): mọi hàm trả null khi thiếu dữ liệu. */
import { isNum, ymd, ym, parseYmd, addDays, weekStart, toMin, quarterOf, fmtShort, fmtPct, fmtVnd, daysBetween, fmtDate } from './fmt.js';
import { YEAR, GA_TARGETS, GA_YEAR_TARGET, MIN_CONTRACTS, NW_GROWTH, EF_MONTHS, EXERCISE_WEEK, ENTITIES, OBJECTIVES, QUARTERS, INCOME_KEYS, SPEND_KEYS } from './charter.js';

const sum = (arr, f) => { let s = null; for (const x of arr) { const v = f(x); if (isNum(v)) s = (s ?? 0) + v; } return s; };
const sub = (a, b) => (isNum(a) && isNum(b) ? a - b : isNum(a) && !isNum(b) ? null : null);
const ratio = (a, b) => (isNum(a) && isNum(b) && b !== 0 ? a / b : null);

// ---------- Kinh doanh ----------
export const receivable = (c) => (isNum(c.signed_value) && isNum(c.collected) ? c.signed_value - c.collected : isNum(c.signed_value) && !isNum(c.collected) ? null : null);
export const profit = (c) => (isNum(c.realized) && isNum(c.cost) ? c.realized - c.cost : null);
export const contractQuarter = (c) => c.quarter || (String(c.signed_date || '').startsWith(String(YEAR)) ? quarterOf(c.signed_date) : null);
export function entityTotals(contracts, entity) {
  const cs = contracts.filter((c) => c.entity === entity);
  return {
    count: cs.length,
    active: cs.filter((c) => !['Đã hoàn thành', 'Thanh lý'].includes(c.status)).length,
    signed: sum(cs, (c) => c.signed_value), realized: sum(cs, (c) => c.realized), collected: sum(cs, (c) => c.collected),
    receivable: sum(cs, receivable), cost: sum(cs, (c) => c.cost), profit: sum(cs, profit), my_share: sum(cs, (c) => c.my_share),
  };
}
/** GA theo quý năm 2027 (chỉ hợp đồng GA, quý ghi nhận) */
export function gaQuarters(contracts) {
  const ga = contracts.filter((c) => c.entity === 'GA');
  const rows = Object.entries(GA_TARGETS).map(([q, target]) => {
    const cs = ga.filter((c) => contractQuarter(c) === q);
    const signed = sum(cs, (c) => c.signed_value), realized = sum(cs, (c) => c.realized), collected = sum(cs, (c) => c.collected);
    return { q, target, theme: QUARTERS[q].theme, count: cs.length, signed, realized, collected, pSigned: ratio(signed, target), pRealized: ratio(realized, target), pCollected: ratio(collected, target) };
  });
  const yr = ga.filter((c) => contractQuarter(c));
  const signed = sum(yr, (c) => c.signed_value), realized = sum(yr, (c) => c.realized), collected = sum(yr, (c) => c.collected);
  return { rows, year: { target: GA_YEAR_TARGET, count: yr.length, signed, realized, collected, pSigned: ratio(signed, GA_YEAR_TARGET), pRealized: ratio(realized, GA_YEAR_TARGET), pCollected: ratio(collected, GA_YEAR_TARGET) } };
}

// ---------- Tài chính ----------
export function balance(db) {
  const assets = sum(db.asset, (a) => a.value);
  const liabilities = sum(db.liability, (l) => l.balance);
  const cash = sum(db.asset.filter((a) => a.type === 'Tiền mặt/tiết kiệm'), (a) => a.value);
  const invest = sum(db.investment.filter((i) => i.status !== 'Đã thoái vốn'), (i) => i.current_value);
  const live = db.asset.length || db.liability.length ? { assets, liabilities, net: (assets ?? 0) - (liabilities ?? 0), source: 'live' } : null;
  const snaps = [...db.snapshot].filter((s) => s.month).sort((a, b) => a.month.localeCompare(b.month));
  const last = snaps.at(-1);
  const current = live || (last && isNum(last.assets) ? { assets: last.assets, liabilities: last.liabilities ?? 0, net: last.assets - (last.liabilities ?? 0), source: 'snapshot', month: last.month } : null);
  const st = db.settings || {};
  const firstOfYear = snaps.find((s) => s.month.startsWith(String(YEAR)) && isNum(s.assets));
  const baseline = isNum(st.baseline_networth) ? { net: st.baseline_networth, date: st.baseline_date || null, source: 'settings' }
    : firstOfYear ? { net: firstOfYear.assets - (firstOfYear.liabilities ?? 0), date: firstOfYear.month, source: 'snapshot' } : null;
  const target = baseline ? baseline.net * (1 + NW_GROWTH) : null;
  const growth = baseline && current && baseline.net !== 0 ? (current.net - baseline.net) / Math.abs(baseline.net) : null;
  const shortDebt = sum(db.liability.filter((l) => l.term === 'Ngắn hạn'), (l) => l.balance);
  return { assets: current?.assets ?? null, liabilities: current?.liabilities ?? null, net: current?.net ?? null, cash, invest, current, baseline, target, growth, progress: growth != null ? growth / NW_GROWTH : null, shortDebt, snaps };
}
export const cfIncome = (m) => sum(INCOME_KEYS, ([k]) => m.income?.[k]);
export const cfSpend = (m) => sum(SPEND_KEYS, ([k]) => m.spend?.[k]);
export function cashflow(db, month = ym()) {
  const months = [...db.cashflow].filter((m) => m.month).sort((a, b) => a.month.localeCompare(b.month));
  const cur = months.find((m) => m.month === month) || null;
  const spends = months.map(cfSpend).filter((v) => isNum(v) && v > 0);
  const st = db.settings || {};
  const avgSpend = isNum(st.avg_spend) ? st.avg_spend : spends.length ? spends.reduce((a, b) => a + b, 0) / spends.length : null;
  const efTarget = isNum(avgSpend) ? avgSpend * EF_MONTHS : null;
  const efNow = isNum(st.emergency_fund) ? st.emergency_fund : null;
  const journalSpend = sum(db.journal.filter((j) => j.type === 'evening' && String(j.date || '').startsWith(month)), (j) => j.spending);
  return { months, cur, income: cur ? cfIncome(cur) : null, spend: cur ? cfSpend(cur) : null, net: cur && isNum(cfIncome(cur)) && isNum(cfSpend(cur)) ? cfIncome(cur) - cfSpend(cur) : null,
    avgSpend, avgSource: isNum(st.avg_spend) ? 'settings' : spends.length ? `${spends.length} tháng đã nhập` : null, efTarget, efNow, efProgress: ratio(efNow, efTarget), efMonths: ratio(efNow, avgSpend), journalSpend };
}

// ---------- Đầu tư ----------
export const invReturn = (i) => (isNum(i.current_value) && isNum(i.capital) ? i.current_value - i.capital : null);
export const invReturnPct = (i) => ratio(invReturn(i), i.capital);
export function portfolio(db, now = new Date()) {
  const open = db.investment.filter((i) => i.status !== 'Đã thoái vốn');
  const by = (t) => { const xs = open.filter((i) => i.type === t); return { count: xs.length, capital: sum(xs, (i) => i.capital), value: sum(xs, (i) => i.current_value), ret: sum(xs, invReturn) }; };
  const total = { count: open.length, capital: sum(open, (i) => i.capital), value: sum(open, (i) => i.current_value), ret: sum(open, invReturn) };
  total.retPct = ratio(total.ret, total.capital);
  const month = ym(now), q = `${now.getFullYear()}-Q${Math.ceil((now.getMonth() + 1) / 3)}`;
  const monthReviewed = db.inv_review.some((r) => r.type === 'month' && r.period === month);
  const quarterRebalanced = db.inv_review.some((r) => r.type === 'quarter' && r.period === q);
  const lastMonthOfQ = (now.getMonth() + 1) % 3 === 0;
  const heavy = isNum(total.value) && total.value > 0 ? open.filter((i) => isNum(i.current_value) && i.current_value / total.value > 0.2) : [];
  const shortLoan = open.filter((i) => i.funding === 'Vay ngắn hạn');
  return { open, CK: by('CK'), BDS: by('BĐS'), total, month, q, monthReviewed, quarterRebalanced, lastMonthOfQ, heavy, shortLoan };
}

// ---------- Lịch & kỷ luật ----------
export function tasksInfo(db, now = new Date()) {
  const today = ymd(now), soon = ymd(addDays(now, 7));
  const open = db.task.filter((t) => t.status !== 'done');
  const overdue = open.filter((t) => t.due && t.due < today).sort((a, b) => a.due.localeCompare(b.due));
  const dueSoon = open.filter((t) => t.due && t.due >= today && t.due <= soon).sort((a, b) => a.due.localeCompare(b.due));
  const doing = open.filter((t) => t.status === 'doing');
  const top3 = db.task.filter((t) => t.top3 === today).slice(0, 3);
  const next = [...open].sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
  return { today, open, overdue, dueSoon, doing, top3, next };
}
export function habitsInfo(db, now = new Date()) {
  const ws = ymd(weekStart(now)), today = ymd(now);
  const byDate = new Map(db.habit.map((h) => [h.date, h]));
  const week = db.habit.filter((h) => h.date >= ws && h.date <= today);
  const exercise = sum(week, (h) => h.exercise_min);
  const last7 = [...Array(7)].map((_, i) => byDate.get(ymd(addDays(now, -i)))).filter(Boolean);
  const wakeOk = last7.filter((h) => toMin(h.wake) != null && toMin(h.wake) <= toMin('05:45')).length;
  const wakeN = last7.filter((h) => toMin(h.wake) != null).length;
  const sleepOk = last7.filter((h) => { const m = toMin(h.sleep); return m != null && m >= toMin('21:00') && m <= toMin('22:45'); }).length;
  const sleepN = last7.filter((h) => toMin(h.sleep) != null).length;
  const durs = [];
  for (let i = 1; i <= 7; i++) { const d = byDate.get(ymd(addDays(now, -i))), n = byDate.get(ymd(addDays(now, -i + 1))); const s = toMin(d?.sleep), w = toMin(n?.wake); if (s != null && w != null) { let m = w - s; if (m <= 0) m += 1440; if (m < 16 * 60) durs.push(m / 60); } }
  const family = week.filter((h) => h.family).length;
  const dayOfWeek = ((now.getDay() + 6) % 7) + 1;
  return { exercise, exerciseTarget: EXERCISE_WEEK, exerciseP: ratio(exercise ?? 0, EXERCISE_WEEK), wakeOk, wakeN, sleepOk, sleepN, sleepAvg: durs.length ? durs.reduce((a, b) => a + b, 0) / durs.length : null, family, dayOfWeek, today: byDate.get(today) || null, logged: week.length };
}

// ---------- OKR ----------
export function okr(db, now = new Date()) {
  const b = balance(db), cf = cashflow(db, ym(now)), gq = gaQuarters(db.contract), h = habitsInfo(db, now), pf = portfolio(db, now);
  const clamp = (v) => (isNum(v) ? Math.max(0, Math.min(1, v)) : null);
  const auto = {
    O1: [
      { title: 'Tài sản ròng +20% so với đầu năm', value: b.growth != null ? `${fmtPct(b.growth, 1)} / 20%` : 'Chưa có số đầu kỳ', p: clamp(b.progress), hint: b.baseline ? `Đầu kỳ ${fmtShort(b.baseline.net)} → mục tiêu ${fmtShort(b.target)}` : 'Nhập tài sản ròng đầu kỳ ở Tài chính' },
      { title: 'Quỹ dự phòng = 6 tháng chi tiêu', value: cf.efTarget != null && cf.efNow != null ? `${fmtShort(cf.efNow)} / ${fmtShort(cf.efTarget)}` : 'Chưa đủ số liệu', p: clamp(cf.efProgress), hint: cf.avgSpend == null ? 'Cần chi tiêu tháng bình quân' : cf.efNow == null ? 'Cần số quỹ dự phòng hiện có' : `${cf.efMonths?.toFixed(1).replace('.', ',')} tháng chi tiêu` },
      { title: 'Đánh giá danh mục đầu tư tháng này', value: pf.monthReviewed ? 'Đã đánh giá' : 'Chưa', p: pf.monthReviewed ? 1 : 0, hint: 'Đánh giá hàng tháng, cân bằng mỗi quý' },
    ],
    O2: [
      { title: 'Doanh thu GA 5 tỷ (đã ký)', value: `${fmtShort(gq.year.signed)} / 5 tỷ`, p: clamp(gq.year.pSigned), hint: `Đã thực hiện ${fmtShort(gq.year.realized)} · Đã thu ${fmtShort(gq.year.collected)}` },
      { title: 'Tối thiểu 6 hợp đồng GA', value: `${gq.year.count} / ${MIN_CONTRACTS}`, p: clamp(gq.year.count / MIN_CONTRACTS), hint: 'Đếm hợp đồng GA có quý ghi nhận 2027' },
    ],
    O3: [],
    O4: [
      { title: 'Vận động ≥150 phút/tuần', value: `${h.exercise ?? 0} / 150 phút`, p: clamp(h.exerciseP), hint: 'Tuần này (từ Thứ Hai)' },
      { title: 'Dậy 05:30 (7 ngày qua)', value: h.wakeN ? `${h.wakeOk}/${h.wakeN} ngày đúng giờ` : 'Chưa ghi', p: h.wakeN ? h.wakeOk / h.wakeN : null, hint: 'Tính đúng nếu dậy trước 05:45' },
      { title: 'Ngủ 22:30 · ~7 giờ', value: h.sleepN ? `${h.sleepOk}/${h.sleepN} ngày đúng giờ${h.sleepAvg ? ` · TB ${h.sleepAvg.toFixed(1).replace('.', ',')} giờ` : ''}` : 'Chưa ghi', p: h.sleepN ? h.sleepOk / h.sleepN : null, hint: 'Đúng giờ nếu ngủ 21:00–22:45' },
    ],
  };
  const res = {};
  for (const o of Object.keys(OBJECTIVES)) {
    const manual = db.kr.filter((k) => k.objective === o).map((k) => ({ ...k, p: isNum(k.progress) ? clamp(k.progress / 100) : null, manual: true }));
    const all = [...auto[o], ...manual];
    const ps = all.map((x) => x.p).filter(isNum);
    res[o] = { ...OBJECTIVES[o], auto: auto[o], manual, avg: ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : null };
  }
  return res;
}

// ---------- Rủi ro & đề xuất (mục E) ----------
export function insights(db, now = new Date()) {
  const b = balance(db), cf = cashflow(db, ym(now)), gq = gaQuarters(db.contract), t = tasksInfo(db, now), pf = portfolio(db, now), h = habitsInfo(db, now);
  const ga = entityTotals(db.contract, 'GA');
  const risks = [], tips = [];
  if (pf.shortLoan.length) risks.push(`Vi phạm nguyên tắc: ${pf.shortLoan.length} khoản đầu tư dùng vốn vay ngắn hạn (${pf.shortLoan.map((i) => i.symbol).join(', ')}).`);
  if (isNum(b.shortDebt) && b.shortDebt > 0 && pf.open.length) risks.push(`Đang có nợ ngắn hạn ${fmtShort(b.shortDebt)} trong khi vẫn giữ danh mục đầu tư — kiểm tra lại nguồn vốn.`);
  if (cf.efTarget != null && cf.efNow != null && cf.efNow < cf.efTarget) risks.push(`Quỹ dự phòng mới đủ ${cf.efMonths.toFixed(1).replace('.', ',')}/6 tháng chi tiêu (thiếu ${fmtShort(cf.efTarget - cf.efNow)}).`);
  if (t.overdue.length) risks.push(`${t.overdue.length} việc quá hạn: ${t.overdue.slice(0, 3).map((x) => x.title).join('; ')}${t.overdue.length > 3 ? '…' : ''}.`);
  if (isNum(ga.receivable) && ga.receivable > 0) risks.push(`Công nợ phải thu GA còn ${fmtShort(ga.receivable)} — theo dõi thu hồi.`);
  if (isNum(cf.net) && cf.net < 0) risks.push(`Dòng tiền ròng tháng này âm ${fmtShort(-cf.net)}.`);
  if (pf.heavy.length) risks.push(`Tập trung danh mục: ${pf.heavy.map((i) => i.symbol).join(', ')} chiếm trên 20% giá trị danh mục.`);
  if (now.getFullYear() === 2027) {
    const qi = Math.ceil((now.getMonth() + 1) / 3) - 1, row = gq.rows[qi];
    const elapsed = (now - new Date(2027, qi * 3, 1)) / (new Date(2027, qi * 3 + 3, 1) - new Date(2027, qi * 3, 1));
    if (elapsed > 0.33 && (row.pSigned ?? 0) < elapsed * 0.8) risks.push(`${row.q}: doanh thu GA đã ký mới ${fmtPct(row.pSigned ?? 0)} mục tiêu ${fmtShort(row.target)} khi đã qua ${fmtPct(elapsed)} quý.`);
  }
  if (gq.year.count < MIN_CONTRACTS && gq.year.count > 0 && isNum(gq.year.signed)) {
    const left = MIN_CONTRACTS - gq.year.count, need = (GA_YEAR_TARGET - gq.year.signed) / left;
    if (need > 0) tips.push(`Còn ${left} hợp đồng để đủ 6 — bình quân mỗi hợp đồng cần ~${fmtShort(need)} để đạt 5 tỷ.`);
  }
  if (!pf.monthReviewed && pf.open.length) tips.push(`Chưa đánh giá danh mục đầu tư tháng ${pf.month.slice(5)} (nguyên tắc: hàng tháng).`);
  if (pf.lastMonthOfQ && !pf.quarterRebalanced && pf.open.length) tips.push(`Tháng cuối quý: đến lúc cân bằng danh mục (${pf.q}).`);
  if (h.dayOfWeek >= 4 && (h.exercise ?? 0) < (150 * h.dayOfWeek) / 7 * 0.7) tips.push(`Vận động tuần này mới ${h.exercise ?? 0}/150 phút — xếp thêm buổi 17:30.`);
  // dữ liệu còn thiếu
  const missing = [];
  if (!b.baseline) missing.push('tài sản ròng đầu kỳ');
  if (!db.asset.length && !db.snapshot.length) missing.push('danh sách tài sản');
  if (cf.avgSpend == null) missing.push('chi tiêu tháng');
  if (cf.efNow == null) missing.push('quỹ dự phòng hiện có');
  if (!db.contract.some((c) => c.entity === 'GA')) missing.push('hợp đồng GA');
  if (!db.investment.length) missing.push('danh mục đầu tư');
  if (missing.length) tips.push(`Cần nhập thêm: ${missing.join(', ')} — PI không tự suy diễn số chưa có.`);
  if (!t.top3.length) tips.push('Chọn 3 việc quan trọng nhất hôm nay (đánh dấu ★ ở mục Việc).');
  const priorities = t.top3.length ? t.top3.map((x) => x.title) : t.next.slice(0, 3).map((x) => x.title + (x.due ? ` (hạn ${fmtDate(x.due)})` : ''));
  return { risks, tips, priorities, missing };
}

/** Báo cáo dạng văn bản (dùng cho nút Sao chép và làm ngữ cảnh cho Trợ lý AI) */
export function textReport(db, now = new Date()) {
  const b = balance(db), cf = cashflow(db, ym(now)), gq = gaQuarters(db.contract), t = tasksInfo(db, now), pf = portfolio(db, now), h = habitsInfo(db, now), o = okr(db, now), ins = insights(db, now);
  const L = [];
  L.push(`PI – BÁO CÁO TỔNG QUAN (${fmtDate(ymd(now))})`, '');
  L.push('A. MỤC TIÊU 2027');
  for (const [k, v] of Object.entries(o)) {
    L.push(`- ${k} ${v.title}: trung bình ${fmtPct(v.avg)}`);
    for (const x of [...v.auto, ...v.manual]) L.push(`  · ${x.title}: ${x.value ?? (isNum(x.progress) ? x.progress + '%' : 'chưa chấm')}`);
  }
  L.push('', 'B. TÀI CHÍNH');
  L.push(`- Tổng tài sản: ${fmtVnd(b.assets)} · Tổng nợ: ${fmtVnd(b.liabilities)} · Tài sản ròng: ${fmtVnd(b.net)}${b.current?.source === 'snapshot' ? ` (theo số chốt ${b.current.month})` : ''}`);
  L.push(`- Tiền mặt/tiết kiệm: ${fmtVnd(b.cash)} · Đầu tư (giá trị hiện tại): ${fmtVnd(b.invest)} · Nợ ngắn hạn: ${fmtVnd(b.shortDebt)}`);
  L.push(`- Tài sản ròng đầu kỳ: ${fmtVnd(b.baseline?.net)} · Mục tiêu cuối 2027: ${fmtVnd(b.target)} · Tăng trưởng: ${fmtPct(b.growth, 1)}`);
  L.push(`- Tháng ${now.getMonth() + 1}: thu ${fmtVnd(cf.income)} · chi ${fmtVnd(cf.spend)} · ròng ${fmtVnd(cf.net)} · chi tiêu bình quân ${fmtVnd(cf.avgSpend)} · quỹ dự phòng ${fmtVnd(cf.efNow)} / mục tiêu ${fmtVnd(cf.efTarget)}`);
  for (const m of cf.months.slice(-6)) L.push(`  · ${m.month}: thu ${fmtVnd(cfIncome(m))}, chi ${fmtVnd(cfSpend(m))}`);
  L.push('', 'C. KINH DOANH (3 tổ chức tách biệt, không cộng gộp)');
  for (const e of Object.keys(ENTITIES)) {
    const x = entityTotals(db.contract, e);
    L.push(`- ${ENTITIES[e].name}: ${x.count} HĐ · đã ký ${fmtVnd(x.signed)} · đã thực hiện ${fmtVnd(x.realized)} · đã thu ${fmtVnd(x.collected)} · công nợ ${fmtVnd(x.receivable)} · chi phí ${fmtVnd(x.cost)} · lợi nhuận ${fmtVnd(x.profit)}${e !== 'GA' ? ` · phần của anh ${fmtVnd(x.my_share)}` : ''}`);
  }
  L.push(`- GA theo quý: ${gq.rows.map((r) => `${r.q} ký ${fmtShort(r.signed)}/${fmtShort(r.target)}`).join(' · ')}`);
  for (const c of db.contract.slice(0, 40)) L.push(`  · [${ENTITIES[c.entity]?.name}] ${c.code || ''} ${c.client || ''} – ${c.scope || ''}: ký ${fmtShort(c.signed_value)}, thực hiện ${fmtShort(c.realized)}, thu ${fmtShort(c.collected)}, ${c.status || ''}`);
  L.push('', 'ĐẦU TƯ');
  L.push(`- Danh mục: ${pf.total.count} khoản · vốn ${fmtVnd(pf.total.capital)} · hiện tại ${fmtVnd(pf.total.value)} · lãi/lỗ ${fmtVnd(pf.total.ret)} (${fmtPct(pf.total.retPct, 1)}) · đánh giá tháng: ${pf.monthReviewed ? 'đã' : 'chưa'}`);
  for (const i of pf.open.slice(0, 40)) L.push(`  · ${i.type} ${i.symbol}: vốn ${fmtShort(i.capital)}, hiện tại ${fmtShort(i.current_value)}, mua ${fmtDate(i.date)}, nguồn ${i.funding || '—'}; lý do: ${i.reason || '—'}; rủi ro: ${i.risk || '—'}; thoái vốn: ${i.exit_plan || '—'}`);
  L.push('', 'D. CÔNG VIỆC');
  L.push(`- Đang làm: ${t.doing.map((x) => x.title).join('; ') || '—'}`);
  L.push(`- Sắp đến hạn (7 ngày): ${t.dueSoon.map((x) => `${x.title} (${fmtDate(x.due)})`).join('; ') || '—'}`);
  L.push(`- Tồn đọng/quá hạn: ${t.overdue.map((x) => `${x.title} (${fmtDate(x.due)})`).join('; ') || '—'}`);
  L.push(`- Sức khỏe tuần này: vận động ${h.exercise ?? 0}/150 phút · dậy đúng giờ ${h.wakeOk}/${h.wakeN} · ngủ đúng giờ ${h.sleepOk}/${h.sleepN} · ngày có thời gian gia đình ${h.family}`);
  L.push('', 'E. HÀNH ĐỘNG');
  L.push(`- 3 ưu tiên: ${ins.priorities.join('; ') || '—'}`);
  L.push(`- Rủi ro: ${ins.risks.join(' ') || 'Chưa phát hiện từ số liệu đã nhập.'}`);
  L.push(`- Đề xuất: ${ins.tips.join(' ') || '—'}`);
  const js = [...db.journal].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 5);
  if (js.length) { L.push('', 'NHẬT KÝ GẦN ĐÂY'); for (const j of js) L.push(`- ${j.type} ${j.date}: ${Object.entries(j).filter(([k, v]) => !k.startsWith('_') && !['type', 'date'].includes(k) && v !== '' && v != null).map(([k, v]) => `${k}=${String(v).slice(0, 200)}`).join('; ')}`); }
  return L.join('\n');
}
export { daysBetween };
