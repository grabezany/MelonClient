// ==UserScript==
// @name         Melon Client
// @match        https://watermelonkatana.onrender.com/*
// @match        https://watermelonkatana2.onrender.com/*
// @run-at       document-end
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_xmlhttpRequest
// @grant        unsafeWindow
// @connect      raw.githubusercontent.com
// @noframes
// ==/UserScript==

(() => {
  if (window.top !== window.self) return;
  const W = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;

  // ---------- Version / update settings (edit these) ----------
  const VERSION = '1.1.0';
  const UPDATE_URL = 'https://raw.githubusercontent.com/grabezany/MelonClient/refs/heads/main/index.json';

  W.__melonCleanup?.();
  document.getElementById('__mini_gui')?.remove();

  // ---------- Shell ----------
  const host = document.createElement('div');
  host.id = '__mini_gui';
  host.style.cssText = 'position:fixed;top:20px;right:20px;z-index:2147483647;';
  const root = host.attachShadow({ mode: 'open' });

  root.innerHTML = `
    <style>
      * { box-sizing: border-box; font-family: system-ui, sans-serif; }
      .panel { width: 400px; background: #111; color: #eee; border-radius: 10px;
               box-shadow: 0 6px 24px rgba(0,0,0,.4); overflow: hidden; font-size: 13px; }
      .bar { display: flex; justify-content: space-between; align-items: center;
             padding: 8px 12px; background: #1b1b1b; cursor: move; user-select: none; }
      .bar span { font-weight: 600; letter-spacing: .3px; }
      .bar button { all: unset; cursor: pointer; opacity: .6; padding: 0 4px; }
      .bar button:hover { opacity: 1; }
      .tabs { display: flex; gap: 2px; padding: 6px 8px 0; background: #1b1b1b; overflow-x: auto; }
      .tabs::-webkit-scrollbar { display: none; }
      .tab { all: unset; cursor: pointer; padding: 5px 10px; font-size: 12px; opacity: .55;
             border-radius: 6px 6px 0 0; max-width: 110px; overflow: hidden;
             text-overflow: ellipsis; white-space: nowrap; flex-shrink: 0; }
      .tab:hover { opacity: .85; }
      .tab.active { opacity: 1; background: #111; }
      .body { padding: 10px; max-height: 60vh; overflow: auto; }
      .pane { display: none; flex-direction: column; gap: 8px; }
      .pane.active { display: flex; }
      .foot { padding: 6px 10px; border-top: 1px solid #1f1f1f; opacity: .6; font-size: 12px;
              word-break: break-word; }
      .collapsed .tabs, .collapsed .body, .collapsed .foot { display: none; }

      .btn { all: unset; text-align: center; padding: 7px; background: #2a2a2a;
             border-radius: 6px; cursor: pointer; }
      .btn:hover { background: #363636; }
      .btn[disabled] { opacity: .5; cursor: default; }
      .row { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
      .toggle { width: 32px; height: 18px; background: #333; border-radius: 9px;
                position: relative; cursor: pointer; transition: background .15s; flex-shrink: 0; }
      .toggle::after { content: ''; position: absolute; top: 2px; left: 2px; width: 14px;
                       height: 14px; border-radius: 50%; background: #eee; transition: left .15s; }
      .toggle.on { background: #FEB5C3; }
      .toggle.on::after { left: 16px; }
      .label { opacity: .85; }
      .status { opacity: .6; font-size: 12px; word-break: break-word; }
      .section { font-size: 10px; text-transform: uppercase; letter-spacing: 1px; opacity: .45; }

      .list { display: flex; flex-direction: column; gap: 6px; }
      .item { background: #1b1b1b; border-radius: 6px; padding: 6px 8px; }
      .head { display: flex; align-items: center; gap: 6px; }
      .name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .meta { opacity: .5; font-size: 11px; white-space: nowrap; }
      .mini { all: unset; cursor: pointer; font-size: 11px; padding: 2px 6px;
              background: #2a2a2a; border-radius: 4px; }
      .mini:hover { background: #363636; }
      .mini[disabled] { opacity: .4; cursor: default; }
      .pre { display: none; margin: 6px 0 0; font: 11px/1.4 ui-monospace, monospace;
             max-height: 140px; overflow: auto; white-space: pre-wrap; word-break: break-all; opacity: .8; }
      .pre.open { display: block; }
      .name.click { cursor: pointer; }

      .field { width: 100%; padding: 8px 9px; color: #eee; background: #202020;
               border: 1px solid #393939; border-radius: 6px; outline: none; font-size: 12px; }
      .field:focus { border-color: #4c8dff; }
      .stack { display: flex; flex-direction: column; gap: 7px; }
      .check { accent-color: #FEB5C3; }

      .kv { display: flex; flex-direction: column; gap: 6px; margin-top: 6px; }
      .kvrow { display: flex; align-items: flex-start; gap: 8px; }
      .kvkey { width: 36%; flex-shrink: 0; font-size: 12px; opacity: .7; padding-top: 7px;
               overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .kvval { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
      .kvval .field { padding: 5px 7px; cursor: copy; }
      .kvval textarea.field { resize: vertical; min-height: 54px; font-family: ui-monospace, monospace; }
      .kvval .toggle { margin-top: 5px; pointer-events: none; }
      .kvnest { margin: 0; padding-left: 8px; border-left: 1px solid #2a2a2a; }
      .kvnest .kvkey { width: 30%; }
      .swatch { display: flex; align-items: center; gap: 6px; }
      .swatch i { width: 18px; height: 18px; border-radius: 4px; border: 1px solid #444; flex-shrink: 0; }
      .kvlink { color: #8ab4ff; font-size: 12px; word-break: break-all; padding-top: 7px; }
      .kvnull { opacity: .4; font-size: 12px; padding-top: 7px; }

      .profile { display: flex; align-items: center; gap: 9px; padding: 7px 9px;
                 background: #1b1b1b; border-radius: 8px; }
      .avatar { width: 34px; height: 34px; border-radius: 50%; object-fit: cover; background: #39465c;
                display: grid; place-items: center; font-size: 14px; font-weight: 700; flex-shrink: 0; }
      .pinfo { min-width: 0; flex: 1; }
      .pname { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .psub { font-size: 11px; opacity: .55; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .pbio { font-size: 11px; opacity: .75; margin-top: 2px; display: -webkit-box;
              -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
              overflow-wrap: anywhere; }

      .dot { width: 8px; height: 8px; border-radius: 50%; background: #666; flex-shrink: 0; }
      .dot.up { background: #00e676; }
      .dot.down { background: #ff6b6b; }
      .dot.wait { animation: pulse 1s ease-in-out infinite; }
      @keyframes pulse { 50% { opacity: .3; } }

      .updbox { padding: 8px 10px; border-radius: 8px; background: #1b1b1b; display: flex;
                flex-direction: column; gap: 6px; }
      .updbox.new { background: #FEB5C3; color: #111; }
      .updbox.new .btn { background: #111; color: #eee; }
      .updbox .big { font-weight: 600; }
      .updbox .sub { font-size: 12px; opacity: .75; }
      .cl { display: flex; flex-direction: column; gap: 8px; }
      .cl .entry { background: #1b1b1b; border-radius: 6px; padding: 7px 9px; }
      .cl .entry.fresh { border-left: 3px solid #FEB5C3; }
      .cl .ver { display: flex; justify-content: space-between; align-items: center; gap: 8px;
                 font-weight: 600; margin-bottom: 4px; }
      .cl .ver small { font-weight: 400; opacity: .5; font-size: 11px; }
      .cl .tag { font-size: 10px; padding: 1px 5px; border-radius: 4px; background: #FEB5C3;
                 color: #111; margin-left: 6px; font-weight: 600; }
      .cl .chg { font-size: 12px; opacity: .85; padding-left: 12px; position: relative;
                 margin-top: 2px; overflow-wrap: anywhere; }
      .cl .chg::before { content: '•'; position: absolute; left: 2px; opacity: .6; }
    </style>
    <div class="panel">
      <div class="bar"><span>Melon Client v${VERSION}</span>
        <div><button id="min">–</button><button id="close">✕</button></div>
      </div>
      <div class="tabs"></div>
      <div class="body"></div>
      <div class="foot">Ready</div>
    </div>`;

  const panel = root.querySelector('.panel');
  const body = root.querySelector('.body');
  const tabsEl = root.querySelector('.tabs');
  const foot = root.querySelector('.foot');
  const bar = root.querySelector('.bar');
  const say = t => (foot.textContent = t);

  // ---------- Settings storage (synced across both domains when GM is available) ----------
  const hasGM = typeof GM_getValue === 'function' && typeof GM_setValue === 'function';
  const SYNCED = new Set(['melon-pos', 'melon-collapsed', 'melon-tab', 'melon-autoload',
    'melon-ping', 'melon-updatecheck', 'cursor-scheme', 'user-preview']);
  const rawGet = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const rawSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const LS = {
    get(k, d = null) {
      if (hasGM && SYNCED.has(k)) {
        try { const v = GM_getValue(k); if (v !== undefined) return v; } catch {}
      }
      return rawGet(k) ?? d;
    },
    set(k, v) {
      if (hasGM && SYNCED.has(k)) { try { GM_setValue(k, v); } catch {} }
      rawSet(k, v);
    },
  };
  if (hasGM) {
    for (const k of SYNCED) {
      try {
        const shared = GM_getValue(k), local = rawGet(k);
        if (shared !== undefined) { if (local !== shared) rawSet(k, shared); }
        else if (local !== null) GM_setValue(k, local);
      } catch {}
    }
  }

  // Saved logins live ONLY in userscript storage (not readable by the site's own scripts).
  // Without Tampermonkey/GM they fall back to localStorage, which page scripts can read.
  const accStore = {
    read() {
      try {
        const raw = hasGM ? GM_getValue('melon-accounts') : rawGet('melon-accounts');
        return raw ? JSON.parse(raw) : {};
      } catch { return {}; }
    },
    write(obj) {
      const s = JSON.stringify(obj);
      if (hasGM) { try { GM_setValue('melon-accounts', s); return; } catch {} }
      rawSet('melon-accounts', s);
    },
  };

  // ---------- Panel behaviour ----------
  try {
    const pos = JSON.parse(LS.get('melon-pos'));
    if (pos) {
      host.style.left = Math.min(Math.max(0, parseFloat(pos.left) || 0), innerWidth - 60) + 'px';
      host.style.top = Math.min(Math.max(0, parseFloat(pos.top) || 0), innerHeight - 40) + 'px';
      host.style.right = 'auto';
    }
  } catch {}
  if (LS.get('melon-collapsed') === '1') panel.classList.add('collapsed');

  let closed = false;
  root.getElementById('min').onclick = () => {
    panel.classList.toggle('collapsed');
    LS.set('melon-collapsed', panel.classList.contains('collapsed') ? '1' : '0');
  };

  let drag = null;
  bar.addEventListener('mousedown', e => {
    if (e.target.tagName === 'BUTTON') return;
    const r = host.getBoundingClientRect();
    drag = { x: e.clientX - r.left, y: e.clientY - r.top };
  });
  const onMove = e => {
    if (!drag) return;
    host.style.left = e.clientX - drag.x + 'px';
    host.style.top = e.clientY - drag.y + 'px';
    host.style.right = 'auto';
  };
  const onUp = () => {
    if (drag) LS.set('melon-pos', JSON.stringify({ left: host.style.left, top: host.style.top }));
    drag = null;
  };
  addEventListener('mousemove', onMove);
  addEventListener('mouseup', onUp);

  const observer = new MutationObserver(() => {
    if (!closed && !host.isConnected && document.body) document.body.append(host);
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  const cleanup = () => {
    closed = true;
    observer.disconnect();
    removeEventListener('mousemove', onMove);
    removeEventListener('mouseup', onUp);
    host.remove();
  };
  W.__melonCleanup = cleanup;
  root.getElementById('close').onclick = cleanup;

  // ---------- GUI API ----------
  const makeApi = container => ({
    button(label, fn) {
      const b = document.createElement('button');
      b.className = 'btn'; b.textContent = label; b.onclick = fn;
      container.append(b); return b;
    },
    toggle(label, fn, state = false) {
      const row = document.createElement('div'); row.className = 'row';
      row.innerHTML = `<span class="label">${label}</span><div class="toggle"></div>`;
      const t = row.querySelector('.toggle');
      t.classList.toggle('on', state);
      t.onclick = () => { state = !state; t.classList.toggle('on', state); fn(state); };
      container.append(row); return row;
    },
    label(text) {
      const l = document.createElement('div'); l.className = 'label'; l.textContent = text;
      container.append(l); return l;
    },
    status(text = '') {
      const s = document.createElement('div'); s.className = 'status'; s.textContent = text;
      container.append(s); return s;
    },
    section(text) {
      const s = document.createElement('div'); s.className = 'section'; s.textContent = text;
      container.append(s); return s;
    },
  });

  // ---------- Tabs ----------
  const tabs = {};
  let activeTab = null;

  function selectTab(name) {
    if (!tabs[name]) return;
    activeTab = name;
    for (const [n, t] of Object.entries(tabs)) {
      t.btn.classList.toggle('active', n === name);
      t.pane.classList.toggle('active', n === name);
    }
    LS.set('melon-tab', name);
  }

  function addTab(name) {
    if (tabs[name]) return tabs[name].api;
    const btn = document.createElement('button');
    btn.className = 'tab'; btn.textContent = name; btn.onclick = () => selectTab(name);
    const pane = document.createElement('div');
    pane.className = 'pane';
    tabsEl.append(btn); body.append(pane);
    const api = makeApi(pane);
    api.pane = pane; api.btn = btn;
    tabs[name] = { btn, pane, api };
    if (!activeTab) selectTab(name);
    return api;
  }

  const main = addTab('Servers');
  const account = addTab('Account');
  const data = addTab('Data');
  const updates = addTab('Updates');
  const settings = addTab('Settings');
  const c = addTab('Console');
  const gui = Object.assign({ tab: addTab, select: selectTab, tabs, say }, main);

  // ---------- Console ----------
  const originalConsole = {};

  const consoleOutput = document.createElement('div');
  consoleOutput.className = 'stack';

  const consoleInput = document.createElement('textarea');
  consoleInput.className = 'field';
  consoleInput.placeholder = 'Enter JavaScript... (Shift+Enter for new line)';
  consoleInput.rows = 4;
  consoleInput.style.resize = 'vertical';

  const consoleControls = document.createElement('div');
  consoleControls.style.cssText = 'display:flex;gap:6px;';

  const runConsole = document.createElement('button');
  runConsole.className = 'btn';
  runConsole.textContent = 'Run';

  const clearConsole = document.createElement('button');
  clearConsole.className = 'btn';
  clearConsole.textContent = 'Clear';

  consoleControls.append(runConsole, clearConsole);

  c.pane.append(
    consoleOutput,
    consoleInput,
    consoleControls
  );

  function addConsoleMessage(type, args) {
    const entry = document.createElement('div');
    entry.className = 'item';

    const heading = document.createElement('div');
    heading.className = 'section';
    heading.textContent = type;

    const content = document.createElement('pre');
    content.style.cssText =
      'white-space:pre-wrap;word-break:break-word;margin:5px 0 0;font:11px monospace;';

    content.textContent = args.map(arg => {
      if (typeof arg === 'string') return arg;

      try {
        return JSON.stringify(arg, null, 2) ?? String(arg);
      } catch {
        return String(arg);
      }
    }).join(' ');

    entry.append(heading, content);
    consoleOutput.append(entry);
    consoleOutput.scrollTop = consoleOutput.scrollHeight;
  }

  for (const type of ['log', 'info', 'warn', 'error', 'debug']) {
    originalConsole[type] = console[type].bind(console);

    console[type] = (...args) => {
      originalConsole[type](...args);
      addConsoleMessage(type, args);
    };
  }

  runConsole.onclick = () => {
    const code = consoleInput.value.trim();
    if (!code) return;

    addConsoleMessage('INPUT', [code]);

    try {
      const result = W.eval(code);
      if (result !== undefined) {
        addConsoleMessage('OUTPUT', [result]);
      }
    } catch (error) {
      addConsoleMessage('ERROR', [error.stack || error.message]);
    }
    consoleInput.value = '';
  };

  consoleInput.addEventListener('keydown', e => {
    if (e.isComposing) return;

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      runConsole.click();
    }
  });

  clearConsole.onclick = () => {
    consoleOutput.textContent = '';
  };

  // ---------- Helpers ----------
  function updateColorScheme(pref) {
    pref = pref || LS.get('color-scheme');
    LS.set('color-scheme', pref);
    for (const sheet of document.styleSheets) {
      let rules;
      try { rules = sheet.cssRules; } catch { continue; }
      for (const rule of rules) {
        if (!rule.media || !rule.media.mediaText.includes('prefers-color-scheme')) continue;
        if (pref === 'light') {
          rule.media.appendMedium('(prefers-color-scheme: light)');
          rule.media.appendMedium('(prefers-color-scheme: dark)');
          if (rule.media.mediaText.includes('original')) rule.media.deleteMedium('original-prefers-color-scheme');
        } else if (pref === 'dark') {
          rule.media.appendMedium('original-prefers-color-scheme');
          if (rule.media.mediaText.includes('light')) rule.media.deleteMedium('(prefers-color-scheme: light)');
          if (rule.media.mediaText.includes('dark')) rule.media.deleteMedium('(prefers-color-scheme: dark)');
        }
      }
    }
  }

  function updateCursorScheme(pref) {
    LS.set('cursor-scheme', pref);
    document.head.querySelector('#cursorPref')?.remove();
    if (pref === 'none') {
      const s = document.createElement('style');
      s.id = 'cursorPref';
      s.textContent = ':root {--cursor: default; --cursor-pointer: pointer;}';
      document.head.appendChild(s);
    }
  }

  function relativeDate(time) {
    time = Number(time) || 0;
    if (time === 0) return 'never';
    const s = (Date.now() - time) / 1000;
    const units = [['year', 365.25 * 86400], ['month', 30.4375 * 86400], ['week', 604800],
                   ['day', 86400], ['hour', 3600], ['minute', 60], ['second', 1]];
    for (const [name, secs] of units) {
      const n = Math.floor(s / secs);
      if (n >= 1) return `${n} ${name}${n === 1 ? '' : 's'} ago`;
    }
    return '0 seconds ago';
  }

  const copy = async text => {
    try { await navigator.clipboard.writeText(text); return true; }
    catch { console.log(text); return false; }
  };

  async function readJson(response) {
    const raw = await response.text();
    let value;
    try { value = raw ? JSON.parse(raw) : {}; }
    catch { throw new Error(raw || `Request failed (${response.status})`); }
    if (!response.ok || value?.error) {
      throw new Error(value?.error || value?.message || `Request failed (${response.status})`);
    }
    return value;
  }
  const getJson = url => fetch(url, { cache: 'no-store', credentials: 'same-origin' }).then(readJson);

  // ---------- Update checker ----------
  const isNewer = (a, b) => {
    const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
    for (let i = 0; i < Math.max(x.length, y.length); i++) {
      const p = x[i] || 0, q = y[i] || 0;
      if (p !== q) return p > q;
    }
    return false;
  };

  const fetchText = url => new Promise((resolve, reject) => {
    const u = url + (url.includes('?') ? '&' : '?') + 't=' + Date.now();
    if (typeof GM_xmlhttpRequest === 'function') {
      GM_xmlhttpRequest({
        method: 'GET', url: u, timeout: 15000,
        onload: r => (r.status >= 200 && r.status < 300)
          ? resolve(r.responseText) : reject(new Error('HTTP ' + r.status)),
        onerror: () => reject(new Error('network error')),
        ontimeout: () => reject(new Error('timed out')),
      });
    } else {
      fetch(u, { cache: 'no-store' })
        .then(r => r.ok ? r.text() : Promise.reject(new Error('HTTP ' + r.status)))
        .then(resolve, reject);
    }
  });

  // Accepts several changelog shapes from index.json:
  //   "changelog": [ { "version": "1.1.0", "date": "2026-12-04", "changes": ["a", "b"] }, ... ]
  //   "changelog": [ "plain line", ... ]
  //   "changelog": { "1.1.0": ["a", "b"], "1.0.0": "first release" }
  //   "changelog": "single string"
  function normalizeChangelog(info) {
    const raw = info?.changelog;
    if (!raw) return [];
    const toList = v => Array.isArray(v) ? v.map(String) : v == null ? [] : [String(v)];
    if (typeof raw === 'string') return [{ version: info.version, changes: [raw] }];
    if (Array.isArray(raw)) {
      return raw.map(e => (e && typeof e === 'object')
        ? { version: e.version, date: e.date, changes: toList(e.changes ?? e.notes ?? e.items) }
        : { changes: [String(e)] });
    }
    if (typeof raw === 'object') {
      return Object.entries(raw).map(([version, v]) => (v && typeof v === 'object' && !Array.isArray(v))
        ? { version, date: v.date, changes: toList(v.changes ?? v.notes ?? v.items) }
        : { version, changes: toList(v) });
    }
    return [];
  }

  // Updates tab UI
  const updStatus = updates.status(`Current version: v${VERSION}`);
  const updBtn = updates.button('Check for Updates', () => checkUpdate(true));
  const updBox = document.createElement('div');
  const updLog = document.createElement('div');
  updLog.className = 'cl';
  updates.pane.append(updBox, updLog);

  function renderUpdates(info) {
    const newer = isNewer(info.version, VERSION);
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    updStatus.textContent = `Current: v${VERSION} · Latest: v${info.version} · checked ${time}`;

    updBox.textContent = '';
    updBox.className = 'updbox' + (newer ? ' new' : '');
    const big = document.createElement('div'); big.className = 'big';
    big.textContent = newer ? `Update available: v${info.version}` : `You're up to date (v${VERSION})`;
    updBox.append(big);
    if (newer && info.notes) {
      const sub = document.createElement('div'); sub.className = 'sub'; sub.textContent = info.notes;
      updBox.append(sub);
    }
    if (newer && info.url) {
      const get = document.createElement('button'); get.className = 'btn'; get.textContent = 'Get update';
      get.onclick = () => window.open(info.url, '_blank', 'noopener');
      updBox.append(get);
    }

    updLog.textContent = '';
    const entries = normalizeChangelog(info);
    if (!entries.length) return;
    const head = document.createElement('div'); head.className = 'section'; head.textContent = 'Changelog';
    updLog.append(head);
    for (const e of entries) {
      const fresh = e.version && isNewer(e.version, VERSION);
      const box = document.createElement('div'); box.className = 'entry' + (fresh ? ' fresh' : '');
      if (e.version || e.date) {
        const v = document.createElement('div'); v.className = 'ver';
        const left = document.createElement('span');
        left.textContent = e.version ? `v${e.version}` : '';
        if (fresh) { const t = document.createElement('span'); t.className = 'tag'; t.textContent = 'NEW'; left.append(t); }
        const right = document.createElement('small'); right.textContent = e.date || '';
        v.append(left, right); box.append(v);
      }
      for (const line of e.changes) {
        const d = document.createElement('div'); d.className = 'chg'; d.textContent = line;
        box.append(d);
      }
      updLog.append(box);
    }
  }

  function showUpdateBanner(info) {
    root.querySelector('.update')?.remove();
    const b = document.createElement('div');
    b.className = 'update';
    b.style.cssText = 'display:flex;align-items:center;gap:8px;padding:6px 10px;background:#FEB5C3;color:#111;font-size:12px;';
    const text = document.createElement('span');
    text.style.cssText = 'flex:1;min-width:0;cursor:pointer;';
    text.textContent = `Update v${info.version} available${info.notes ? ' – ' + info.notes : ''} (click for details)`;
    text.onclick = () => { panel.classList.remove('collapsed'); selectTab('Updates'); };
    const x = document.createElement('span');
    x.textContent = '✕'; x.style.cssText = 'cursor:pointer;opacity:.6;';
    x.onclick = () => b.remove();
    b.append(text, x);
    panel.insertBefore(b, tabsEl);
  }

  async function checkUpdate(manual = false) {
    if (manual) {
      say('Checking for updates…');
      updStatus.textContent = 'Checking…';
      updBtn.disabled = true;
    }
    try {
      const info = JSON.parse(await fetchText(UPDATE_URL));
      if (!info || !info.version) throw new Error('bad version file');
      renderUpdates(info);
      if (isNewer(info.version, VERSION)) {
        say(`Update available: v${info.version}`);
        showUpdateBanner(info);
      } else {
        root.querySelector('.update')?.remove();
        if (manual) say(`You're up to date (v${VERSION})`);
      }
    } catch (e) {
      if (manual) {
        say('Update check failed: ' + (e?.message || e));
        updStatus.textContent = 'Update check failed: ' + (e?.message || e);
      }
    } finally {
      updBtn.disabled = false;
    }
  }

  // ---------- Servers: instance status ----------
  const DOMAINS = ['watermelonkatana', 'watermelonkatana2'];
  const PROXY = 'https://rippler.onrender.com/request?data=';
  const hostOf = d => `${d}.onrender.com`;
  const urlOf = d => `https://${hostOf(d)}`;

  async function pingDomain(d) {
    const t = performance.now();
    const signal = AbortSignal.timeout(30000);
    if (location.hostname === hostOf(d)) {
      const r = await fetch('/api/auth/check', { cache: 'no-store', signal });
      if (!r.ok) throw new Error('bad status');
    } else {
      const req = PROXY + encodeURI(JSON.stringify({
        Method: 'GET', Url: `${urlOf(d)}/api/auth/check`, responseType: 'application/json',
      }));
      const r = await fetch(req, { signal });
      if (!(r.status > 199 && r.status < 300)) throw new Error('bad status');
      const j = await r.json();
      if (j === null || j.data === null) throw new Error('no data');
    }
    return Math.round(performance.now() - t);
  }

  const serverRows = {};
  const serverList = document.createElement('div');
  serverList.className = 'list';
  for (const d of DOMAINS) {
    const here = location.hostname === hostOf(d);
    const item = document.createElement('div'); item.className = 'item';
    const head = document.createElement('div'); head.className = 'head';
    const dot = document.createElement('span'); dot.className = 'dot';
    const name = document.createElement('span'); name.className = 'name';
    name.textContent = here ? `${d} (here)` : d;
    const meta = document.createElement('span'); meta.className = 'meta';
    meta.textContent = 'not checked';
    head.append(dot, name, meta);
    if (!here) {
      const go = document.createElement('button'); go.className = 'mini'; go.textContent = 'Go';
      go.onclick = () => { location.href = urlOf(d); };
      head.append(go);
    }
    item.append(head);
    serverList.append(item);
    serverRows[d] = { dot, meta };
  }
  main.pane.append(serverList);

  async function checkServers() {
    say('Checking instances…');
    let up = 0;
    await Promise.all(DOMAINS.map(async d => {
      const row = serverRows[d];
      row.dot.className = 'dot wait';
      row.meta.textContent = 'pinging…';
      try {
        const ms = await pingDomain(d);
        row.dot.className = 'dot up';
        row.meta.textContent = `${ms} ms`;
        up++;
      } catch {
        row.dot.className = 'dot down';
        row.meta.textContent = 'offline';
      }
    }));
    say(`${up}/${DOMAINS.length} instances online`);
  }
  main.button('Check Instances', checkServers);

  // ---------- Account: login detection, switcher, compact profile ----------
  let currentUser = null;
  let adding = false;

  const accountStatus = account.status('Checking login status…');

  // Saved accounts
  const accBox = document.createElement('div');
  accBox.className = 'stack';
  accBox.innerHTML = `<div class="section">Accounts</div><div class="list"></div>`;
  const accList = accBox.querySelector('.list');
  const addBtn = document.createElement('button');
  addBtn.className = 'btn'; addBtn.textContent = 'Add account';
  accBox.append(addBtn);

  // Own profile
  const myProfile = document.createElement('div');

  // Login form
  const loginForm = document.createElement('form');
  loginForm.className = 'stack';
  loginForm.innerHTML = `
    <input class="field" name="username" autocomplete="username" placeholder="Username" required>
    <input class="field" name="password" type="password" autocomplete="current-password" placeholder="Password" required>
    <label class="row"><span class="label">Remember on this device</span>
      <input class="check" type="checkbox" name="remember" checked></label>
    <button class="btn" type="submit">Log In</button>`;
  const loginButton = loginForm.querySelector('button');
  const loginUser = loginForm.querySelector('[name="username"]');
  const loginPassword = loginForm.querySelector('[name="password"]');
  const loginRemember = loginForm.querySelector('[name="remember"]');

  // User lookup
  const lookup = document.createElement('div');
  lookup.className = 'stack';
  lookup.innerHTML = `
    <div class="section" style="margin-top:6px">User lookup</div>
    <input class="field" placeholder="Username or user ID">
    <div class="status"></div>
    <div class="result"></div>`;
  const lookupInput = lookup.querySelector('input');
  const lookupStatus = lookup.querySelector('.status');
  const lookupResult = lookup.querySelector('.result');

  account.pane.append(accBox, myProfile, loginForm, lookup);

  // Compact profile card
  const count = v => Array.isArray(v) ? v.length : Number.isFinite(Number(v)) ? Number(v) : null;

  function renderProfile(user, target) {
    target.textContent = '';
    const card = document.createElement('div'); card.className = 'profile';
    const initial = (user.username || '?').slice(0, 1).toUpperCase();

    const fallback = () => { const f = document.createElement('div'); f.className = 'avatar'; f.textContent = initial; return f; };
    if (typeof user.avatar === 'string' && user.avatar.trim()) {
      const img = document.createElement('img');
      img.className = 'avatar'; img.src = user.avatar; img.alt = ''; img.referrerPolicy = 'no-referrer';
      img.onerror = () => img.replaceWith(fallback());
      card.append(img);
    } else card.append(fallback());

    const info = document.createElement('div'); info.className = 'pinfo';
    const name = document.createElement('div'); name.className = 'pname'; name.textContent = user.username || 'User';

    const bits = [];
    if (user.role) bits.push(user.role);
    for (const k of ['followers', 'following', 'projects', 'posts']) {
      const n = k in user ? count(user[k]) : null;
      if (n !== null) bits.push(`${n} ${k}`);
    }
    const joined = user.joinedAt || user.createdAt;
    if (joined && Number.isFinite(Number(joined))) bits.push(`joined ${relativeDate(joined)}`);
    const sub = document.createElement('div'); sub.className = 'psub';
    sub.textContent = bits.join(' · ');
    sub.title = bits.join(' · ');

    info.append(name, sub);
    if (user.biography) {
      const bio = document.createElement('div'); bio.className = 'pbio'; bio.textContent = user.biography;
      info.append(bio);
    }
    card.append(info);
    target.append(card);
  }

  // Layout follows login state
  function layout() {
    const loggedIn = !!currentUser;
    const saved = Object.keys(accStore.read());
    myProfile.style.display = loggedIn ? '' : 'none';
    loginForm.style.display = !loggedIn || adding ? '' : 'none';
    addBtn.style.display = loggedIn ? '' : 'none';
    addBtn.textContent = adding ? 'Cancel' : 'Add account';
    accBox.style.display = loggedIn || saved.length ? '' : 'none';
    account.btn.textContent = loggedIn ? currentUser.username || 'Account' : 'Account';
    renderAccounts();
  }

  function renderAccounts() {
    accList.textContent = '';
    const saved = accStore.read();
    for (const n of Object.keys(saved)) {
      const isCurrent = currentUser?.username === n;
      const item = document.createElement('div'); item.className = 'item';
      const head = document.createElement('div'); head.className = 'head';
      const dot = document.createElement('span'); dot.className = 'dot' + (isCurrent ? ' up' : '');
      const name = document.createElement('span'); name.className = 'name'; name.textContent = n;
      head.append(dot, name);
      if (!isCurrent) {
        const sw = document.createElement('button'); sw.className = 'mini'; sw.textContent = 'Switch';
        sw.onclick = () => switchTo(n);
        head.append(sw);
      }
      const rm = document.createElement('button'); rm.className = 'mini'; rm.textContent = '✕';
      rm.title = 'Forget this account';
      rm.onclick = () => {
        const a = accStore.read(); delete a[n]; accStore.write(a); layout();
      };
      head.append(rm);
      item.append(head);
      accList.append(item);
    }
  }

  async function loadMyProfile(user) {
    let profile = user;
    try {
      const id = user._id || user.id;
      const q = id ? 'id=' + encodeURIComponent(id) : 'username=' + encodeURIComponent(user.username);
      const res = await getJson('/api/auth/userdata?' + q);
      profile = { ...user, ...(res?.user || res?.data || res) };
    } catch {}
    renderProfile(profile, myProfile);
  }

  async function refreshAuth() {
    try {
      const d = await getJson('/api/auth/check');
      currentUser = d?.user || null;
      accountStatus.textContent = currentUser ? `Logged in as ${currentUser.username}` : 'Not logged in';
      layout();
      if (currentUser) loadMyProfile(currentUser);
      return currentUser;
    } catch (e) {
      currentUser = null;
      accountStatus.textContent = `Could not check login: ${e.message}`;
      layout();
      return null;
    }
  }

  async function doLogin(username, password) {
    await readJson(await fetch('/api/auth/login', {
      method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ username, password }),
    }));
  }

  // Reload so the page itself picks up the new session (only when a userscript will re-inject the panel)
  function afterLogin(name) {
    say(`Logged in: ${name}`);
    if (hasGM) { say(`Logged in as ${name}, reloading…`); setTimeout(() => location.reload(), 400); }
    else refreshAuth();
  }

  async function switchTo(name) {
    const password = accStore.read()[name];
    if (password == null) return;
    accountStatus.textContent = `Switching to ${name}…`;
    try {
      await doLogin(name, password);
      afterLogin(name);
    } catch (e) {
      accountStatus.textContent = `Switch failed: ${e.message}`;
    }
  }

  loginForm.addEventListener('submit', async e => {
    e.preventDefault();
    const username = loginUser.value.trim(), password = loginPassword.value;
    if (!username || !password) return;
    loginButton.disabled = true;
    loginButton.textContent = 'Logging in…';
    try {
      await doLogin(username, password);
      if (loginRemember.checked) {
        const a = accStore.read(); a[username] = password; accStore.write(a);
      }
      loginPassword.value = '';
      adding = false;
      afterLogin(username);
    } catch (err) {
      accountStatus.textContent = `Login failed: ${err.message}`;
    } finally {
      loginButton.disabled = false;
      loginButton.textContent = 'Log In';
    }
  });

  addBtn.onclick = () => { adding = !adding; layout(); if (adding) loginUser.focus(); };

  async function lookupUser() {
    const value = lookupInput.value.trim();
    if (!value) return;
    lookupStatus.textContent = 'Looking up…';
    lookupResult.textContent = '';
    try {
      const key = /^[a-f\d]{24}$/i.test(value) ? 'id' : 'username';
      const res = await getJson('/api/auth/userdata?' + key + '=' + encodeURIComponent(value));
      const profile = res?.user || res?.data || res;
      if (!profile || (!profile.username && !profile._id && !profile.id)) throw new Error('User not found');
      renderProfile(profile, lookupResult);
      lookupStatus.textContent = '';
    } catch (e) {
      lookupStatus.textContent = `Lookup failed: ${e.message}`;
    }
  }
  lookupInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); lookupUser(); }
  });

  // ---------- Data: code.org storage ----------
  const cdoPattern = /^https:\/\/studio\.code\.org\/projects\/(applab|gamelab)\/([^\/]+)/;

  async function currentProjectLink() {
    const m = location.pathname.match(/^\/project\/([^\/?#]+)/);
    if (!m) throw new Error('Open a project page first');
    const res = await fetch('/api/project/data/' + m[1]);
    if (!res.ok) throw new Error('Project lookup failed (' + res.status + ')');
    const proj = await res.json();
    if (typeof proj.link !== 'string' || !cdoPattern.test(proj.link)) {
      throw new Error('Not an App Lab / Game Lab project');
    }
    return proj.link;
  }

  async function fetchCDOStorage(url) {
    const type = typeof url === 'string' && url.match(cdoPattern);
    if (!type) throw new Error('Not a valid applab/gamelab link');
    const path = `/datablock_storage/${type[2]}/`;
    const getJSON = async p => {
      const r = await fetch(path + p);
      if (!r.ok) throw new Error(`${p.split('?')[0]} failed (${r.status})`);
      return r.json();
    };
    const out = { keys: {}, tables: {} };
    if (type[1] === 'applab') {
      for (const name of await getJSON('get_table_names')) {
        out.tables[name] = await getJSON('read_records?table_name=' + encodeURIComponent(name));
      }
    }
    out.keys = await getJSON('get_key_values');
    return out;
  }

  let storage = null;
  const dataList = document.createElement('div');
  dataList.className = 'list';

  const previewOf = v => {
    const s = JSON.stringify(Array.isArray(v) ? v.slice(0, 5) : v, null, 1) ?? '';
    return s.length > 1500 ? s.slice(0, 1500) + '\n…' : s;
  };

  // ----- Key/Value UI builder -----
  const kvCopy = async text => say((await copy(text)) ? 'Copied value' : 'Value logged to console');

  function kvField(value, { area = false, type = 'text' } = {}) {
    const f = document.createElement(area ? 'textarea' : 'input');
    f.className = 'field'; f.readOnly = true; f.value = value;
    if (!area) f.type = type;
    f.title = 'Click to copy';
    f.onclick = () => kvCopy(value);
    return f;
  }

  function kvValue(v, depth) {
    const wrap = document.createElement('div'); wrap.className = 'kvval';

    if (v === null || v === undefined) {
      const n = document.createElement('div'); n.className = 'kvnull'; n.textContent = 'null';
      wrap.append(n);
    } else if (typeof v === 'boolean') {
      const t = document.createElement('div'); t.className = 'toggle' + (v ? ' on' : '');
      wrap.append(t);
    } else if (typeof v === 'number') {
      wrap.append(kvField(String(v), { type: 'number' }));
    } else if (typeof v === 'string') {
      if (/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v)) {
        const s = document.createElement('div'); s.className = 'swatch';
        const sw = document.createElement('i'); sw.style.background = v;
        s.append(sw, kvField(v)); wrap.append(s);
      } else if (/^https?:\/\//i.test(v)) {
        const a = document.createElement('a'); a.className = 'kvlink';
        a.href = v; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = v;
        wrap.append(a);
      } else if (v.length > 60 || v.includes('\n')) {
        const f = kvField(v, { area: true }); f.rows = Math.min(6, v.split('\n').length + 1);
        wrap.append(f);
      } else wrap.append(kvField(v));
    } else {
      const isArr = Array.isArray(v);
      const entries = Object.entries(v);
      const btn = document.createElement('button'); btn.className = 'mini';
      const label = isArr ? `[ ${entries.length} items ]` : `{ ${entries.length} keys }`;
      btn.textContent = '▸ ' + label;
      const nest = kvRows(entries, depth + 1, isArr);
      nest.classList.add('kvnest'); nest.style.display = 'none';
      btn.onclick = () => {
        const open = nest.style.display === 'none';
        nest.style.display = open ? '' : 'none';
        btn.textContent = (open ? '▾ ' : '▸ ') + label;
      };
      if (!entries.length) btn.disabled = true;
      wrap.append(btn, nest);
    }
    return wrap;
  }

  function kvRows(entries, depth = 0, isArr = false) {
    const list = document.createElement('div'); list.className = 'kv';
    for (const [k, v] of entries) {
      const row = document.createElement('div'); row.className = 'kvrow';
      row.dataset.key = String(k).toLowerCase();
      const key = document.createElement('div'); key.className = 'kvkey';
      key.textContent = isArr ? `#${k}` : k; key.title = String(k);
      row.append(key, kvValue(v, depth));
      list.append(row);
    }
    return list;
  }

  function buildKeyUI(keys) {
    const box = document.createElement('div'); box.className = 'stack'; box.style.marginTop = '6px';
    const find = document.createElement('input');
    find.className = 'field'; find.placeholder = 'Filter keys…';
    const list = kvRows(Object.entries(keys));
    find.addEventListener('input', () => {
      const q = find.value.trim().toLowerCase();
      for (const row of list.children) row.style.display = !q || row.dataset.key.includes(q) ? '' : 'none';
    });
    box.append(find, list);
    return box;
  }

  function renderData(st) {
    dataList.textContent = '';
    const entries = Object.entries(st.tables || {}).map(([name, rows]) => ({
      name, unit: 'rows', value: rows,
      count: Array.isArray(rows) ? rows.length : Object.keys(rows || {}).length,
    }));
    const keyCount = Object.keys(st.keys || {}).length;
    if (keyCount) entries.push({ name: 'Key/Values', unit: 'keys', value: st.keys, count: keyCount, ui: true });

    if (!entries.length) {
      const empty = document.createElement('div');
      empty.className = 'status'; empty.textContent = 'No tables or keys found';
      dataList.append(empty);
      return;
    }
    for (const e of entries) {
      const item = document.createElement('div'); item.className = 'item';
      const head = document.createElement('div'); head.className = 'head';
      const name = document.createElement('span'); name.className = 'name click'; name.textContent = e.name;
      const meta = document.createElement('span'); meta.className = 'meta'; meta.textContent = `${e.count} ${e.unit}`;
      const cp = document.createElement('button'); cp.className = 'mini'; cp.textContent = 'Copy';
      const pre = document.createElement('pre'); pre.className = 'pre';
      let view = null;
      name.onclick = () => {
        if (e.ui) {
          if (!view) { view = buildKeyUI(e.value); view.style.display = 'none'; item.append(view); }
          view.style.display = view.style.display === 'none' ? '' : 'none';
        } else {
          if (!pre.textContent) pre.textContent = previewOf(e.value);
          pre.classList.toggle('open');
        }
      };
      cp.onclick = async () => say((await copy(JSON.stringify(e.value))) ? `Copied ${e.name}` : `${e.name} logged to console`);
      head.append(name, meta, cp);
      item.append(head);
      if (!e.ui) item.append(pre);
      dataList.append(item);
    }
  }

  async function loadData(link) {
    say('Loading data…');
    try {
      if (!link) link = await currentProjectLink();
      storage = await fetchCDOStorage(link);
      renderData(storage);
      say(`Loaded ${Object.keys(storage.tables).length} tables, ${Object.keys(storage.keys).length} keys`);
    } catch (e) {
      say('Failed: ' + (e?.message || e));
    }
  }

  data.button('Load Project Data', () => loadData());
  data.button('Copy All Data', async () => {
    if (!storage) return say('Load some data first');
    say((await copy(JSON.stringify(storage))) ? 'All data copied' : 'All data logged to console');
  });
  data.pane.append(dataList);

  // ---------- Settings ----------
  const search = document.createElement('input');
  search.className = 'field';
  search.placeholder = 'Search settings…';
  settings.pane.append(search);

  settings.section('Appearance');
  settings.toggle('Dark Mode', on => updateColorScheme(on ? 'dark' : 'light'),
    LS.get('color-scheme') === 'dark');
  settings.toggle('Default Cursor', on => updateCursorScheme(on ? 'none' : 'default'),
    LS.get('cursor-scheme') === 'none');
  settings.toggle('Profile Hover Card', on => LS.set('user-preview', on ? 'on' : 'off'),
    LS.get('user-preview') !== 'off');

  settings.section('Auto-load');
  settings.toggle('Auto-load data on project pages', on => LS.set('melon-autoload', on ? '1' : '0'),
    LS.get('melon-autoload') === '1');
  settings.toggle('Check instances on page load', on => LS.set('melon-ping', on ? '1' : '0'),
    LS.get('melon-ping') === '1');
  settings.toggle('Check for updates on page load', on => LS.set('melon-updatecheck', on ? '1' : '0'),
    LS.get('melon-updatecheck') !== '0');

  settings.section('Accounts');
  settings.button('Forget All Saved Accounts', () => {
    accStore.write({});
    layout();
    say('Saved accounts cleared');
  });

  settings.section('About');
  settings.label(`Melon Client v${VERSION}`);

  // Settings search: matches a setting's label or its section name
  const noResults = settings.status('No matching settings');
  noResults.style.display = 'none';
  const groups = [];
  let cur = null;
  for (const el of [...settings.pane.children]) {
    if (el === search || el === noResults) continue;
    if (el.classList.contains('section')) { cur = { head: el, items: [] }; groups.push(cur); }
    else cur?.items.push(el);
  }
  search.addEventListener('input', () => {
    const q = search.value.trim().toLowerCase();
    let any = false;
    for (const g of groups) {
      const headHit = g.head.textContent.toLowerCase().includes(q);
      let shown = 0;
      for (const it of g.items) {
        const hit = !q || headHit || it.textContent.toLowerCase().includes(q);
        it.style.display = hit ? '' : 'none';
        if (hit) shown++;
      }
      g.head.style.display = shown ? '' : 'none';
      if (shown) any = true;
    }
    noResults.style.display = any ? 'none' : '';
  });

  // ---------- Startup ----------
  gui.loadData = loadData;
  gui.getData = () => storage;
  gui.checkServers = checkServers;
  gui.checkUpdate = checkUpdate;

  const savedTab = LS.get('melon-tab');
  if (savedTab && tabs[savedTab]) selectTab(savedTab);

  document.body.append(host);
  W.gui = gui;

  refreshAuth();
  if (LS.get('cursor-scheme') === 'none') updateCursorScheme('none');
  if (LS.get('melon-autoload') === '1' && /^\/project\//.test(location.pathname)) loadData();
  if (LS.get('melon-ping') === '1') checkServers();
  if (LS.get('melon-updatecheck') !== '0') checkUpdate();
})();