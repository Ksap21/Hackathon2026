// ─── AI Chat JS with Gemini API ───────────────────────────────────────────────
(function () {
  let chatHistory = [];
  let uploadedFile = null;
  let isLoading = false;

  const messagesEl = document.getElementById("chatMessages");
  const inputEl = document.getElementById("chatInput");
  const sendBtn = document.getElementById("sendBtn");
  const fileBadgeArea = document.getElementById("fileBadgeArea");
  const contextLabel = document.getElementById("contextLabel");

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

      uploadedFile = {
        name: file.name,
        type: fileType,
      };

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
      .replace(/\n/g, "<br/>");
  }

  // =========================
  // Gemini API function
  // =========================
  async function askGemini(userMessage) {
    const API_KEY = "AIzaSyD-4xfol8IUrCs8NJAS-puyGTQQDIvuMPw";

    let context = userMessage;

    if (uploadedFile) {
      context = `
Student uploaded ${uploadedFile.type}: ${uploadedFile.name}

Question:
${userMessage}

Please answer as a helpful study assistant.
      `;
    }

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${API_KEY}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [{ text: context }],
              },
            ],
          }),
        }
      );

      const data = await response.json();

      console.log("Gemini response:", data);

      if (!data.candidates) {
        return "No response from Gemini.";
      }

      return data.candidates[0].content.parts[0].text;
    } catch (error) {
      console.error("Gemini Error:", error);
      return "Error connecting to Gemini API.";
    }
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

    addMessage("user", text);

    const typingRow = addMessage("ai", "", true);

    const response = await askGemini(text);

    typingRow.remove();

    addMessage("ai", response);

    chatHistory.push({
      role: "user",
      content: text,
    });

    chatHistory.push({
      role: "assistant",
      content: response,
    });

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

  // =========================
  // Welcome message
  // =========================
  addMessage(
    "ai",
    `Hi Jordan 👋\n\nI'm your AI study assistant.\n\nUpload notes or ask any study question to get started.`
  );
})();
