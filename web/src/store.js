/** Kho dữ liệu trong bộ nhớ: gom brain_items theo loại, phẳng hoá data → { _id, _kind, _at, ...data } */
import { emitter } from './backend/emitter.js';
export const KINDS = ['settings', 'kr', 'quarter_check', 'contract', 'asset', 'liability', 'snapshot', 'cashflow', 'investment', 'inv_review', 'task', 'habit', 'journal', 'chat'];
const flat = (r) => ({ ...r.data, _id: r.id, _kind: r.kind, _at: r.created_at, _upd: r.updated_at });
const strip = (o) => Object.fromEntries(Object.entries(o).filter(([k, v]) => !k.startsWith('_') && v !== undefined));

export function createStore(api) {
  const ev = emitter();
  let rows = [];
  const db = {};
  function rebuild() {
    for (const k of KINDS) db[k] = [];
    for (const r of rows) db[r.kind]?.push(flat(r));
    const s = db.settings[0];
    db.settings = s ? s : {};
    db._settingsId = s?._id || null;
    ev.emit('change', db);
  }
  rebuild();
  const store = {
    db, on: ev.on, loaded: false,
    async load() { rows = await api.listItems(); store.loaded = true; rebuild(); },
    async add(kind, data) { const r = await api.addItem(kind, strip(data)); rows.push(r); rebuild(); return flat(r); },
    async update(item, patch) {
      const data = strip({ ...item, ...patch });
      const r = await api.updateItem(item._id, data); rows = rows.map((x) => (x.id === r.id ? r : x)); rebuild(); return flat(r);
    },
    async remove(item) { await api.deleteItem(item._id); rows = rows.filter((x) => x.id !== item._id); rebuild(); },
    async setSettings(patch) {
      const cur = db._settingsId ? rows.find((x) => x.id === db._settingsId) : null;
      if (cur) { const r = await api.updateItem(cur.id, { ...cur.data, ...patch }); rows = rows.map((x) => (x.id === r.id ? r : x)); }
      else rows.push(await api.addItem('settings', patch));
      rebuild();
    },
    exportJson() {
      return { app: 'pt-bo-nao-thu-2', format: 1, exported_at: new Date().toISOString(), count: rows.length, items: rows.map((r) => ({ kind: r.kind, data: r.data, created_at: r.created_at })) };
    },
    async importJson(obj, { replace = false } = {}) {
      if (!obj || !['pt-bo-nao-thu-2', 'pi-nao-thu-2'].includes(obj.app) || !Array.isArray(obj.items)) throw new Error('Tệp không phải bản sao lưu PT.');
      const items = obj.items.filter((x) => KINDS.includes(x?.kind) && x.data && typeof x.data === 'object' && !Array.isArray(x.data));
      if (replace) await api.deleteAll();
      let list = items;
      if (!replace) list = items.filter((x) => x.kind !== 'settings' || !db._settingsId);
      else { const s = items.filter((x) => x.kind === 'settings'); list = [...items.filter((x) => x.kind !== 'settings'), ...s.slice(-1)]; }
      await api.bulkInsert(list.map((x) => ({ kind: x.kind, data: x.data, ...(x.created_at ? { created_at: x.created_at } : {}) })));
      await store.load();
      return list.length;
    },
  };
  return store;
}
