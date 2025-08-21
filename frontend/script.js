(() => {
  const el = (sel, parent=document) => parent.querySelector(sel);
  const els = (sel, parent=document) => [...parent.querySelectorAll(sel)];

  const $messages = el('#messages');
  const $input = el('#messageInput');
  const $form = el('#composer');
  const $send = el('#sendBtn');
  const $roleModal = el('#roleModal');
  const $roleForm = el('#roleForm');
  const $roleInput = el('#roleInput');
  const $skipRoleBtn = el('#skipRoleBtn');
  const $changeRoleBtn = el('#changeRoleBtn');
  const $clearChatBtn = el('#clearChatBtn');

  let state = {
    role: localStorage.getItem('role') || '',
    messages: JSON.parse(localStorage.getItem('messages') || '[]'), // { role: 'user'|'assistant', content: '...' }
    pending: false
  };

  function save() {
    localStorage.setItem('role', state.role || '');
    localStorage.setItem('messages', JSON.stringify(state.messages || []));
  }

  function scrollToBottom() {
    $messages.scrollTop = $messages.scrollHeight;
  }

  function renderEmpty() {
    if (state.messages.length) return;
    const empty = document.createElement('div');
    empty.className = 'empty';
    empty.innerHTML = `No messages yet. <br />Type below to start chatting.`;
    $messages.appendChild(empty);
  }

  function renderMessages() {
    $messages.innerHTML = '';
    if (!state.messages.length) { renderEmpty(); return; }
    for (const m of state.messages) {
      const row = document.createElement('div');
      row.className = 'row-msg ' + (m.role === 'user' ? 'user' : 'bot');

      const avatar = document.createElement('div');
      avatar.className = 'avatar';
      avatar.textContent = m.role === 'user' ? '🧑' : '🤖';

      const bubble = document.createElement('div');
      bubble.className = 'bubble';
      bubble.textContent = m.content;

      if (m.role === 'user') {
        row.appendChild(bubble);
        row.appendChild(avatar);
      } else {
        row.appendChild(avatar);
        row.appendChild(bubble);
      }
      $messages.appendChild(row);
    }
    scrollToBottom();
  }

  function addTypingIndicator() {
    const row = document.createElement('div');
    row.className = 'row-msg bot';
    row.id = 'typingRow';

    const avatar = document.createElement('div');
    avatar.className = 'avatar';
    avatar.textContent = '🤖';

    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    bubble.innerHTML = '<span class="typing"><span class="dot"></span><span class="dot"></span><span class="dot"></span></span>';

    row.appendChild(avatar);
    row.appendChild(bubble);
    $messages.appendChild(row);
    scrollToBottom();
  }

  function removeTypingIndicator() {
    const t = el('#typingRow');
    if (t) t.remove();
  }

  async function sendMessage(text) {
    text = (text || '').trim();
    if (!text) return;
    if (state.pending) return;

    state.pending = true;
    $send.disabled = true;

    // Push user message and render
    state.messages.push({ role: 'user', content: text });
    save();
    renderMessages();
    addTypingIndicator();

    try {
      // Limit context to last 24 messages to keep requests light
      const context = state.messages.slice(-24);

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: context, role: state.role || null })
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${res.status}`);
      }

      const data = await res.json();
      const reply = (data.reply || '').trim();
      state.messages.push({ role: 'assistant', content: reply || '(no reply)' });
      save();
      removeTypingIndicator();
      renderMessages();
    } catch (e) {
      console.error(e);
      removeTypingIndicator();
      const errMsg = `Sorry, I hit a problem: ${e.message}`;
      state.messages.push({ role: 'assistant', content: errMsg });
      save();
      renderMessages();
    } finally {
      state.pending = false;
      $send.disabled = false;
      $input.focus();
    }
  }

  // --- Role Modal logic ---
  function openRoleModal(prefill='') {
    $roleInput.value = prefill || state.role || '';
    $roleModal.classList.remove('hidden');
    setTimeout(() => $roleInput.focus(), 20);
  }
  function closeRoleModal() {
    $roleModal.classList.add('hidden');
  }

  $roleForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = $roleInput.value.trim();
    state.role = val;
    save();
    closeRoleModal();
    if (!state.messages.length && val) {
      // Seed a friendly first line
      state.messages.push({ role: 'assistant', content: `Okay! I will reply as your “${val}”. How can I help today?` });
      save(); renderMessages();
    }
  });
  $skipRoleBtn.addEventListener('click', () => {
    state.role = '';
    save();
    closeRoleModal();
  });
  $changeRoleBtn.addEventListener('click', () => openRoleModal());

  $clearChatBtn.addEventListener('click', () => {
    if (!confirm('Clear all messages?')) return;
    state.messages = [];
    save();
    renderMessages();
  });

  // --- Composer events ---
  $form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = $input.value;
    $input.value = '';
    sendMessage(text);
  });

  $input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      $form.requestSubmit();
    }
  });

  // --- Init ---
  renderMessages();
  if (!state.role && !state.messages.length) {
    openRoleModal('caring sister');
  }
})();