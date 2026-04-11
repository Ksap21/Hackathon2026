// ─── AI Chat JS with Mistral API ──────────────────────────────────────────────
(function () {
  const API_KEY = "r8l6xNDINWTPPIifFOXNI4fKKoaZY0zm";

  // ── Document text extractors ─────────────────────────────────────────────────
  async function extractPDF(file) {
    const pdfjsLib = window["pdfjs-dist/build/pdf"];
    pdfjsLib.GlobalWorkerOptions.workerSrc =
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let text = "";
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      text += content.items.map((item) => item.str).join(" ") + "\n";
    }
    return text.trim();
  }

  async function extractDOCX(file) {
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    return result.value.trim();
  }

  async function extractFileText(file) {
    const name = file.name.toLowerCase();
    if (name.endsWith(".pdf")) return await extractPDF(file);
    if (name.endsWith(".docx") || name.endsWith(".doc")) return await extractDOCX(file);
    return await file.text();
  }

  // ── Syllabus → calendar ──────────────────────────────────────────────────────
  const CLASS_COLORS = ["#4f46e5","#059669","#7c3aed","#d97706","#dc2626","#0891b2","#be185d"];

  async function extractScheduleFromSyllabus(text) {
    const prompt =
      `Extract all recurring class schedule entries from this syllabus. ` +
      `Return ONLY a JSON array — no markdown, no explanation. ` +
      `Each object must have these keys: course, name, days, time, room, instructor, profEmail. ` +
      `profEmail is the professor's email address. Use empty string for any unknown field.\n\nSyllabus:\n${text.slice(0, 6000)}`;

    try {
      const res = await fetch("https://api.mistral.ai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${API_KEY}`,
        },
        body: JSON.stringify({
          model: "mistral-small-latest",
          messages: [{ role: "user", content: prompt }],
        }),
      });
      const data = await res.json();
      const raw = data.choices?.[0]?.message?.content || "[]";
      const match = raw.match(/\[[\s\S]*\]/);
      if (!match) return [];
      const events = JSON.parse(match[0]);
      return events.map((e, i) => ({ ...e, color: CLASS_COLORS[i % CLASS_COLORS.length] }));
    } catch (err) {
      console.error("Schedule extraction failed:", err);
      return [];
    }
  }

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
    return async function (e) {
      const file = e.target.files[0];
      if (!file) return;

      contextLabel.textContent = `⏳ Reading ${file.name}…`;
      contextLabel.className = "badge badge-blue";

      let content = "";
      try {
        content = await extractFileText(file);
      } catch (err) {
        console.error("File read error:", err);
      }

      uploadedFile = { name: file.name, type: fileType, content };
      renderFileBadge();
      contextLabel.textContent = `📎 ${fileType}: ${file.name}`;
      contextLabel.className = "badge badge-green";

      setTimeout(async () => {
        addMessage(
          "ai",
          `📎 I've read your ${fileType}: **${file.name}**\n\n${content ? "I can see the content — what would you like to study first?" : "I couldn't extract the text. Try a plain .txt file."}`
        );

        if (fileType === "Syllabus" && content) {
          addMessage("ai", "📅 Scanning syllabus for class schedule…");
          const events = await extractScheduleFromSyllabus(content);
          if (events.length > 0) {
            const existing = JSON.parse(localStorage.getItem("studysync_calendar") || "[]");
            localStorage.setItem("studysync_calendar", JSON.stringify([...existing, ...events]));
            addMessage(
              "ai",
              `✅ Found **${events.length}** class${events.length > 1 ? "es" : ""} and added to your Dashboard schedule!\n\n` +
              events.map((e) => `• **${e.course || e.name}** — ${e.days} ${e.time}${e.room ? ` · ${e.room}` : ""}`).join("\n")
            );
          } else {
            addMessage("ai", "⚠️ Couldn't find a clear schedule in the syllabus. You can still ask me questions about it!");
          }
        }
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
  // Mistral API — multi-turn
  // =========================
  async function askChatGPT(userMessage) {
    let systemText =
      "You are StudySync AI, a helpful and encouraging study assistant for college students. Keep answers clear, structured, and study-focused.";
    if (uploadedFile) {
      systemText += ` The student has uploaded a ${uploadedFile.type} called "${uploadedFile.name}".`;
      if (uploadedFile.content) {
        const MAX_CHARS = 8000;
        const excerpt = uploadedFile.content.slice(0, MAX_CHARS);
        const truncated = uploadedFile.content.length > MAX_CHARS ? "\n\n[Content truncated due to length]" : "";
        systemText += ` Here is the full content of the file:\n\n${excerpt}${truncated}`;
      }
    }

    // Build messages: system prompt + full conversation history + new message
    const messages = [
      { role: "system", content: systemText },
      ...chatHistory.map((msg) => ({
        role: msg.role === "assistant" ? "assistant" : "user",
        content: msg.text,
      })),
      { role: "user", content: userMessage },
    ];

    try {
      const response = await fetch("https://api.mistral.ai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${API_KEY}`,
        },
        body: JSON.stringify({
          model: "mistral-small-latest",
          messages,
        }),
      });

      const data = await response.json();

      if (data.error) {
        console.error("Mistral error:", data.error);
        return `⚠️ API Error: ${data.error.message}`;
      }

      return data.choices?.[0]?.message?.content || "No response received. Please try again.";
    } catch (error) {
      console.error("Mistral Error:", error);
      return "Error connecting to Mistral API. Please check your connection.";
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
      item.innerHTML = `
        <div style="flex:1;min-width:0">
          <div class="history-title">${session.title}</div>
          <div class="history-date">${session.date}</div>
        </div>
        <span class="history-delete" data-id="${session.id}" title="Delete">✕</span>
      `;
      item.addEventListener("click", (e) => {
        if (e.target.classList.contains("history-delete")) return;
        loadSession(session.id);
      });
      item.querySelector(".history-delete").addEventListener("click", (e) => {
        e.stopPropagation();
        deleteSession(session.id);
      });
      historyList.appendChild(item);
    });
  }

  function deleteSession(sessionId) {
    sessions = sessions.filter((s) => s.id !== sessionId);
    localStorage.setItem("studysync_sessions", JSON.stringify(sessions));
    if (currentSessionId === sessionId) {
      startNewChat();
    } else {
      renderHistory();
    }
  }

  function clearAllHistory() {
    if (!confirm("Delete all chat history? This cannot be undone.")) return;
    sessions = [];
    localStorage.removeItem("studysync_sessions");
    startNewChat();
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

    const response = await askChatGPT(text);

    typingRow.remove();
    addMessage("ai", response);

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
  document.getElementById("clearHistoryBtn").addEventListener("click", clearAllHistory);

  // =========================
  // Init
  // =========================
  renderHistory();
  addMessage(
    "ai",
    `Hi Jordan 👋\n\nI'm your AI study assistant.\n\nUpload notes or ask any study question to get started.`
  );
})();
