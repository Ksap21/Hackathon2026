// ─── StudySync Main JS ────────────────────────────────────────────────────────
'use strict';

// Set today's date in topbar
(function setDate() {
  const el = document.getElementById('todayDate');
  if (el) {
    el.textContent = new Date().toLocaleDateString('en-US', {
      weekday: 'long', month: 'long', day: 'numeric'
    });
  }
})();

// Sidebar toggle (mobile)
const menuToggle = document.getElementById('menuToggle');
const sidebar = document.getElementById('sidebar');
if (menuToggle && sidebar) {
  menuToggle.addEventListener('click', () => {
    sidebar.classList.toggle('open');
  });
  // Close sidebar on outside click
  document.addEventListener('click', (e) => {
    if (!sidebar.contains(e.target) && !menuToggle.contains(e.target)) {
      sidebar.classList.remove('open');
    }
  });
}

// Utility: format time
function formatTime(date = new Date()) {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// Utility: create element shorthand
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else if (k === 'html') node.innerHTML = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  }
  children.flat().forEach(c => {
    if (c == null) return;
    node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  });
  return node;
}

// Modal helper
function openModal(contentEl) {
  const overlay = el('div', { class: 'overlay', onclick(e) { if (e.target === overlay) closeModal(); } },
    el('div', { class: 'modal' }, contentEl)
  );
  document.body.appendChild(overlay);
  return overlay;
}
function closeModal() {
  const overlay = document.querySelector('.overlay');
  if (overlay) overlay.remove();
}

// Global data store (simulated — replace with API calls)
const Store = {
  user: { name: 'Jordan Smith', initials: 'JS', major: 'CS', year: 'Sophomore' },
  classes: [
    { id: 1, name: 'Cybersecurity Fundamentals', code: 'CIS 410', prof: 'Dr. Williams', time: '2:00 PM', days: 'Mon/Wed/Fri', room: 'SCI 204', color: '#4f46e5', status: 'upcoming', email: 'williams@university.edu' },
    { id: 2, name: 'Calculus II', code: 'MATH 202', prof: 'Prof. Chen', time: '10:00 AM', days: 'Tue/Thu', room: 'MATH 101', color: '#059669', status: 'attended', email: 'chen@university.edu' },
    { id: 3, name: 'Intro to Psychology', code: 'PSY 301', prof: 'Dr. Martinez', time: '1:00 PM', days: 'Mon/Wed', room: 'HUM 305', color: '#7c3aed', status: 'missed', email: 'martinez@university.edu' },
    { id: 4, name: 'Technical Writing', code: 'ENG 220', prof: 'Prof. Adams', time: '3:30 PM', days: 'Tue/Thu', room: 'ENG 102', color: '#d97706', status: 'upcoming', email: 'adams@university.edu' },
    { id: 5, name: 'Data Structures', code: 'CS 301', prof: 'Dr. Park', time: '9:00 AM', days: 'Mon/Wed/Fri', room: 'CS 210', color: '#dc2626', status: 'attended', email: 'park@university.edu' },
  ],
  studyTips: [
    "The Pomodoro Technique — study for 25 minutes, then take a 5-minute break. Repeat 4 times, then take a longer break.",
    "Active recall beats passive reading. Quiz yourself instead of re-reading your notes.",
    "Spaced repetition is the most effective way to retain information long-term.",
    "Teaching a concept to someone else is one of the best ways to solidify your own understanding.",
    "Get 7–9 hours of sleep before exams. Sleep consolidates memory far more than late-night cramming.",
    "Start with the hardest tasks when your energy is highest — usually in the morning.",
  ],
  attendanceHistory: [
    { date: 'Apr 9', classId: 1, attended: true, topics: 'AES Encryption, Key Exchange Protocols', notes: 'Key exchange uses RSA for initial setup, then symmetric for speed.' },
    { date: 'Apr 8', classId: 2, attended: true, topics: 'Integration by Parts, U-Substitution Review', notes: '' },
    { date: 'Apr 7', classId: 3, attended: false, reason: 'Sick — doctor visit', topics: '', notes: '' },
    { date: 'Apr 4', classId: 1, attended: true, topics: 'Network Protocols, OSI Model', notes: '' },
    { date: 'Apr 3', classId: 5, attended: true, topics: 'Binary Trees, Tree Traversal', notes: '' },
    { date: 'Apr 2', classId: 4, attended: false, reason: 'Family emergency', topics: '', notes: '' },
    { date: 'Apr 1', classId: 2, attended: true, topics: 'Taylor Series', notes: '' },
  ],
  groups: [
    {
      id: 1, name: 'Cybersecurity Study Group', emoji: '🔐', color: '#eef2ff',
      members: ['Kiran', 'Alex', 'John', 'You'], topic: 'CIS 410',
      messages: [
        { from: 'Kiran', text: "Hey team! Did anyone finish reading Chapter 5 on encryption?", time: '9:15 AM', isMe: false },
        { from: 'Alex', text: "Yes! The AES section was tricky. Want me to share my notes?", time: '9:18 AM', isMe: false },
        { from: 'John', text: "Please do! I had trouble with the key generation part.", time: '9:20 AM', isMe: false },
        { from: 'Kiran', text: "Same. Let's do a study session Thursday at 4pm in the library?", time: '9:22 AM', isMe: false },
        { from: 'You', text: "I'm in! I'll bring my notes too. Should we use Zoom as backup?", time: '9:45 AM', isMe: true },
        { from: 'Alex', text: "Good idea. I'll create the Zoom link and share it here.", time: '9:47 AM', isMe: false },
      ]
    },
    {
      id: 2, name: 'Calc II Review', emoji: '📐', color: '#ecfdf5',
      members: ['Sarah', 'Mike', 'You'], topic: 'MATH 202',
      messages: [
        { from: 'Sarah', text: "Does anyone have the integration by parts formula sheet?", time: '8:30 AM', isMe: false },
        { from: 'Mike', text: "Yeah I'll upload it in a bit", time: '8:35 AM', isMe: false },
        { from: 'You', text: "I also found a great YouTube playlist on integration techniques!", time: '8:50 AM', isMe: true },
      ]
    },
    {
      id: 3, name: 'Psych Research Group', emoji: '🧠', color: '#f5f3ff',
      members: ['Emma', 'Liam', 'You'], topic: 'PSY 301',
      messages: [
        { from: 'Emma', text: "Our research proposal is due this Friday!", time: 'Yesterday', isMe: false },
        { from: 'Liam', text: "I started the literature review section. Want to split it up?", time: 'Yesterday', isMe: false },
      ]
    },
  ],
};

// Expose globally
window.Store = Store;
window.openModal = openModal;
window.closeModal = closeModal;
window.formatTime = formatTime;
window.el = el;
