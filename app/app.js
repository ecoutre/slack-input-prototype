(() => {
  const KEY = 'relay-state-v1';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function load() {
    const saved = localStorage.getItem(KEY);
    if (saved) return JSON.parse(saved);
    const now = Date.now();
    const s = structuredClone(SEED);
    const stamp = (m) => { m.t = now + m.t * 60000; };
    s.messages.forEach(stamp);
    Object.values(s.replies).forEach((rs) => rs.forEach(stamp));
    s.nextId = 1000;
    return s;
  }
  const state = load();
  const save = () => localStorage.setItem(KEY, JSON.stringify(state));
  const ui = { current: 'launch', view: 'channel', aiMode: false, thread: null, digest: null };

  const user = (id) => state.users[id];
  const channel = (id) => state.channels.find((c) => c.id === id);
  const inChannel = (id) => state.messages.filter((m) => m.ch === id);
  const unread = (id) => inChannel(id).filter((m) => m.id > (state.lastRead[id] || 0));
  const time = (t) => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const fmt = (text) => esc(text)
    .replace(/@(\w+)/g, (m, u) => state.users[u] ? `<span class="mention">@${esc(state.users[u].name)}</span>` : m)
    .replace(/\n/g, '<br>');
  const avatar = (u) => `<div class="avatar ${user(u).ai ? 'is-ai' : ''}" style="background:${user(u).color}">${user(u).ai ? '✦' : user(u).name[0]}</div>`;

  /* ---------- sidebar ---------- */
  function renderNav() {
    const item = (c) => {
      const n = unread(c.id).length;
      const icon = c.dm ? `<span class="dot" style="background:${user(c.dm).color}"></span>` : '#';
      const active = ui.view === 'channel' && ui.current === c.id;
      return `<button class="nav-item ${active ? 'active' : ''} ${n ? 'unread' : ''}" data-ch="${c.id}">
        <span class="nav-icon">${icon}</span><span class="nav-label">${esc(c.name)}</span>${n ? `<span class="badge">${n}</span>` : ''}</button>`;
    };
    $('nav').innerHTML = `
      <button class="nav-item catchup ${ui.view === 'catchup' ? 'active' : ''}" data-view="catchup">
        <span class="nav-icon">✦</span><span class="nav-label">Catch up</span></button>
      <div class="nav-section">Channels</div>${state.channels.filter((c) => !c.dm).map(item).join('')}
      <div class="nav-section">Direct messages</div>${state.channels.filter((c) => c.dm).map(item).join('')}`;
  }

  /* ---------- feed ---------- */
  function messageHTML(m, opts = {}) {
    const replies = state.replies[m.id] || [];
    return `<div class="msg ${opts.highlight ? 'highlight' : ''}" data-id="${m.id}">
      ${avatar(m.user)}
      <div class="msg-body">
        <div class="msg-meta"><span class="msg-name">${esc(user(m.user).name)}</span>${user(m.user).ai ? '<span class="ai-tag">AI</span>' : ''}<span class="msg-time">${time(m.t)}</span></div>
        <div class="msg-text">${fmt(m.text)}</div>
        ${!opts.inThread && replies.length ? `<button class="reply-link" data-thread="${m.id}">${replies.length} ${replies.length > 1 ? 'replies' : 'reply'} · ✦ summarize</button>` : ''}
      </div>
      ${opts.inThread ? '' : `<div class="msg-actions">
        <button data-act="draft" title="Draft a reply with AI">✦ Draft reply</button>
        <button data-act="thread" title="Reply in thread">💬</button>
      </div>`}
    </div>`;
  }

  function digestHTML(d, scope) {
    if (!d) return `<div class="digest loading"><div class="shimmer"></div><div class="shimmer short"></div></div>`;
    const group = (label, cls, items) => items.length ? `<div class="dg-group ${cls}"><div class="dg-label">${label}</div>
      ${items.map((i) => `<button class="dg-item" data-jump="${i.id}"><b>${esc(i.who)}</b> ${esc(i.text)}</button>`).join('')}</div>` : '';
    return `<div class="digest">
      <div class="dg-head"><span class="spark">✦</span> ${esc(scope)} <span class="dg-sub">${esc(d.headline)}</span>
        <button class="icon-x" data-dismiss-digest>×</button></div>
      ${group('Needs you', 'mentions', d.mentions)}${group('Risks', 'risks', d.risks)}
      ${group('Decisions', 'decisions', d.decisions)}${group('Action items', 'actions', d.actions)}
    </div>`;
  }

  function renderFeed() {
    const feed = $('feed');
    if (ui.view === 'catchup') {
      $('title').textContent = '✦ Catch up';
      $('subtitle').textContent = 'Everything you missed, across every channel';
      $('catchUpBtn').hidden = true;
      feed.innerHTML = `<div class="catchup-list">${state.channels.map((c) => {
        const msgs = unread(c.id);
        if (!msgs.length) return '';
        return `<div class="catchup-ch" data-ch-digest="${c.id}">
          <button class="catchup-title" data-ch="${c.id}">${c.dm ? '' : '#'}${esc(c.name)} <span class="badge">${msgs.length}</span></button>
          ${digestHTML(ui.channelDigests?.[c.id], c.dm ? c.name : '#' + c.name)}</div>`;
      }).join('') || '<div class="empty">✦ You are all caught up. Nice.</div>'}</div>`;
      return;
    }
    const c = channel(ui.current);
    $('title').textContent = (c.dm ? '' : '# ') + c.name;
    $('subtitle').textContent = c.topic || (user(c.dm).ai ? 'Your AI teammate — ask it anything' : 'Direct message');
    $('catchUpBtn').hidden = false;
    const msgs = inChannel(c.id);
    const lastRead = ui.readMarker ?? state.lastRead[c.id] ?? 0;
    let html = '', markerShown = false;
    for (const m of msgs) {
      if (!markerShown && m.id > lastRead && msgs[0].id <= lastRead) {
        html += `<div class="new-marker"><span>New</span></div>`;
        markerShown = true;
      }
      html += messageHTML(m);
    }
    if (ui.digest !== undefined && ui.digest !== false) html = digestHTML(ui.digest, 'Since you were last here') + html;
    for (const e of ui.ephemeral || []) if (e.ch === c.id) html += ephemeralHTML(e);
    feed.innerHTML = html;
    feed.scrollTop = feed.scrollHeight;
  }

  function ephemeralHTML(e) {
    return `<div class="ephemeral"><div class="eph-head">${avatar('relay')}<b>Relay AI</b><span class="eph-note">Only visible to you</span></div>
      <div class="eph-q">“${esc(e.q)}”</div>
      <div class="eph-a">${e.a ? fmt(e.a.text) : '<div class="shimmer"></div><div class="shimmer short"></div>'}</div>
      ${e.a?.sources.length ? `<div class="eph-sources">${e.a.sources.map((id) => `<button data-jump="${id}">Source ↗</button>`).join('')}</div>` : ''}</div>`;
  }

  function markRead(id) {
    const msgs = inChannel(id);
    if (msgs.length) state.lastRead[id] = msgs[msgs.length - 1].id;
    save();
  }

  function openChannel(id) {
    ui.view = 'channel';
    ui.current = id;
    ui.readMarker = state.lastRead[id] ?? 0;
    ui.digest = unread(id).length >= 3 ? null : false;
    markRead(id);
    renderAll();
    if (ui.digest === null) runChannelDigest(id);
  }

  async function runChannelDigest(id) {
    const msgs = inChannel(id).filter((m) => m.id > ui.readMarker);
    ui.digest = null; renderFeed();
    const d = await AI.digest(msgs, state.users, state.me);
    if (ui.current === id && ui.digest === null) { ui.digest = d; renderFeed(); }
  }

  async function openCatchUp() {
    ui.view = 'catchup';
    ui.channelDigests = {};
    renderAll();
    await Promise.all(state.channels.map(async (c) => {
      const msgs = unread(c.id);
      if (!msgs.length) return;
      ui.channelDigests[c.id] = await AI.digest(msgs, state.users, state.me);
      if (ui.view === 'catchup') renderFeed();
    }));
  }

  /* ---------- composer ---------- */
  const editor = $('editor');
  const composerText = () => editor.innerText.trim();
  function syncComposer() {
    const c = channel(ui.current);
    $('composer').classList.toggle('ai', ui.aiMode);
    $('composer').classList.toggle('has-text', !!composerText());
    $('placeholder').textContent = ui.aiMode ? 'Ask Relay AI about anything in your workspace…' : `Message ${c.dm ? c.name : '#' + c.name}`;
    $('hint').innerHTML = ui.aiMode
      ? '<b>AI mode</b> · answers are only visible to you · <kbd>⌘J</kbd> to exit'
      : '<kbd>Enter</kbd> to send · <kbd>⌘J</kbd> ask AI · <kbd>@relay</kbd> to bring AI into the conversation';
  }

  function setAiMode(on) {
    ui.aiMode = on;
    if (on) {
      $('composer').classList.remove('ai-sweep');
      void $('composer').offsetWidth;
      $('composer').classList.add('ai-sweep');
    }
    syncComposer();
    editor.focus();
  }

  async function send() {
    const text = composerText();
    if (!text || ui.view !== 'channel') return;
    editor.innerText = '';
    syncComposer();
    const ch = ui.current;
    if (ui.aiMode) {
      const e = { ch, q: text, a: null };
      (ui.ephemeral ||= []).push(e);
      renderFeed();
      e.a = await AI.answer(text, state);
      renderFeed();
      return;
    }
    post(ch, state.me, text);
    const toRelay = /@relay\b/i.test(text) || channel(ch).dm === 'relay';
    if (toRelay) {
      const a = await AI.answer(text.replace(/@relay/gi, ''), state);
      post(ch, 'relay', a.text);
    }
  }

  function post(ch, u, text) {
    const m = { id: state.nextId++, ch, user: u, t: Date.now(), text };
    state.messages.push(m);
    if (ch === ui.current && ui.view === 'channel') state.lastRead[ch] = m.id;
    save();
    renderFeed(); renderNav();
    return m;
  }

  /* ---------- thread panel ---------- */
  function openThread(id) {
    ui.thread = id;
    ui.threadSummary = undefined;
    renderPanel();
  }

  function renderPanel() {
    const panel = $('panel');
    if (ui.panel === 'answer') {
      panel.hidden = false;
      $('panelTitle').innerHTML = '<span class="spark">✦</span> Relay AI';
      $('panelBody').innerHTML = ephemeralHTML(ui.answer);
      return;
    }
    if (!ui.thread) { panel.hidden = true; return; }
    const parent = state.messages.find((m) => m.id === ui.thread);
    const replies = state.replies[parent.id] || [];
    panel.hidden = false;
    $('panelTitle').innerHTML = `Thread <span class="panel-sub">#${esc(channel(parent.ch).name)}</span>`;
    const s = ui.threadSummary;
    $('panelBody').innerHTML = `
      ${replies.length ? `<div class="thread-summary">${s === undefined
        ? '<button class="ghost-btn ai" data-summarize>✦ Summarize thread</button>'
        : s === null ? '<div class="shimmer"></div>' : `<div class="ts-text"><span class="spark">✦</span> ${esc(s)}</div>`}</div>` : ''}
      ${messageHTML(parent, { inThread: true })}
      <div class="thread-count">${replies.length} ${replies.length === 1 ? 'reply' : 'replies'}</div>
      ${replies.map((r) => messageHTML(r, { inThread: true })).join('')}
      <form class="thread-form" data-thread-form><input placeholder="Reply…" /><button>Send</button></form>`;
  }

  async function summarizeThread() {
    const parent = state.messages.find((m) => m.id === ui.thread);
    const all = [parent, ...(state.replies[parent.id] || [])];
    ui.threadSummary = null; renderPanel();
    const d = await AI.digest(all, state.users, state.me);
    const last = all[all.length - 1];
    const points = [...d.risks, ...d.decisions, ...d.actions].map((i) => `${i.who}: ${i.text}`);
    ui.threadSummary = `${all.length} messages. ${points.join('. ') || 'General discussion.'}. Latest — ${user(last.user).name.split(' ')[0]}: “${last.text}”`;
    renderPanel();
  }

  /* ---------- command bar ---------- */
  function openCmd() {
    $('cmd').hidden = false;
    $('cmdInput').value = '';
    renderCmd();
    $('cmdInput').focus();
  }
  const closeCmd = () => { $('cmd').hidden = true; };
  let cmdIndex = 0;
  function cmdItems() {
    const q = $('cmdInput').value.trim().toLowerCase();
    const items = [];
    if (q) items.push({ kind: 'ask', label: `✦ Ask Relay: “${$('cmdInput').value.trim()}”`, q: $('cmdInput').value.trim() });
    state.channels.filter((c) => c.name.toLowerCase().includes(q)).forEach((c) => items.push({ kind: 'ch', label: `${c.dm ? '@' : '#'} ${c.name}`, id: c.id }));
    if (q.length > 2) state.messages.filter((m) => m.text.toLowerCase().includes(q)).slice(0, 5)
      .forEach((m) => items.push({ kind: 'msg', label: `${user(m.user).name.split(' ')[0]}: ${m.text}`, sub: '#' + channel(m.ch).name, id: m.id }));
    if (!q) items.push({ kind: 'catchup', label: '✦ Catch up on everything' });
    return items;
  }
  function renderCmd() {
    const items = cmdItems();
    cmdIndex = Math.min(cmdIndex, items.length - 1);
    $('cmdResults').innerHTML = items.map((it, i) => `<button class="cmd-item ${i === cmdIndex ? 'sel' : ''} ${it.kind === 'ask' ? 'ask' : ''}" data-i="${i}">
      <span>${esc(it.label)}</span>${it.sub ? `<span class="cmd-sub">${esc(it.sub)}</span>` : ''}</button>`).join('');
  }
  async function runCmd(it) {
    closeCmd();
    if (it.kind === 'ch') openChannel(it.id);
    if (it.kind === 'catchup') openCatchUp();
    if (it.kind === 'msg') jumpTo(it.id);
    if (it.kind === 'ask') {
      ui.thread = null;
      ui.panel = 'answer';
      ui.answer = { q: it.q, a: null };
      renderPanel();
      ui.answer.a = await AI.answer(it.q, state);
      if (ui.panel === 'answer') renderPanel();
    }
  }

  function jumpTo(id) {
    const m = state.messages.find((x) => x.id === id)
      || state.messages.find((x) => (state.replies[x.id] || []).some((r) => r.id === id));
    if (!m) return;
    if (m.id !== id) openThread(m.id);
    if (ui.view !== 'channel' || ui.current !== m.ch) openChannel(m.ch);
    const el = document.querySelector(`.feed .msg[data-id="${m.id}"]`);
    if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.add('highlight'); setTimeout(() => el.classList.remove('highlight'), 1600); }
  }

  /* ---------- events ---------- */
  document.addEventListener('click', async (e) => {
    const t = e.target.closest('button, [data-ch]');
    if (!t) return;
    if (t.dataset.ch) return openChannel(t.dataset.ch);
    if (t.dataset.view === 'catchup') return openCatchUp();
    if (t.dataset.jump) return jumpTo(+t.dataset.jump);
    if (t.dataset.thread) { openThread(+t.dataset.thread); ui.panel = null; await summarizeThread(); return; }
    if (t.hasAttribute('data-dismiss-digest')) { ui.digest = false; return renderFeed(); }
    if (t.hasAttribute('data-summarize')) return summarizeThread();
    if (t.dataset.rewrite) {
      const text = composerText();
      if (!text) return editor.focus();
      $('composer').classList.add('thinking');
      editor.innerText = await AI.rewrite(text, t.dataset.rewrite);
      $('composer').classList.remove('thinking');
      syncComposer();
      return;
    }
    if (t.dataset.act) {
      const id = +t.closest('.msg').dataset.id;
      const m = state.messages.find((x) => x.id === id);
      if (t.dataset.act === 'thread') { ui.panel = null; return openThread(id); }
      if (t.dataset.act === 'draft') {
        if (ui.aiMode) setAiMode(false);
        $('composer').classList.add('thinking');
        editor.innerText = await AI.draftReply(m, state.users);
        $('composer').classList.remove('thinking');
        syncComposer();
        editor.focus();
        return;
      }
    }
    if (t.dataset.i !== undefined) return runCmd(cmdItems()[+t.dataset.i]);
  });

  document.addEventListener('submit', (e) => {
    if (!e.target.matches('[data-thread-form]')) return;
    e.preventDefault();
    const input = e.target.querySelector('input');
    if (!input.value.trim()) return;
    (state.replies[ui.thread] ||= []).push({ id: state.nextId++, user: state.me, t: Date.now(), text: input.value.trim() });
    save();
    ui.threadSummary = undefined;
    renderPanel(); renderFeed();
    $('panelBody').querySelector('input').focus();
  });

  $('catchUpBtn').onclick = () => { ui.readMarker = Math.min(ui.readMarker ?? 0, inChannel(ui.current).at(-5)?.id ?? 0); runChannelDigest(ui.current); };
  $('modeToggle').onclick = () => setAiMode(!ui.aiMode);
  $('send').onclick = send;
  $('closePanel').onclick = () => { ui.thread = null; ui.panel = null; renderPanel(); };
  $('openCmd').onclick = openCmd;
  $('cmd').onclick = (e) => { if (e.target === $('cmd')) closeCmd(); };
  editor.addEventListener('input', syncComposer);
  editor.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  });
  $('cmdInput').addEventListener('input', () => { cmdIndex = 0; renderCmd(); });
  $('cmdInput').addEventListener('keydown', (e) => {
    const items = cmdItems();
    if (e.key === 'ArrowDown') { cmdIndex = (cmdIndex + 1) % items.length; renderCmd(); e.preventDefault(); }
    if (e.key === 'ArrowUp') { cmdIndex = (cmdIndex - 1 + items.length) % items.length; renderCmd(); e.preventDefault(); }
    if (e.key === 'Enter' && items[cmdIndex]) runCmd(items[cmdIndex]);
  });
  document.addEventListener('keydown', (e) => {
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === 'k') { e.preventDefault(); $('cmd').hidden ? openCmd() : closeCmd(); }
    if (mod && e.key.toLowerCase() === 'j') { e.preventDefault(); setAiMode(!ui.aiMode); }
    if (e.key === 'Escape') { if (!$('cmd').hidden) closeCmd(); else if (ui.aiMode) setAiMode(false); }
  });

  function renderAll() { renderNav(); renderFeed(); syncComposer(); renderPanel(); }
  openChannel(ui.current);
})();
