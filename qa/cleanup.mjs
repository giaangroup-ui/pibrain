/** Xoá mọi user QA tạm (email pibrain-*@example.com) còn sót. */
import { createRequire } from 'node:module';
import { env } from './env.mjs';
const require = createRequire(new URL('../web/package.json', import.meta.url));
const { createClient } = require('@supabase/supabase-js');
const admin = createClient(env.VITE_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
let n = 0;
for (let page = 1; page < 20; page++) {
  const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 }); if (error) throw error;
  for (const u of data.users) if (/^pibrain-.*@example\.com$/.test(u.email || '')) { await admin.auth.admin.deleteUser(u.id); n++; }
  if (data.users.length < 200) break;
}
console.log(`đã xoá ${n} user QA tạm`);
