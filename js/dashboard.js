// ─── Dashboard JS ────────────────────────────────────────────────────────────
(function() {
  // Render class list
  function renderClasses() {
    const container = document.getElementById('classList');
    if (!container) return;
    container.innerHTML = '';

    const saved = localStorage.getItem('studysync_calendar');
    const fromSyllabus = saved ? JSON.parse(saved) : null;

    if (fromSyllabus && fromSyllabus.length > 0) {
      container.appendChild(
        el('div', { style: 'font-size:11px;color:var(--text-3);margin-bottom:8px;display:flex;align-items:center;gap:4px' },
          el('span', {}, '📄 From uploaded syllabus'),
          el('span', {
            style: 'margin-left:auto;cursor:pointer;color:#4f46e5;font-size:11px',
            onclick() { localStorage.removeItem('studysync_calendar'); renderClasses(); renderSchedule(); }
          }, '✕ Reset')
        )
      );
      fromSyllabus.forEach(e => {
        const cls = {
          name: e.name || e.course || 'Unnamed Class',
          code: e.course || '',
          prof: e.instructor || '',
          days: e.days || '',
          time: e.time || '',
          color: e.color || '#4f46e5',
        };
        const meta = [cls.code, cls.prof, [cls.days, cls.time].filter(Boolean).join(' ')].filter(Boolean).join(' · ');
        const item = el('div', { class: 'class-item' },
          el('div', { class: 'class-color', style: `background:${cls.color}` }),
          el('div', { class: 'class-info' },
            el('div', { class: 'class-name' }, cls.name),
            el('div', { class: 'class-meta' }, meta)
          ),
          el('div', { class: 'class-actions' },
            el('span', { class: 'badge badge-blue' }, 'Upcoming'),
            el('a', { href: 'pages/chat.html', class: 'btn btn-sm btn-ghost' }, 'Study →')
          )
        );
        container.appendChild(item);
      });
    } else {
      container.appendChild(
        el('div', { style: 'text-align:center;padding:24px 16px;color:var(--text-3);font-size:13px' },
          el('div', { style: 'font-size:28px;margin-bottom:8px' }, '📄'),
          el('div', {}, 'No classes yet.'),
          el('div', { style: 'margin-top:4px' },
            'Upload your syllabus in the ',
            el('a', { href: 'pages/chat.html', style: 'color:#4f46e5' }, 'AI Study Assistant'),
            ' to get started.'
          )
        )
      );
    }
  }

  // Render schedule
  function renderSchedule() {
    const container = document.getElementById('scheduleList');
    if (!container) return;
    container.innerHTML = '';

    const saved = localStorage.getItem('studysync_calendar');
    const fromSyllabus = saved ? JSON.parse(saved) : null;

    const displayClasses = fromSyllabus && fromSyllabus.length > 0
      ? fromSyllabus.map(e => ({
          code: e.course || '',
          name: e.name || e.course || '',
          prof: e.instructor || '',
          time: e.time || '',
          room: e.room || '',
          days: e.days || '',
          color: e.color || '#4f46e5',
        }))
      : Store.classes.slice(0, 4);

    if (fromSyllabus && fromSyllabus.length > 0) {
      container.appendChild(
        el('div', { style: 'font-size:11px;color:var(--text-3);margin-bottom:8px;display:flex;align-items:center;gap:4px' },
          el('span', {}, '📄 From uploaded syllabus'),
          el('span', {
            style: 'margin-left:auto;cursor:pointer;color:#4f46e5;font-size:11px',
            onclick() { localStorage.removeItem('studysync_calendar'); renderSchedule(); renderClasses(); }
          }, '✕ Reset')
        )
      );
    }

    const now = new Date().getHours();
    displayClasses.forEach((cls, i) => {
      const hour = parseInt(cls.time);
      const isNow = (hour === now || (i === 0 && now < 10));
      const item = el('div', { class: 'schedule-item' },
        el('div', { class: 'schedule-time' }, cls.time),
        el('div', { class: 'schedule-dot', style: `background:${cls.color}` }),
        el('div', { class: 'schedule-info' },
          el('div', { class: 'schedule-name' },
            cls.code || cls.name,
            isNow && i === 0 ? el('span', { class: 'schedule-now' }, 'NOW') : null
          ),
          el('div', { class: 'schedule-loc' }, [cls.room, cls.prof].filter(Boolean).join(' · ') || cls.days)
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
