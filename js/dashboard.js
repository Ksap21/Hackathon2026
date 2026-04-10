// ─── Dashboard JS ────────────────────────────────────────────────────────────
(function() {
  const statusBadge = {
    upcoming: ['badge-blue', 'Upcoming'],
    attended: ['badge-green', '✓ Attended'],
    missed: ['badge-red', '✗ Missed'],
  };

  // Render class list
  function renderClasses() {
    const container = document.getElementById('classList');
    if (!container) return;
    container.innerHTML = '';
    Store.classes.forEach(cls => {
      const [bc, bl] = statusBadge[cls.status];
      const item = el('div', { class: 'class-item' },
        el('div', { class: 'class-color', style: `background:${cls.color}` }),
        el('div', { class: 'class-info' },
          el('div', { class: 'class-name' }, cls.name),
          el('div', { class: 'class-meta' }, `${cls.code} · ${cls.prof} · ${cls.days} ${cls.time}`)
        ),
        el('div', { class: 'class-actions' },
          el('span', { class: `badge ${bc}` }, bl),
          el('a', { href: 'pages/chat.html', class: 'btn btn-sm btn-ghost' }, 'Study →')
        )
      );
      container.appendChild(item);
    });
  }

  // Render schedule
  function renderSchedule() {
    const container = document.getElementById('scheduleList');
    if (!container) return;
    container.innerHTML = '';
    const todayClasses = Store.classes.slice(0, 4);
    const now = new Date().getHours();
    todayClasses.forEach((cls, i) => {
      const hour = parseInt(cls.time);
      const isNow = (hour === now || (i === 0 && now < 10));
      const item = el('div', { class: 'schedule-item' },
        el('div', { class: 'schedule-time' }, cls.time),
        el('div', { class: 'schedule-dot', style: `background:${cls.color}` }),
        el('div', { class: 'schedule-info' },
          el('div', { class: 'schedule-name' },
            cls.code,
            isNow && i === 0 ? el('span', { class: 'schedule-now' }, 'NOW') : null
          ),
          el('div', { class: 'schedule-loc' }, `${cls.room} · ${cls.prof}`)
        )
      );
      container.appendChild(item);
    });
  }

  // Render study tip
  function renderTip() {
    const tipEl = document.getElementById('studyTip');
    if (!tipEl) return;
    const tips = Store.studyTips;
    const dayIndex = new Date().getDay() % tips.length;
    tipEl.textContent = tips[dayIndex];
  }

  renderClasses();
  renderSchedule();
  renderTip();
})();
