/* "Chat with Pip": an AI answer box on the home page. Shown only when js/chat-config.js has an address. */
(function () {
  'use strict';

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const log = []; // this visit only; nothing is saved
  let busy = false;
  const levelOf = id => (window.XQ_LEVELS || []).find(l => l.id === id);

  // Text is escaped first; only mission tags become buttons.
  const format = text => {
    const ids = [];
    const body = esc(text.replace(/\[\[mission:([a-z0-9-]+)\]\]/gi, (all, id) => { if (levelOf(id) && !ids.includes(id)) ids.push(id); return ''; }).replace(/\*\*/g, ''));
    return body.trim().replace(/\n/g, '<br>') + ids.map(id => ` <button type="button" class="link" data-chat-open="${esc(id)}">Open: ${esc(levelOf(id).topic)}</button>`).join('');
  };
  const lines = () => log.map(m => `<p class="chat-${m.who}"><b>${m.who === 'you' ? 'You' : 'Pip'}:</b> ${m.who === 'you' ? esc(m.text) : format(m.text)}</p>`).join('');

  function card() {
    if (!window.XQ_CHAT_URL) return '';
    return `<details class="card chat-card"${log.length ? ' open' : ''}>
      <summary>Chat with Pip <span class="chat-wip">Work in progress</span></summary>
      <p class="chat-warn">Pip's chat is an AI that is still being improved, and <b>its answers can be wrong</b>. Check anything important in Excel or at support.microsoft.com. What you type is sent to Cloudflare to get an answer, so don't include names or work information.</p>
      <div class="chat-log" role="log" aria-live="polite">${lines()}</div>
      <form class="chat-form" autocomplete="off">
        <input type="text" class="chat-input" maxlength="400" aria-label="Ask Pip a question" placeholder="How do I freeze the top row?">
        <button type="submit" class="primary"${busy ? ' disabled' : ''}>${busy ? 'Thinking…' : 'Ask'}</button>
      </form>
    </details>`;
  }

  function wire(root, { open }) {
    const box = root.querySelector('.chat-card');
    if (!box) return;
    const list = box.querySelector('.chat-log'), input = box.querySelector('.chat-input'), send = box.querySelector('[type=submit]');
    const draw = () => {
      list.innerHTML = lines();
      list.scrollTop = list.scrollHeight;
      send.disabled = busy;
      send.textContent = busy ? 'Thinking…' : 'Ask';
    };
    list.addEventListener('click', e => {
      const hit = e.target.closest('[data-chat-open]');
      if (hit) open(hit.dataset.chatOpen);
    });
    box.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault();
      const question = input.value.trim();
      if (!question || busy) return;
      const last = log.filter(m => m.who === 'you').pop();
      log.push({ who: 'you', text: question });
      input.value = '';
      busy = true;
      draw();
      let text;
      try {
        const stop = new AbortController();
        const timer = setTimeout(() => stop.abort(), 40000);
        const res = await fetch(window.XQ_CHAT_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question, before: last ? last.text : '' }), signal: stop.signal });
        clearTimeout(timer);
        if (res.status === 429) text = 'One moment, that was a lot of questions. Try again in a minute.';
        else if (!res.ok) throw new Error(res.status);
        else text = String((await res.json()).answer || '');
      } catch (err) { text = ''; }
      log.push({ who: 'pip', text: text || "I can't answer right now (the free daily limit may be used up, or this network blocks it). The planner above still works." });
      busy = false;
      // The player may have left the home page while waiting.
      if (list.isConnected) draw();
      else { const now = document.querySelector('.chat-card .chat-log'); if (now) now.innerHTML = lines(); }
    });
    draw();
  }

  window.XQChat = { card, wire };
})();
