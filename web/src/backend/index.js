export async function loadBackend() {
  const m = await import('./supabase.js');
  return m.createSupabaseBackend();
}
