# StudySync — Student Study Platform

A modern, full-featured student study support web application.

## 🚀 How to Open

### Option 1: Direct (no server needed)
Just double-click `index.html` in the `studysync` folder — it opens directly in any browser.

### Option 2: Local server (recommended for best experience)
If you have Node.js installed:
```bash
cd studysync
npx serve .
# Open http://localhost:3000
```

Or with Python:
```bash
cd studysync
python3 -m http.server 8080
# Open http://localhost:8080
```

## 📁 Project Structure

```
studysync/
├── index.html              ← Dashboard (main page)
├── pages/
│   ├── chat.html           ← AI Study Assistant
│   ├── attendance.html     ← Attendance Tracker
│   └── groups.html         ← Study Groups
├── css/
│   ├── main.css            ← Design system & shared styles
│   ├── dashboard.css       ← Dashboard styles
│   ├── chat.css            ← Chat page styles
│   └── pages.css           ← Attendance & Groups styles
├── js/
│   ├── main.js             ← Shared state, utilities, Store
│   ├── dashboard.js        ← Dashboard logic
│   ├── chat.js             ← AI chat logic
│   ├── attendance.js       ← Attendance & check-in logic
│   └── groups.js           ← Study groups & messaging
└── README.md
```

## ✨ Features

### Dashboard
- Welcome banner with GPA ring indicator
- Stats: attendance rate, active classes, study groups, AI sessions
- Class list with status badges (attended/upcoming/missed)
- Today's schedule, quick actions, daily study tip

### AI Study Assistant (chat.html)
- Chat interface with message history sidebar
- File upload (syllabus + notes)
- Quick prompts: quiz mode, explain mode, summarize, practice problems
- AI response engine (ready to connect to Anthropic API)
- Typing indicator, auto-resize input

### Attendance Tracker (attendance.html)
- Daily check-in flow: attended → log notes/topics/takeaways
- Missed class → email professor / office hours / ask classmates / log reason
- Email modal with pre-filled professor email (opens mail client)
- Attendance history table with export to CSV
- Attendance rate ring chart

### Study Groups (groups.html)
- Group chat with real-time messaging (simulated replies)
- Create new groups with member invites
- Group search/filter
- File sharing button, emoji support

## 🔌 Connecting to Real AI (Anthropic API)

In `js/chat.js`, replace the `getAIResponse()` function with:

```javascript
async function getAIResponse(userMsg) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': 'YOUR_API_KEY',
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      system: 'You are a helpful study assistant for college students...',
      messages: chatHistory
    })
  });
  const data = await response.json();
  return data.content[0].text;
}
```

## 🗺️ Roadmap (Coming Soon)
- Study Planner (calendar view)
- Flashcard deck creator
- Quiz analytics & score tracking
- Assignment tracker with deadlines
- AI note summarizer
- Professor communication hub
- Push notifications / reminders
- Mobile app (React Native)

## 🛠️ Tech Stack (MVP)
- **Frontend**: Vanilla HTML, CSS, JavaScript
- **Fonts**: Sora + Playfair Display (Google Fonts)
- **State**: In-memory JS store (ready to swap for localStorage or API)
- **No build tools required** — open and run immediately

## 🚀 Upgrading to React/Next.js
The component structure maps directly to React:
- `js/main.js Store` → React Context or Zustand store
- Each page → Next.js route
- Each render function → React component
- `el()` calls → JSX
