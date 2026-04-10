// ─── Attendance JS ────────────────────────────────────────────────────────────
(function() {
  let checkinStep = 'ask'; // ask | yes_form | no_options
  let checkinData = { classId: '', topics: '', notes: '', takeaways: '', reason: '' };

  // Stats
  function renderStats() {
    const container = document.getElementById('attStats');
    if (!container) return;
    const total = Store.attendanceHistory.length;
    const attended = Store.attendanceHistory.filter(r => r.attended).length;
    const rate = Math.round((attended / total) * 100);

    container.innerHTML = '';

    // Rate ring
    const ringCard = el('div', { class: 'att-stat-card ring-card' },
      el('div', { class: 'ring-wrap' },
        el('svg', { viewBox: '0 0 90 90', width: '90', height: '90' },
          ...[]
        ),
        el('div', { class: 'ring-label' },
          el('strong', {}, `${rate}%`),
          el('span', {}, 'Rate')
        )
      ),
      el('div', { class: 'att-stat-label' }, 'Attendance Rate'),
      el('div', { class: 'att-stat-sub' }, 'This semester')
    );

    // Build SVG ring manually
    const svg = ringCard.querySelector('svg');
    const circ1 = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circ1.setAttribute('cx', '45'); circ1.setAttribute('cy', '45'); circ1.setAttribute('r', '38');
    circ1.setAttribute('fill', 'none'); circ1.setAttribute('stroke', '#e0e7ff'); circ1.setAttribute('stroke-width', '9');

    const circ2 = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    const circumference = 2 * Math.PI * 38;
    const dash = (rate / 100) * circumference;
    circ2.setAttribute('cx', '45'); circ2.setAttribute('cy', '45'); circ2.setAttribute('r', '38');
    circ2.setAttribute('fill', 'none'); circ2.setAttribute('stroke', rate >= 80 ? '#4f46e5' : rate >= 60 ? '#d97706' : '#dc2626');
    circ2.setAttribute('stroke-width', '9');
    circ2.setAttribute('stroke-dasharray', `${dash} ${circumference - dash}`);
    circ2.setAttribute('stroke-dashoffset', `${circumference * 0.25}`);
    circ2.setAttribute('stroke-linecap', 'round');
    svg.appendChild(circ1); svg.appendChild(circ2);

    const attendedCard = el('div', { class: 'att-stat-card' },
      el('div', { class: 'att-stat-val', style: 'color:#059669' }, attended),
      el('div', { class: 'att-stat-label' }, 'Classes Attended'),
      el('div', { class: 'att-stat-sub' }, `Out of ${total} recorded`)
    );

    const missedCard = el('div', { class: 'att-stat-card' },
      el('div', { class: 'att-stat-val', style: 'color:#dc2626' }, total - attended),
      el('div', { class: 'att-stat-label' }, 'Absences'),
      el('div', { class: 'att-stat-sub' }, 'This semester')
    );

    container.appendChild(ringCard);
    container.appendChild(attendedCard);
    container.appendChild(missedCard);
  }

  // Checkin flow
  function renderCheckin() {
    const card = document.getElementById('checkinCard');
    if (!card) return;
    card.innerHTML = '';

    if (checkinStep === 'ask') {
      card.appendChild(el('div', { class: 'checkin-header' }, 'Daily Attendance Check-In'));
      card.appendChild(el('div', { class: 'checkin-date' },
        new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
      ));

      // Class selector
      const classGroup = el('div', { class: 'form-group', style: 'text-align:left;margin-bottom:18px' },
        el('label', { class: 'form-label' }, 'Which class?'),
        el('select', { class: 'form-select', id: 'classSelector' },
          el('option', { value: '' }, '— Select a class —'),
          ...Store.classes.map(c => el('option', { value: c.id }, `${c.code} — ${c.name}`))
        )
      );
      card.appendChild(classGroup);

      const opts = el('div', { class: 'checkin-options' },
        el('button', { class: 'checkin-opt yes', onclick() { checkinData.classId = document.getElementById('classSelector').value; checkinStep = 'yes_form'; renderCheckin(); } },
          el('div', { class: 'checkin-opt-icon' }, '✅'),
          'Yes, I attended!',
          el('div', { class: 'checkin-opt-sub' }, 'Log notes & takeaways')
        ),
        el('button', { class: 'checkin-opt no', onclick() { checkinData.classId = document.getElementById('classSelector').value; checkinStep = 'no_options'; renderCheckin(); } },
          el('div', { class: 'checkin-opt-icon' }, '❌'),
          'No, I missed class',
          el('div', { class: 'checkin-opt-sub' }, 'Get help & catch up')
        )
      );
      card.appendChild(opts);

    } else if (checkinStep === 'yes_form') {
      const form = el('div', { class: 'notes-form' },
        el('button', { class: 'back-btn', onclick() { checkinStep = 'ask'; renderCheckin(); } }, '← Back'),
        el('h3', {}, '📝 Log Your Class Notes'),
        el('p', {}, 'Great that you attended! Record what you learned.'),
        el('div', { class: 'form-group' },
          el('label', { class: 'form-label' }, 'Topics Covered'),
          el('input', { class: 'form-input', id: 'topicsInput', placeholder: 'e.g., AES Encryption, Network Protocols...' })
        ),
        el('div', { class: 'form-group' },
          el('label', { class: 'form-label' }, 'Class Notes'),
          el('textarea', { class: 'form-textarea', id: 'notesInput', placeholder: 'Write or paste your class notes here...' })
        ),
        el('div', { class: 'form-group' },
          el('label', { class: 'form-label' }, 'Key Takeaways (3 most important points)'),
          el('input', { class: 'form-input', id: 'takeawaysInput', placeholder: 'e.g., AES uses 128/192/256-bit keys...' })
        ),
        el('label', { class: 'upload-chip', style: 'margin-bottom:18px;cursor:pointer;display:inline-flex' },
          '📎 Upload Notes File (optional)',
          el('input', { type: 'file', style: 'display:none' })
        ),
        el('button', {
          class: 'btn btn-primary', style: 'width:100%',
          onclick() {
            const record = {
              date: 'Today',
              classId: checkinData.classId || 1,
              attended: true,
              topics: document.getElementById('topicsInput').value || 'Notes logged',
              notes: document.getElementById('notesInput').value || '',
              takeaways: document.getElementById('takeawaysInput').value || '',
            };
            Store.attendanceHistory.unshift(record);
            checkinStep = 'done_yes';
            renderCheckin();
            renderStats();
            renderHistory();
          }
        }, '✅ Save Check-In')
      );
      card.appendChild(form);

    } else if (checkinStep === 'no_options') {
      const form = el('div', { class: 'notes-form' },
        el('button', { class: 'back-btn', onclick() { checkinStep = 'ask'; renderCheckin(); } }, '← Back'),
        el('h3', {}, '😟 Missed Class?'),
        el('p', {}, "Don't worry — here are ways to catch up:"),
        el('div', { class: 'recovery-opts' },
          makeRecoveryOpt('📧', 'Email Professor', 'Send a pre-filled absence notification', () => showEmailModal()),
          makeRecoveryOpt('🕐', 'Plan Office Hours', 'Schedule time to review the material', () => {
            alert('Office hours scheduling feature coming soon! Add to your calendar.');
          }),
          makeRecoveryOpt('💬', 'Ask Classmates for Notes', 'Post in your study group', () => {
            window.location.href = 'groups.html';
          }),
          makeRecoveryOpt('📝', 'Log Absence Reason', 'Keep a record for your files', () => {
            checkinStep = 'log_absence'; renderCheckin();
          })
        )
      );
      card.appendChild(form);

    } else if (checkinStep === 'log_absence') {
      const form = el('div', { class: 'notes-form' },
        el('button', { class: 'back-btn', onclick() { checkinStep = 'no_options'; renderCheckin(); } }, '← Back'),
        el('h3', {}, '📋 Log Absence Reason'),
        el('div', { class: 'form-group' },
          el('label', { class: 'form-label' }, 'Reason for Absence'),
          el('select', { class: 'form-select', id: 'reasonSelect' },
            el('option', { value: '' }, '— Select reason —'),
            el('option', {}, 'Illness / Medical'),
            el('option', {}, 'Family Emergency'),
            el('option', {}, 'Transportation Issues'),
            el('option', {}, 'Academic Conflict'),
            el('option', {}, 'Personal'),
            el('option', {}, 'Other'),
          )
        ),
        el('div', { class: 'form-group' },
          el('label', { class: 'form-label' }, 'Additional Notes (optional)'),
          el('textarea', { class: 'form-textarea', id: 'absenceNotes', placeholder: 'Add any details...' })
        ),
        el('button', {
          class: 'btn btn-primary', style: 'width:100%',
          onclick() {
            const reason = document.getElementById('reasonSelect').value || 'Personal';
            const record = {
              date: 'Today',
              classId: checkinData.classId || 1,
              attended: false,
              reason,
              topics: '',
              notes: document.getElementById('absenceNotes').value,
            };
            Store.attendanceHistory.unshift(record);
            checkinStep = 'done_no';
            renderCheckin();
            renderStats();
            renderHistory();
          }
        }, 'Save Absence Record')
      );
      card.appendChild(form);

    } else if (checkinStep === 'done_yes') {
      card.innerHTML = `
        <div style="text-align:center;padding:8px 0">
          <div style="font-size:48px;margin-bottom:12px">🎉</div>
          <h3 style="font-size:18px;font-weight:700;margin-bottom:8px">Check-In Saved!</h3>
          <p style="color:var(--text-2);font-size:14px;margin-bottom:20px">Your attendance and notes have been recorded. Keep it up!</p>
          <button class="btn btn-primary" onclick="window.location.reload()">+ Log Another Class</button>
        </div>
      `;
    } else if (checkinStep === 'done_no') {
      card.innerHTML = `
        <div style="text-align:center;padding:8px 0">
          <div style="font-size:48px;margin-bottom:12px">📋</div>
          <h3 style="font-size:18px;font-weight:700;margin-bottom:8px">Absence Recorded</h3>
          <p style="color:var(--text-2);font-size:14px;margin-bottom:20px">Remember to reach out to your professor or classmates to catch up!</p>
          <div style="display:flex;gap:10px;justify-content:center">
            <button class="btn btn-primary" onclick="window.location.reload()">+ Log Another</button>
            <a href="groups.html" class="btn btn-outline">Ask Classmates →</a>
          </div>
        </div>
      `;
    }
  }

  function makeRecoveryOpt(icon, title, sub, action) {
    const opt = el('button', { class: 'recovery-opt', onclick: action },
      el('div', { class: 'recovery-icon', style: 'background:var(--blue-light)' }, icon),
      el('div', { class: 'recovery-info' },
        el('div', { class: 'recovery-title' }, title),
        el('div', { class: 'recovery-sub' }, sub)
      ),
      el('div', { class: 'recovery-arrow' }, '→')
    );
    return opt;
  }

  // History table
  function renderHistory() {
    const tbody = document.getElementById('historyBody');
    if (!tbody) return;
    tbody.innerHTML = '';
    Store.attendanceHistory.forEach(rec => {
      const cls = Store.classes.find(c => c.id === rec.classId) || Store.classes[0];
      const tr = el('tr', {},
        el('td', {}, rec.date),
        el('td', {}, el('div', { style: 'display:flex;align-items:center;gap:8px' },
          el('div', { style: `width:8px;height:8px;border-radius:50%;background:${cls.color};flex-shrink:0` }),
          el('div', {}, el('div', { style: 'font-weight:500;font-size:13px' }, cls.name), el('div', { style: 'font-size:11px;color:var(--text-3)' }, cls.code))
        )),
        el('td', {}, el('span', { class: `badge ${rec.attended ? 'badge-green' : 'badge-red'}` }, rec.attended ? '✓ Attended' : '✗ Absent')),
        el('td', { style: 'max-width:200px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--text-2);font-size:12px' }, rec.topics || rec.reason || '—'),
        el('td', {},
          rec.attended ? el('a', { href: 'chat.html', class: 'btn btn-sm btn-ghost', style: 'font-size:12px' }, 'Review Notes →')
                       : el('button', { class: 'btn btn-sm btn-outline', style: 'font-size:12px', onclick: () => showEmailModal(cls) }, '📧 Email Prof')
        )
      );
      tbody.appendChild(tr);
    });
  }

  // Email modal
  function showEmailModal(cls) {
    cls = cls || Store.classes[0];
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    const emailBody = `Dear ${cls.prof},\n\nI am writing to inform you that I was unable to attend your class today, ${today}.\n\nI sincerely apologize for my absence and want to assure you that I am committed to staying current with the coursework. Could you please let me know if there are any important notes, assignments, or materials I should review?\n\nI look forward to attending our next session and catching up on anything I missed.\n\nThank you for your understanding.\n\nBest regards,\nJordan Smith\n${cls.code}`;

    const content = el('div', {},
      el('div', { class: 'modal-header' },
        el('h3', {}, '📧 Email Professor'),
        el('button', { class: 'modal-close', onclick: closeModal }, '✕')
      ),
      el('div', { class: 'modal-body' },
        el('div', { class: 'email-to' },
          el('span', { class: 'email-to-label' }, 'TO'),
          el('span', {}, cls.email || `${cls.prof.toLowerCase().replace(/[^a-z]/g,'.')}@university.edu`)
        ),
        el('div', { class: 'form-group' },
          el('label', { class: 'form-label' }, 'Subject'),
          el('input', { class: 'form-input', value: `Absence Notification — ${cls.code}`, id: 'emailSubject' })
        ),
        el('div', { class: 'form-group' },
          el('label', { class: 'form-label' }, 'Message'),
          el('textarea', { class: 'form-textarea', style: 'min-height:200px', id: 'emailBody' }, emailBody)
        ),
        el('div', { style: 'display:flex;gap:10px' },
          el('button', {
            class: 'btn btn-primary', style: 'flex:1',
            onclick() {
              const sub = document.getElementById('emailSubject').value;
              const body = document.getElementById('emailBody').value;
              window.location.href = `mailto:${cls.email}?subject=${encodeURIComponent(sub)}&body=${encodeURIComponent(body)}`;
              closeModal();
            }
          }, '📤 Open in Email Client'),
          el('button', { class: 'btn btn-outline', onclick: closeModal }, 'Cancel')
        )
      )
    );
    openModal(content);
  }

  // Export
  document.getElementById('exportBtn')?.addEventListener('click', () => {
    const rows = [['Date', 'Class', 'Code', 'Attended', 'Topics', 'Reason']];
    Store.attendanceHistory.forEach(r => {
      const cls = Store.classes.find(c => c.id === r.classId) || Store.classes[0];
      rows.push([r.date, cls.name, cls.code, r.attended ? 'Yes' : 'No', r.topics || '', r.reason || '']);
    });
    const csv = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
    a.download = 'studysync_attendance.csv';
    a.click();
  });

  renderStats();
  renderCheckin();
  renderHistory();
})();
