// ─── AI Chat JS with Gemini API ───────────────────────────────────────────────
(function () {
  const API_KEY = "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";

  let chatHistory = []; // [{role: "user"|"model", text: ""}]
  let uploadedFile = null;
  let isLoading = false;
  let sessions = JSON.parse(localStorage.getItem("studysync_sessions") || "[]");
  let currentSessionId = null;

  const messagesEl = document.getElementById("chatMessages");
  const inputEl = document.getElementById("chatInput");
  const sendBtn = document.getElementById("sendBtn");
  const fileBadgeArea = document.getElementById("fileBadgeArea");
  const contextLabel = document.getElementById("contextLabel");
  const historyList = document.getElementById("historyList");

  // =========================
  // Quick prompts
  // =========================
  const quickPrompts = [
    "Quiz me on Chapter 3",
    "Ask me 5 multiple choice questions",
    "Explain this concept simply",
    "Summarize key points",
    "Give me practice problems",
    "What topics should I study?",
  ];

  const qpContainer = document.getElementById("quickPrompts");
  quickPrompts.forEach((p) => {
    const btn = document.createElement("button");
    btn.className = "qprompt";
    btn.textContent = p;
    btn.addEventListener("click", () => {
      inputEl.value = p;
      inputEl.focus();
    });
    qpContainer.appendChild(btn);
  });

  // =========================
  // File upload
  // =========================
  function handleFileUpload(fileType) {
    return function (e) {
      const file = e.target.files[0];
      if (!file) return;
      uploadedFile = { name: file.name, type: fileType };
      renderFileBadge();
      contextLabel.textContent = `📎 ${fileType}: ${file.name}`;
      contextLabel.className = "badge badge-green";
      setTimeout(() => {
        addMessage(
          "ai",
          `📎 I've loaded your ${fileType}: **${file.name}**\n\nWhat would you like to study first?`
        );
      }, 400);
    };
  }

  document
    .getElementById("syllabusInput")
    .addEventListener("change", handleFileUpload("Syllabus"));

  document
    .getElementById("notesInput")
    .addEventListener("change", handleFileUpload("Notes"));

  function renderFileBadge() {
    if (!uploadedFile) {
      fileBadgeArea.innerHTML = "";
      return;
    }
    fileBadgeArea.innerHTML = `
      <div class="file-badge">
        <span>${uploadedFile.type === "Syllabus" ? "📄" : "📝"}</span>
        <span>${uploadedFile.type}: ${uploadedFile.name}</span>
        <span style="cursor:pointer;" id="removeFile">✕</span>
      </div>
    `;
    document.getElementById("removeFile").onclick = function () {
      uploadedFile = null;
      renderFileBadge();
      contextLabel.textContent = "No file uploaded";
      contextLabel.className = "badge badge-blue";
    };
  }

  // =========================
  // Message rendering
  // =========================
  function addMessage(role, text, isTyping = false) {
    const row = document.createElement("div");
    row.className = `msg-row ${role === "user" ? "user" : ""}`;

    const avatar = document.createElement("div");
    avatar.className = `msg-avatar ${role}`;
    avatar.textContent = role === "ai" ? "🤖" : "JS";

    const content = document.createElement("div");
    content.className = "msg-content";

    const bubble = document.createElement("div");
    bubble.className = `msg-bubble ${role}`;

    if (isTyping) {
      bubble.innerHTML = `
        <div class="typing-dots">
          <div class="typing-dot"></div>
          <div class="typing-dot"></div>
          <div class="typing-dot"></div>
        </div>
      `;
    } else {
      bubble.innerHTML = formatMessage(text);
    }

    content.appendChild(bubble);
    row.appendChild(avatar);
    row.appendChild(content);
    messagesEl.appendChild(row);
    messagesEl.scrollTop = messagesEl.scrollHeight;

    return row;
  }

  function formatMessage(text) {
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.*?)\*/g, "<em>$1</em>")
      .replace(/\n/g, "<br/>");
  }

  // =========================
  // Groq API — multi-turn
  // =========================
  async function askGroq(userMessage) {
    let systemText =
      "You are StudySync AI, a helpful and encouraging study assistant for college students. Keep answers clear, structured, and study-focused.";
    if (uploadedFile) {
      systemText += ` The student has uploaded a ${uploadedFile.type} called "${uploadedFile.name}". Reference it where relevant.`;
    }

    // Build messages: system prompt + full conversation history + new message
    const messages = [
      { role: "system", content: systemText },
      ...chatHistory.map((msg) => ({ role: msg.role, content: msg.text })),
      { role: "user", content: userMessage },
    ];

    try {
      const response = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${API_KEY}`,
          },
          body: JSON.stringify({
            model: "llama-3.3-70b-versatile",
            messages,
          }),
        }
      );

      const data = await response.json();

      if (data.error) {
        console.error("Groq error:", data.error);
        return `⚠️ API Error: ${data.error.message}`;
      }

      if (!data.choices || !data.choices[0]) {
        return "No response received. Please try again.";
      }

      return data.choices[0].message.content;
    } catch (error) {
      console.error("Groq Error:", error);
      return "Error connecting to Groq API. Please check your connection.";
    }
  }

  // =========================
  // Session / History
  // =========================
  function saveSession() {
    if (chatHistory.length === 0) return;

    const firstUserMsg = chatHistory.find((m) => m.role === "user");
    const title = firstUserMsg
      ? firstUserMsg.text.slice(0, 40) + (firstUserMsg.text.length > 40 ? "…" : "")
      : "New Chat";
    const dateStr = new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });

    if (currentSessionId) {
      const idx = sessions.findIndex((s) => s.id === currentSessionId);
      if (idx > -1) {
        sessions[idx] = { ...sessions[idx], title, history: [...chatHistory] };
      }
    } else {
      currentSessionId = Date.now();
      sessions.unshift({
        id: currentSessionId,
        title,
        date: dateStr,
        history: [...chatHistory],
      });
      if (sessions.length > 20) sessions.pop();
    }

    localStorage.setItem("studysync_sessions", JSON.stringify(sessions));
    renderHistory();
  }

  function renderHistory() {
    historyList.innerHTML = "";
    if (sessions.length === 0) {
      historyList.innerHTML =
        '<div style="padding:16px;font-size:12px;color:var(--text-3);text-align:center">No sessions yet</div>';
      return;
    }
    sessions.forEach((session) => {
      const item = document.createElement("div");
      item.className =
        "history-item" + (session.id === currentSessionId ? " active" : "");
      item.innerHTML = `<div class="history-title">${session.title}</div><div class="history-date">${session.date}</div>`;
      item.addEventListener("click", () => loadSession(session.id));
      historyList.appendChild(item);
    });
  }

  function loadSession(sessionId) {
    const session = sessions.find((s) => s.id === sessionId);
    if (!session) return;

    currentSessionId = sessionId;
    chatHistory = [...session.history];

    messagesEl.innerHTML = "";
    chatHistory.forEach((msg) => {
      addMessage(msg.role === "user" ? "user" : "ai", msg.text);
    });

    renderHistory();
  }

  function startNewChat() {
    currentSessionId = null;
    chatHistory = [];
    uploadedFile = null;
    renderFileBadge();
    contextLabel.textContent = "No file uploaded";
    contextLabel.className = "badge badge-blue";
    messagesEl.innerHTML = "";
    addMessage(
      "ai",
      `Hi Jordan 👋\n\nI'm your AI study assistant.\n\nUpload notes or ask any study question to get started.`
    );
    renderHistory();
  }

  // =========================
  // Send message
  // =========================
  async function sendMessage() {
    const text = inputEl.value.trim();
    if (!text || isLoading) return;

    isLoading = true;
    sendBtn.disabled = true;
    sendBtn.textContent = "...";
    inputEl.value = "";
    inputEl.style.height = "auto";

    addMessage("user", text);
    const typingRow = addMessage("ai", "", true);

    const response = await askGroq(text);

    typingRow.remove();
    addMessage("ai", response);

    // Save to history (role: "model" is required by Gemini API)
    chatHistory.push({ role: "user", text });
    chatHistory.push({ role: "assistant", text: response });

    saveSession();

    isLoading = false;
    sendBtn.disabled = false;
    sendBtn.textContent = "Send ↗";
  }

  // =========================
  // Event listeners
  // =========================
  sendBtn.addEventListener("click", sendMessage);

  inputEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });

  // Auto-resize textarea
  inputEl.addEventListener("input", () => {
    inputEl.style.height = "auto";
    inputEl.style.height = Math.min(inputEl.scrollHeight, 130) + "px";
  });

  document.getElementById("newChatBtn").addEventListener("click", startNewChat);

  // =========================
  // Init
  // =========================
  renderHistory();
  addMessage(
    "ai",
    `Hi Jordan 👋\n\nI'm your AI study assistant.\n\nUpload notes or ask any study question to get started.`
  );
})();
