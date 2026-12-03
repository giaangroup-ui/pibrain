/** Kiểm thử máy chủ thật: RLS brain_items + Edge Function brain-ai. Tạo 2 user tạm (Admin API), xoá sạch khi xong. */
import { createRequire } from 'node:module';
import { env } from './env.mjs';
const require = createRequire(new URL('../web/package.json', import.meta.url));
const { createClient } = require('@supabase/supabase-js');
const URL_ = env.VITE_SUPABASE_URL, ANON = env.VITE_SUPABASE_ANON_KEY;
const admin = createClient(URL_, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const tag = Date.now().toString(36); const ids = []; let pass = 0, fail = 0;
const ok = (n, c, x = '') => { c ? pass++ : fail++; console.log(c ? '✔' : '✖', n, c ? '' : x); };
async function mk(k) {
  const email = `pibrain-api-${tag}-${k}@example.com`, password = crypto.randomUUID() + 'Aa1!';
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: 'QA ' + k } }); if (error) throw error;
  ids.push(data.user.id);
  const c = createClient(URL_, ANON, { auth: { persistSession: false } }); const s = await c.auth.signInWithPassword({ email, password }); if (s.error) throw s.error;
  return { c, id: data.user.id, token: s.data.session.access_token };
}
try {
  const A = await mk('a'), B = await mk('b');
  const ins = await A.c.from('brain_items').insert({ kind: 'contract', data: { entity: 'GA', client: 'KH bí mật', signed_value: 1e9 } }).select().single();
  ok('A ghi được dữ liệu của mình', !ins.error && ins.data.owner === A.id, ins.error?.message);
  ok('A đọc lại được', (await A.c.from('brain_items').select('*')).data?.length === 1);
  const rb = await B.c.from('brain_items').select('*');
  ok('B KHÔNG đọc được dữ liệu của A (0 dòng)', !rb.error && rb.data.length === 0, JSON.stringify(rb));
  const rb2 = await B.c.from('brain_items').select('*').eq('id', ins.data.id);
  ok('B lọc theo id của A vẫn 0 dòng', rb2.data?.length === 0);
  await B.c.from('brain_items').update({ data: { hacked: true } }).eq('id', ins.data.id);
  await B.c.from('brain_items').delete().eq('id', ins.data.id);
  const still = await A.c.from('brain_items').select('data').eq('id', ins.data.id).single();
  ok('B KHÔNG sửa/xoá được dữ liệu của A', still.data?.data?.client === 'KH bí mật');
  const forge = await B.c.from('brain_items').insert({ owner: A.id, kind: 'task', data: {} });
  ok('B KHÔNG chèn được bản ghi mang owner của A', !!forge.error);
  const anon = createClient(URL_, ANON, { auth: { persistSession: false } });
  const ra = await anon.from('brain_items').select('*');
  ok('Khách chưa đăng nhập bị chặn', !!ra.error || ra.data.length === 0, JSON.stringify(ra.data));
  // Edge Function
  const fn = `${URL_}/functions/v1/brain-ai`;
  const r0 = await fetch(fn, { method: 'POST', signal: AbortSignal.timeout(30000), headers: { Authorization: `Bearer ${ANON}`, apikey: ANON, 'Content-Type': 'application/json' }, body: '{"ping":true}' });
  ok('brain-ai: chỉ khoá anon (chưa đăng nhập) → 401', r0.status === 401, String(r0.status));
  const r1 = await fetch(fn, { method: 'POST', signal: AbortSignal.timeout(30000), headers: { Authorization: `Bearer ${A.token}`, apikey: ANON, 'Content-Type': 'application/json' }, body: '{"ping":true}' });
  const j1 = await r1.json();
  ok(`brain-ai ping (đã đăng nhập) → configured=${j1.configured}`, r1.ok && j1.ok === true && typeof j1.configured === 'boolean', JSON.stringify(j1));
  const r2 = await fetch(fn, { method: 'POST', signal: AbortSignal.timeout(30000), headers: { Authorization: `Bearer ${A.token}`, apikey: ANON, 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: [{ role: 'user', text: 'Chào PI' }], context: 'test' }) });
  const j2 = await r2.json();
  ok(j1.configured ? 'brain-ai trả lời bằng Gemini' : 'brain-ai chưa có khoá → code no_key (thân thiện)', j1.configured ? j2.ok && !!j2.text : j2.code === 'no_key', JSON.stringify(j2).slice(0, 200));
} catch (e) { fail++; console.log('✖ LỖI', e.message); }
finally {
  for (const id of ids) await admin.auth.admin.deleteUser(id);
  const left = await admin.from('brain_items').select('id', { count: 'exact', head: true }).in('owner', ids.length ? ids : ['00000000-0000-0000-0000-000000000000']);
  console.log(`đã xoá ${ids.length} user tạm (dữ liệu còn lại: ${left.count ?? '?'} dòng)\n${pass} đạt / ${fail} lỗi`);
  process.exit(fail ? 1 : 0);
}
