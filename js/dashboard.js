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
  let scheduleOffset = 0; // 0 = today, +1 = tomorrow, -1 = yesterday

  function renderSchedule() {
    const container = document.getElementById('scheduleList');
    if (!container) return;
    container.innerHTML = '';

    const displayDate  = new Date();
    displayDate.setDate(displayDate.getDate() + scheduleOffset);

    const isToday_flag = scheduleOffset === 0;
    const dayFull  = displayDate.toLocaleDateString('en-US', { weekday: 'long' });  // "Monday"
    const dayShort = dayFull.slice(0, 3);                                            // "Mon"
    const nowMins  = new Date().getHours() * 60 + new Date().getMinutes();

    function matchesDay(daysVal) {
      if (!daysVal) return false;

      // Single-letter and two-letter codes per day
      const codes = {
        Monday:    ['m', 'mo', 'mon', 'monday'],
        Tuesday:   ['t', 'tu', 'tue', 'tues', 'tuesday'],
        Wednesday: ['w', 'we', 'wed', 'wednesday'],
        Thursday:  ['r', 'th', 'thu', 'thur', 'thurs', 'thursday'],
        Friday:    ['f', 'fr', 'fri', 'friday'],
        Saturday:  ['s', 'sa', 'sat', 'saturday'],
        Sunday:    ['u', 'su', 'sun', 'sunday'],
      };
      const valid = codes[dayFull] || [];

      if (Array.isArray(daysVal)) {
        return daysVal.some(p => valid.includes(p.toLowerCase().trim().replace(/\.$/, '')));
      }

      // For a plain string: first try full-name substring (most reliable)
      const str = daysVal.toLowerCase();
      if (str.includes(dayFull.toLowerCase())) return true;
      if (str.includes(dayShort.toLowerCase())) return true;

      // Then split on common separators and check each token
      const parts = daysVal.split(/[\/,;\s\-&]+/).map(p => p.toLowerCase().trim().replace(/\.$/, ''));
      return parts.some(p => valid.includes(p));
    }

    function toMins(timeStr) {
      if (!timeStr) return 0;
      const m = timeStr.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
      if (!m) return 0;
      let h = parseInt(m[1]);
      const ampm = (m[3] || '').toUpperCase();
      if (ampm === 'PM' && h !== 12) h += 12;
      if (ampm === 'AM' && h === 12) h = 0;
      return h * 60 + parseInt(m[2]);
    }

    // Date header with arrows
    const dateLabel = displayDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    container.appendChild(
      el('div', { style: 'display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;padding-bottom:6px;border-bottom:1px solid var(--border)' },
        el('button', {
          style: 'background:none;border:none;cursor:pointer;font-size:16px;color:var(--text-2);padding:0 4px;',
          onclick() { scheduleOffset--; renderSchedule(); }
        }, '‹'),
        el('span', { style: 'font-size:12px;font-weight:600;color:var(--text-2)' },
          isToday_flag ? `Today · ${dateLabel}` : dateLabel
        ),
        el('button', {
          style: 'background:none;border:none;cursor:pointer;font-size:16px;color:var(--text-2);padding:0 4px;',
          onclick() { scheduleOffset++; renderSchedule(); }
        }, '›')
      )
    );

    const syllabus = JSON.parse(localStorage.getItem('studysync_calendar') || '[]');

    if (syllabus.length === 0) {
      container.appendChild(
        el('div', { style: 'text-align:center;padding:16px 0;color:var(--text-3);font-size:13px' },
          'Upload a syllabus to see your schedule here.'
        )
      );
      return;
    }

    const dayClasses = syllabus
      .filter(e => matchesDay(e.days))
      .map(e => ({
        code:  e.course || '',
        name:  e.name || e.course || '',
        prof:  e.instructor || '',
        time:  e.time || '',
        room:  e.room || '',
        color: e.color || '#4f46e5',
        mins:  toMins(e.time),
      }))
      .sort((a, b) => a.mins - b.mins);

    if (dayClasses.length === 0) {
      container.appendChild(
        el('div', { style: 'text-align:center;padding:16px 0;color:var(--text-3);font-size:13px' },
          `No classes on ${dayFull}.`
        )
      );
      return;
    }

    dayClasses.forEach(cls => {
      const isNow = isToday_flag && nowMins >= cls.mins && nowMins < cls.mins + 60;
      const item = el('div', { class: 'schedule-item' },
        el('div', { class: 'schedule-time' }, cls.time),
        el('div', { class: 'schedule-dot', style: `background:${cls.color}` }),
        el('div', { class: 'schedule-info' },
          el('div', { class: 'schedule-name' },
            cls.code || cls.name,
            isNow ? el('span', { class: 'schedule-now' }, 'NOW') : null
          ),
          el('div', { class: 'schedule-loc' }, [cls.room, cls.prof].filter(Boolean).join(' · '))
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

  function renderStats() {
    const syllabus = JSON.parse(localStorage.getItem('studysync_calendar') || '[]');
    const manual   = JSON.parse(localStorage.getItem('sync_classes') || '[]');
    const activeClasses = syllabus.length + manual.length;

    const history  = JSON.parse(localStorage.getItem('sync_history') || '[]');
    const total    = history.length;
    const attended = history.filter(h => h.attended).length;
    const rate     = total > 0 ? Math.round((attended / total) * 100) : null;

    const classEl = document.getElementById('statActiveClasses');
    if (classEl) classEl.textContent = activeClasses;

    const rateEl  = document.getElementById('statAttendanceRate');
    const trendEl = document.getElementById('statAttendanceTrend');
    if (rateEl) {
      rateEl.textContent = rate !== null ? rate + '%' : '—';
    }
    if (trendEl) {
      if (rate === null)      { trendEl.textContent = 'No data yet'; trendEl.className = 'stat-trend'; }
      else if (rate >= 80)    { trendEl.textContent = '↑ Good standing'; trendEl.className = 'stat-trend up'; }
      else if (rate >= 60)    { trendEl.textContent = '→ Needs attention'; trendEl.className = 'stat-trend'; }
      else                    { trendEl.textContent = '↓ At risk'; trendEl.className = 'stat-trend down'; }
    }
  }

  function renderCheckinToast() {
    const toast = document.getElementById('checkinToast');
    if (!toast) return;
    const history = JSON.parse(localStorage.getItem('sync_history') || '[]');
    const today = new Date().toLocaleDateString();
    const checkedInToday = history.some(h => h.date === today);
    toast.style.display = checkedInToday ? 'none' : '';
  }

  renderStats();
  renderClasses();
  renderSchedule();
  renderTip();
  renderCheckinToast();
})();
