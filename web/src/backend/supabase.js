import { createClient } from '@supabase/supabase-js';
import { emitter } from './emitter.js';

const URL_ = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const STORAGE_KEY = 'pibrain-auth'; // phiên riêng của PT (độc lập với PiChat)

export async function createSupabaseBackend() {
  if (!URL_ || !KEY) throw new Error('Thiếu cấu hình máy chủ (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).');
  const recoveryLink = /type=recovery/.test(location.hash);
  const sb = createClient(URL_, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit', storage: window.localStorage, storageKey: STORAGE_KEY } });
  const ev = emitter();
  let user = null;
  const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
  const back = () => location.origin + location.pathname;

  const api = {
    mode: 'supabase',
    on: ev.on,
    async init() {
      const { data } = await sb.auth.getSession();
      user = data.session?.user || null;
      sb.auth.onAuthStateChange((event, session) => {
        const nu = session?.user || null;
        if ((nu?.id || null) !== (user?.id || null)) { user = nu; ev.emit('auth', user); }
        if (event === 'PASSWORD_RECOVERY') { api.recovery = true; ev.emit('recovery'); }
      });
      return user;
    },
    recovery: recoveryLink,
    get uid() { return user?.id || null; },
    get email() { return user?.email || ''; },
    get phone() { return user?.phone ? '+' + String(user.phone).replace(/^\+/, '') : ''; },
    get displayName() { return user?.user_metadata?.full_name || user?.email || ''; },
    async sendOtp(email) { ok(await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: back() } })); },
    async signUpPassword(id, password, name) {
      const cred = id.kind === 'phone' ? { phone: id.value } : { email: id.value, options: { emailRedirectTo: back() } };
      const d = ok(await sb.auth.signUp({ ...cred, password, options: { ...cred.options, data: { full_name: name } } }));
      if (!d.session) throw new Error('confirm_required');
    },
    async signInPassword(id, password) { ok(await sb.auth.signInWithPassword(id.kind === 'phone' ? { phone: id.value, password } : { email: id.value, password })); },
    async sendReset(email) { ok(await sb.auth.resetPasswordForEmail(email, { redirectTo: back() })); },
    async updatePassword(password) { ok(await sb.auth.updateUser({ password })); api.recovery = false; },
    async signOut() { await sb.auth.signOut(); },

    // ---- dữ liệu (bảng brain_items, RLS chỉ chủ sở hữu) ----
    async listItems() {
      const out = [];
      for (let from = 0; ; from += 1000) {
        const page = ok(await sb.from('brain_items').select('id,kind,data,created_at,updated_at').order('created_at').range(from, from + 999));
        out.push(...page); if (page.length < 1000) break;
      }
      return out;
    },
    async addItem(kind, data) { return ok(await sb.from('brain_items').insert({ kind, data }).select('id,kind,data,created_at,updated_at').single()); },
    async updateItem(id, data) { return ok(await sb.from('brain_items').update({ data }).eq('id', id).select('id,kind,data,created_at,updated_at').single()); },
    async deleteItem(id) { ok(await sb.from('brain_items').delete().eq('id', id)); },
    async deleteAll() { ok(await sb.from('brain_items').delete().eq('owner', user.id)); },
    async bulkInsert(rows) { for (let i = 0; i < rows.length; i += 500) ok(await sb.from('brain_items').insert(rows.slice(i, i + 500))); },

    // ---- Trợ lý AI (Edge Function brain-ai → Gemini; khoá chỉ nằm trên máy chủ) ----
    async ai(body) {
      const { data, error } = await sb.functions.invoke('brain-ai', { body });
      if (error) {
        let j = null; try { j = await error.context?.json?.(); } catch {}
        if (j) return j;
        return { ok: false, code: /failed to send|fetch/i.test(error.message) ? 'unreachable' : 'error', message: error.message };
      }
      return data;
    },
  };
  return api;
}
