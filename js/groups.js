// ─── Groups JS ────────────────────────────────────────────────────────────────
(function() {
  let activeGroupId = Store.groups[0].id;
  let newGroupMembers = [];

  function getActiveGroup() {
    return Store.groups.find(g => g.id === activeGroupId) || Store.groups[0];
  }

  // Render groups list sidebar
  function renderGroupsList() {
    const list = document.getElementById('groupsList');
    list.innerHTML = '';
    const search = document.getElementById('groupSearch').value.toLowerCase();
    const filtered = Store.groups.filter(g =>
      g.name.toLowerCase().includes(search) || g.topic.toLowerCase().includes(search)
    );
    filtered.forEach(g => {
      const item = el('div', { class: `group-item ${g.id === activeGroupId ? 'active' : ''}` },
        el('div', { class: 'group-emoji-avatar', style: `background:${g.color}` }, g.emoji),
        el('div', { class: 'group-item-info' },
          el('div', { class: 'group-item-name' }, g.name),
          el('div', { class: 'group-item-meta' }, `${g.members.length} members · ${g.topic}`)
        ),
        g.id === 1 ? el('div', { class: 'group-unread' }, '3') : null
      );
      item.addEventListener('click', () => {
        activeGroupId = g.id;
        renderGroupsList();
        renderChatHeader();
        renderMessages();
      });
      list.appendChild(item);
    });
  }

  // Render chat header
  function renderChatHeader() {
    const header = document.getElementById('groupChatHeader');
    const g = getActiveGroup();
    header.innerHTML = '';
    header.appendChild(
      el('div', { class: 'group-chat-avatar', style: `background:${g.color}` }, g.emoji)
    );
    header.appendChild(el('div', {},
      el('div', { class: 'group-chat-name' }, g.name),
      el('div', { class: 'group-chat-members' }, `${g.members.join(', ')} · ${g.topic}`)
    ));
    const avatarWrap = el('div', { class: 'member-avatars' });
    g.members.slice(0, 4).forEach(m => {
      avatarWrap.appendChild(el('div', { class: 'member-mini-avatar' }, m[0].toUpperCase()));
    });
    if (g.members.length > 4) {
      avatarWrap.appendChild(el('div', { class: 'member-mini-avatar' }, `+${g.members.length - 4}`));
    }
    header.appendChild(avatarWrap);
  }

  // Render messages
  function renderMessages() {
    const container = document.getElementById('groupMessages');
    const g = getActiveGroup();
    container.innerHTML = '';

    // Day divider
    container.appendChild(
      el('div', { class: 'day-divider' },
        el('span', {}, 'Today')
      )
    );

    g.messages.forEach(msg => {
      const isMe = msg.isMe;
      const msgEl = el('div', { class: `disc-msg ${isMe ? 'mine' : ''}` },
        !isMe ? el('div', { class: 'disc-avatar' }, msg.from[0].toUpperCase()) : null,
        el('div', { class: 'disc-msg-body' },
          !isMe ? el('div', { class: 'disc-sender' }, msg.from) : null,
          el('div', { class: 'disc-bubble' }, msg.text),
          el('div', { class: 'disc-time' }, msg.time)
        ),
        isMe ? el('div', { class: 'disc-avatar', style: 'background:linear-gradient(135deg,#4f46e5,#7c3aed);color:#fff' }, 'J') : null
      );
      container.appendChild(msgEl);
    });

    container.scrollTop = container.scrollHeight;
  }

  // Send message
  function sendMessage() {
    const input = document.getElementById('groupInput');
    const text = input.value.trim();
    if (!text) return;

    const g = getActiveGroup();
    g.messages.push({
      from: 'You',
      text,
      time: formatTime(),
      isMe: true
    });
    input.value = '';
    renderMessages();

    // Simulate a reply after a moment (for demo)
    if (Math.random() > 0.6 && g.members.length > 1) {
      const otherMember = g.members.find(m => m !== 'You') || g.members[0];
      const replies = [
        "That's a great point! Let me check my notes.",
        "Agreed! I was confused about that too.",
        "Thanks for bringing that up 👍",
        "Can you share more details on that?",
        "I found a good article on this — will send shortly!",
      ];
      setTimeout(() => {
        g.messages.push({
          from: otherMember,
          text: replies[Math.floor(Math.random() * replies.length)],
          time: formatTime(),
          isMe: false
        });
        renderMessages();
      }, 1500 + Math.random() * 2000);
    }
  }

  document.getElementById('groupSendBtn').addEventListener('click', sendMessage);
  document.getElementById('groupInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); sendMessage(); }
  });

  document.getElementById('groupSearch').addEventListener('input', renderGroupsList);

  // New Group Modal
  document.getElementById('newGroupBtn').addEventListener('click', () => {
    newGroupMembers = ['You'];
    showNewGroupModal();
  });

  function showNewGroupModal() {
    const emojis = ['🔬', '📖', '💡', '🎯', '🚀', '🧪', '📐', '🌍', '🎓'];

    const membersListEl = el('div', { class: 'members-list', id: 'modalMembersList' });
    function refreshMembersList() {
      membersListEl.innerHTML = '';
      newGroupMembers.forEach(m => {
        const tag = el('span', { class: 'member-tag' },
          m,
          m !== 'You' ? el('span', {
            class: 'member-tag-remove',
            onclick() { newGroupMembers = newGroupMembers.filter(x => x !== m); refreshMembersList(); }
          }, '✕') : null
        );
        membersListEl.appendChild(tag);
      });
    }
    refreshMembersList();

    const memberInput = el('input', { class: 'form-input', placeholder: 'Type classmate name and press Enter…', id: 'memberInput' });
    memberInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        const val = memberInput.value.trim();
        if (val && !newGroupMembers.includes(val)) {
          newGroupMembers.push(val);
          refreshMembersList();
          memberInput.value = '';
        }
      }
    });

    const content = el('div', {},
      el('div', { class: 'modal-header' },
        el('h3', {}, '💬 Create Study Group'),
        el('button', { class: 'modal-close', onclick: closeModal }, '✕')
      ),
      el('div', { class: 'modal-body' },
        el('div', { class: 'form-group' },
          el('label', { class: 'form-label' }, 'Group Name'),
          el('input', { class: 'form-input', placeholder: 'e.g., Cybersecurity Study Group', id: 'newGroupName' })
        ),
        el('div', { class: 'form-group' },
          el('label', { class: 'form-label' }, 'Course / Topic'),
          el('select', { class: 'form-select', id: 'newGroupCourse' },
            el('option', { value: '' }, '— Select a course —'),
            ...Store.classes.map(c => el('option', { value: c.code }, `${c.code} — ${c.name}`))
          )
        ),
        el('div', { class: 'form-group' },
          el('label', { class: 'form-label' }, 'Invite Classmates'),
          memberInput,
          membersListEl
        ),
        el('div', { style: 'display:flex;gap:10px;margin-top:20px' },
          el('button', {
            class: 'btn btn-primary', style: 'flex:1',
            onclick() {
              const name = document.getElementById('newGroupName').value.trim();
              const course = document.getElementById('newGroupCourse').value;
              if (!name) { alert('Please enter a group name.'); return; }
              const newGroup = {
                id: Date.now(),
                name,
                emoji: emojis[Math.floor(Math.random() * emojis.length)],
                color: '#f0f9ff',
                members: newGroupMembers,
                topic: course || 'General',
                messages: [{ from: 'StudySync', text: `Welcome to ${name}! 🎉 This is the beginning of your study group.`, time: formatTime(), isMe: false }]
              };
              Store.groups.unshift(newGroup);
              activeGroupId = newGroup.id;
              closeModal();
              renderGroupsList();
              renderChatHeader();
              renderMessages();
            }
          }, 'Create Group'),
          el('button', { class: 'btn btn-outline', onclick: closeModal }, 'Cancel')
        )
      )
    );
    openModal(content);
  }

  // Initial render
  renderGroupsList();
  renderChatHeader();
  renderMessages();
})();
