import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseMoney } from '../src/fmt.js';
import { entityTotals, gaQuarters, balance, cashflow, insights } from '../src/calc.js';
const empty = () => ({ settings: {}, kr: [], quarter_check: [], contract: [], asset: [], liability: [], snapshot: [], cashflow: [], investment: [], inv_review: [], task: [], habit: [], journal: [], chat: [] });
test('parseMoney kiểu Việt Nam', () => {
  assert.equal(parseMoney('1,2 tỷ'), 1.2e9); assert.equal(parseMoney('500tr'), 5e8); assert.equal(parseMoney('1.000.000'), 1e6); assert.equal(parseMoney(''), null); assert.ok(Number.isNaN(parseMoney('abc')));
});
test('không có dữ liệu → null, không bịa số', () => {
  const db = empty(); const b = balance(db), cf = cashflow(db);
  assert.equal(b.assets, null); assert.equal(b.net, null); assert.equal(b.target, null); assert.equal(cf.efTarget, null);
  assert.equal(gaQuarters([]).year.signed, null);
});
test('GA / HP-DESIGN / GG không cộng gộp', () => {
  const db = empty();
  db.contract = [{ entity: 'GA', signed_value: 850e6, collected: 255e6, realized: 300e6, cost: 120e6, quarter: 'Q1' }, { entity: 'HP', signed_value: 2e9 }, { entity: 'GG', signed_value: 1e9 }];
  const ga = entityTotals(db.contract, 'GA');
  assert.equal(ga.signed, 850e6); assert.equal(ga.receivable, 595e6); assert.equal(ga.profit, 180e6);
  const q = gaQuarters(db.contract); assert.equal(q.year.signed, 850e6); assert.equal(q.rows[0].pSigned, 0.85);
});
test('tài sản ròng +20% và quỹ dự phòng 6 tháng', () => {
  const db = empty(); db.asset = [{ type: 'Tiền mặt/tiết kiệm', value: 600e6 }]; db.liability = [{ balance: 50e6, term: 'Ngắn hạn' }];
  db.settings = { baseline_networth: 500e6, avg_spend: 40e6, emergency_fund: 120e6 };
  const b = balance(db), cf = cashflow(db);
  assert.equal(b.net, 550e6); assert.equal(b.target, 600e6); assert.ok(Math.abs(b.growth - 0.1) < 1e-9);
  assert.equal(cf.efTarget, 240e6); assert.equal(cf.efProgress, 0.5);
  assert.ok(insights(db).risks.some((r) => r.includes('Quỹ dự phòng')));
});
test('cảnh báo đầu tư bằng vay ngắn hạn', () => {
  const db = empty(); db.investment = [{ type: 'CK', symbol: 'ABC', capital: 1e8, current_value: 9e7, funding: 'Vay ngắn hạn' }];
  assert.ok(insights(db).risks.some((r) => r.includes('Vi phạm nguyên tắc')));
});
