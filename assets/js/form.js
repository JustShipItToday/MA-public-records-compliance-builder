/* Tiny schema-driven form engine shared by the Complaint Builder and the SPR Appeal Builder.
   Field types: text, email, tel, date, number, textarea, select, checks, radio, check (single), repeat, note.
   Every field may carry `help` (shown behind a "?" button), `req`, `full`, `show(state, item)`, `other` (adds an "Other" text box). */
window.PRForm = (function () {
  'use strict';
  const { esc, $$, initHelp } = window.PR;

  function getPath(obj, path) { return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj); }
  function setPath(obj, path, v) { const ks = path.split('.'); let o = obj; ks.slice(0, -1).forEach((k, i) => { if (o[k] == null) o[k] = /^\d+$/.test(ks[i + 1]) ? [] : {}; o = o[k]; }); o[ks[ks.length - 1]] = v; }

  function create(opts) {
    const { root, schema, storageKey, onChange } = opts;
    let state = Object.assign({}, opts.defaults || {}, window.PR.store.get(storageKey, {}));
    const showFns = {}; let showSeq = 0;

    function labelHTML(f, forId) {
      const req = f.req ? ' <span class="req" aria-hidden="true">*</span>' : '';
      const opt = f.optional ? ' <span class="opt">(optional)</span>' : '';
      return `<label for="${forId}"${f.help ? ` data-help="${esc(f.help)}"` : ''}>${esc(f.label)}${req}${opt}</label>`;
    }
    function showAttr(f, item) {
      if (!f.show) return '';
      const id = 's' + (++showSeq); showFns[id] = { fn: f.show, item }; return ` data-show="${id}"`;
    }
    function opts2(options) { return options.map(o => Array.isArray(o) ? { v: o[0], label: o[1] } : (typeof o === 'string' ? { v: o, label: o } : o)); }

    function fieldHTML(f, prefix, item) {
      const key = prefix + f.id; const domId = 'f_' + key.replace(/\./g, '_');
      const val = getPath(state, key);
      const cls = 'field' + (f.full || ['textarea', 'checks', 'radio', 'repeat', 'note', 'check'].includes(f.type) ? ' full' : '');
      const sa = showAttr(f, item);
      switch (f.type) {
        case 'note':
          return `<div class="field full"${sa}><div class="${f.tone || 'info'}">${f.html}</div></div>`;
        case 'textarea':
          return `<div class="${cls}"${sa}>${labelHTML(f, domId)}<textarea id="${domId}" data-key="${key}" class="${f.tall ? 'tall' : ''}"${f.req ? ' aria-required="true"' : ''}>${esc(val || '')}</textarea>${f.sub ? `<small class="opt">${f.sub}</small>` : ''}</div>`;
        case 'select': {
          const o = opts2(f.options);
          const otherVal = getPath(state, key + 'Other') || '';
          return `<div class="${cls}"${sa}>${labelHTML(f, domId)}<select id="${domId}" data-key="${key}">${f.blank === false ? '' : '<option value="">Choose…</option>'}${o.map(x => `<option value="${esc(x.v)}"${val === x.v ? ' selected' : ''}>${esc(x.label)}</option>`).join('')}${f.other ? `<option value="other"${val === 'other' ? ' selected' : ''}>Other (type it in)</option>` : ''}</select>${f.other ? `<input type="text" class="other-input${val === 'other' ? '' : ' hidden'}" data-key="${key}Other" aria-label="${esc(f.label)}: other" value="${esc(otherVal)}">` : ''}</div>`;
        }
        case 'checks': case 'radio': {
          const o = opts2(f.options); const multi = f.type === 'checks';
          const arr = multi ? (Array.isArray(val) ? val : []) : val;
          const inner = o.map((x, i) => {
            const cid = domId + '_' + i; const checked = multi ? arr.includes(x.v) : arr === x.v;
            return `<label class="check" for="${cid}"><input type="${multi ? 'checkbox' : 'radio'}" id="${cid}" name="${domId}" data-key="${key}" data-multi="${multi ? 1 : 0}" value="${esc(x.v)}"${checked ? ' checked' : ''}><span><b class="check-label"${x.help ? ` data-help="${esc(x.help)}"` : ''}>${esc(x.label)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</span></label>`;
          }).join('');
          const otherVal = getPath(state, key + 'Other') || '';
          const otherOn = f.other && (multi ? arr.includes('other') : arr === 'other');
          return `<div class="${cls}"${sa}><div class="lbl"${f.help ? ` data-help="${esc(f.help)}"` : ''}>${esc(f.label)}${f.req ? ' <span class="req">*</span>' : ''}</div><div class="checks${f.one ? ' one' : ''}" role="group" aria-label="${esc(f.label)}">${inner}</div>${f.other ? `<input type="text" class="other-input${otherOn ? '' : ' hidden'}" data-key="${key}Other" aria-label="${esc(f.label)}: describe other" value="${esc(otherVal)}">` : ''}</div>`;
        }
        case 'check':
          return `<div class="${cls}"${sa}><label class="check" for="${domId}"><input type="checkbox" id="${domId}" data-key="${key}" data-bool="1"${val ? ' checked' : ''}><span><b class="check-label"${f.help ? ` data-help="${esc(f.help)}"` : ''}>${esc(f.label)}</b>${f.sub ? `<small>${esc(f.sub)}</small>` : ''}</span></label></div>`;
        case 'repeat': {
          const items = Array.isArray(val) && val.length ? val : (f.min ? Array.from({ length: f.min }, () => ({})) : []);
          if (!Array.isArray(val) || !val.length) setPath(state, key, items);
          const body = items.map((it, i) => `<div class="repeat-item"><h4>${esc(f.itemLabel)} ${i + 1}</h4>${items.length > (f.min || 0) ? `<button type="button" class="btn small danger rm" data-rm="${key}" data-idx="${i}">Remove</button>` : ''}<div class="grid">${f.fields.map(sf => fieldHTML(sf, key + '.' + i + '.', it)).join('')}</div></div>`).join('');
          return `<div class="field full"${sa}><div class="lbl"${f.help ? ` data-help="${esc(f.help)}"` : ''}>${esc(f.label)}</div>${body}<button type="button" class="btn small" data-add="${key}">＋ Add ${esc(f.itemLabel.toLowerCase())}</button></div>`;
        }
        default:
          return `<div class="${cls}"${sa}>${labelHTML(f, domId)}<input type="${f.type || 'text'}" id="${domId}" data-key="${key}" value="${esc(val == null ? '' : val)}"${f.min != null ? ` min="${f.min}"` : ''}${f.step ? ` step="${f.step}"` : ''}${f.req ? ' aria-required="true"' : ''}${f.autocomplete ? ` autocomplete="${f.autocomplete}"` : ''}>${f.sub ? `<small class="opt">${f.sub}</small>` : ''}</div>`;
      }
    }

    function render() {
      for (const k in showFns) delete showFns[k];
      root.innerHTML = schema.map(sec => `<section class="card" id="${sec.id}"${sec.show ? showAttr(sec) : ''}><h2><span class="stepno">${esc(sec.no || '')}</span>${esc(sec.title)}</h2>${sec.hint ? `<p class="hint">${sec.hint}</p>` : ''}<div class="grid">${sec.fields.map(f => fieldHTML(f, '', null)).join('')}</div>${sec.after || ''}</section>`).join('');
      initHelp(root);
      if (opts.onRender) opts.onRender();
      refresh();
    }

    function refresh() {
      $$('[data-show]', root).forEach(el => {
        const s = showFns[el.dataset.show]; if (!s) return;
        let on = true; try { on = !!s.fn(state, s.item); } catch (e) { on = false; }
        el.classList.toggle('hidden', !on);
      });
      if (onChange) onChange(state);
    }
    function save() { window.PR.store.set(storageKey, state); }

    root.addEventListener('input', e => handle(e.target));
    root.addEventListener('change', e => handle(e.target));
    function handle(t) {
      const key = t.dataset && t.dataset.key; if (!key) return;
      if (t.type === 'checkbox' && t.dataset.multi === '1') {
        const cur = new Set(getPath(state, key) || []); t.checked ? cur.add(t.value) : cur.delete(t.value); setPath(state, key, Array.from(cur));
        const other = root.querySelector(`[data-key="${key}Other"]`); if (other && t.value === 'other') other.classList.toggle('hidden', !t.checked);
      } else if (t.type === 'checkbox') setPath(state, key, t.checked);
      else if (t.type === 'radio') { setPath(state, key, t.value); const other = root.querySelector(`[data-key="${key}Other"]`); if (other) other.classList.toggle('hidden', t.value !== 'other'); }
      else { setPath(state, key, t.value); if (t.tagName === 'SELECT') { const other = root.querySelector(`[data-key="${key}Other"]`); if (other) other.classList.toggle('hidden', t.value !== 'other'); } }
      // Repeat items are live references into state, so conditional sub-fields re-evaluate on refresh().
      save(); refresh();
    }
    root.addEventListener('click', e => {
      const add = e.target.closest('[data-add]'); const rm = e.target.closest('[data-rm]');
      if (add) { const k = add.dataset.add; const arr = getPath(state, k) || []; arr.push({}); setPath(state, k, arr); save(); render(); }
      if (rm) { const k = rm.dataset.rm; const arr = getPath(state, k) || []; arr.splice(+rm.dataset.idx, 1); setPath(state, k, arr); save(); render(); }
    });

    return {
      render, refresh, save,
      get state() { return state; },
      setState(s) { state = Object.assign({}, opts.defaults || {}, s || {}); save(); render(); },
      clear() { state = Object.assign({}, opts.defaults || {}); window.PR.store.del(storageKey); render(); }
    };
  }

  // Resolve a select value that may be "other".
  function pick(state, key, options) {
    const v = getPath(state, key); if (!v) return '';
    if (v === 'other') return getPath(state, key + 'Other') || '';
    if (options) { const o = options.find(x => (Array.isArray(x) ? x[0] : x.v) === v); if (o) return Array.isArray(o) ? o[1] : o.label; }
    return v;
  }
  return { create, getPath, setPath, pick };
})();
