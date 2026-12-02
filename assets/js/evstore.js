/* Exhibit file storage that survives page reloads.
   Files are kept in this browser's IndexedDB (on this device only; nothing is uploaded).
   If IndexedDB is unavailable (some private windows, some browsers opening local files), everything still works for the
   current visit, and the "Save draft file" button carries the files with it. */
window.PREvidence = (function () {
  'use strict';
  const DB = 'pr-toolkit', FILES = 'evidenceFiles', META = 'evidenceMeta';
  let dbp = null;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise((resolve, reject) => {
      try {
        if (!window.indexedDB) { reject(new Error('IndexedDB unavailable')); return; }
        const rq = indexedDB.open(DB, 1);
        rq.onupgradeneeded = () => { const db = rq.result; if (!db.objectStoreNames.contains(FILES)) db.createObjectStore(FILES); if (!db.objectStoreNames.contains(META)) db.createObjectStore(META); };
        rq.onsuccess = () => resolve(rq.result);
        rq.onerror = () => reject(rq.error || new Error('IndexedDB open failed'));
        rq.onblocked = () => reject(new Error('IndexedDB blocked'));
      } catch (e) { reject(e); }
    });
    dbp.catch(() => { /* handled by callers */ });
    return dbp;
  }
  function tx(store, mode, fn) {
    return open().then(db => new Promise((resolve, reject) => {
      const t = db.transaction(store, mode); const s = t.objectStore(store); let out;
      Promise.resolve(fn(s)).then(r => { out = r; });
      t.oncomplete = () => resolve(typeof IDBRequest !== 'undefined' && out instanceof IDBRequest ? out.result : out);
      t.onerror = () => reject(t.error); t.onabort = () => reject(t.error);
    }));
  }
  const metaOf = list => list.map(e => ({ id: e.id, name: e.file.name, type: e.file.type || '', size: e.file.size, desc: e.desc || '', category: e.category || '', date: e.date || '' }));

  async function putFile(id, file) { const buf = await file.arrayBuffer(); return tx(FILES, 'readwrite', s => s.put(buf, id)).catch(() => false); }
  function delFile(id) { return tx(FILES, 'readwrite', s => s.delete(id)).catch(() => false); }
  function saveMeta(list) { return tx(META, 'readwrite', s => s.put(metaOf(list), 'list')).catch(() => false); }
  async function clear() { try { await tx(FILES, 'readwrite', s => s.clear()); await tx(META, 'readwrite', s => s.clear()); } catch (e) { /* ignore */ } }
  async function loadMeta() { try { const v = await tx(META, "readonly", s => s.get("list")); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  /* Returns [{ id, file, desc, category, date }] in saved order. */
  async function loadAll() {
    const meta = await loadMeta(); const out = [];
    for (const m of meta) {
      try {
        const buf = await tx(FILES, 'readonly', s => s.get(m.id));
        if (buf) out.push({ id: m.id, file: new File([buf], m.name, { type: m.type }), desc: m.desc, category: m.category, date: m.date });
      } catch (e) { /* skip unreadable */ }
    }
    return out;
  }
  async function available() { try { await open(); return true; } catch (e) { return false; } }

  /* Base64 helpers for the draft file. */
  function bufToB64(buf) {
    const bytes = new Uint8Array(buf); let s = ''; const CH = 0x8000;
    for (let i = 0; i < bytes.length; i += CH) s += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
    return btoa(s);
  }
  function b64ToBuf(b64) { const s = atob(b64); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; }
  async function toDraft(list) {
    const out = [];
    for (const e of list) out.push({ name: e.file.name, type: e.file.type || '', desc: e.desc || '', category: e.category || '', date: e.date || '', data: bufToB64(await e.file.arrayBuffer()) });
    return out;
  }
  function fromDraft(arr) {
    return (Array.isArray(arr) ? arr : []).filter(x => x && x.name && typeof x.data === 'string').map(x => ({ file: new File([b64ToBuf(x.data)], x.name, { type: x.type || '' }), desc: x.desc || '', category: x.category || '', date: x.date || '' }));
  }
  return { putFile, delFile, saveMeta, clear, loadAll, loadMeta, available, toDraft, fromDraft };
})();
