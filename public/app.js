const promptForm = document.getElementById("promptForm");
const promptInput = document.getElementById("promptInput");
const currentPromptEl = document.getElementById("currentPrompt");
const statusText = document.getElementById("statusText");

const chatForm = document.getElementById("chatForm");
const userMessage = document.getElementById("userMessage");
const messagesEl = document.getElementById("messages");
const modelSelect = document.getElementById("modelSelect");

const conversation = [];

const escapeHTML = (str) =>
  str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const renderMessages = () => {
  messagesEl.innerHTML = "";
  conversation.forEach(({ role, content }) => {
    const card = document.createElement("div");
    card.className = `message ${role}`;
    card.innerHTML = `
      <div class="role">${role === "assistant" ? "Бот" : "Вы"}</div>
      <p>${escapeHTML(content)}</p>
    `;
    messagesEl.appendChild(card);
  });
  messagesEl.scrollTop = messagesEl.scrollHeight;
};

const showStatus = (text) => {
  statusText.textContent = text || "";
};

const loadSystemPrompt = async () => {
  try {
    const response = await fetch("/api/system-prompt");
    if (!response.ok) {
      throw new Error("Не удалось загрузить промпт");
    }
    const data = await response.json();
    promptInput.value = data.prompt;
    currentPromptEl.textContent = data.prompt;
  } catch (error) {
    console.error(error);
    showStatus("Ошибка загрузки системного промпта.");
  }
};

const refreshSystemPrompt = () => {
  currentPromptEl.textContent = promptInput.value.trim() || "Не задано";
};

promptForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const promptValue = promptInput.value.trim();
  if (!promptValue) {
    showStatus("Введите текст промпта перед сохранением.");
    return;
  }

  try {
    showStatus("Сохраняю промт…");
    const response = await fetch("/api/system-prompt", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prompt: promptValue }),
    });
    if (!response.ok) {
      throw new Error("Не удалось сохранить промт.");
    }
    const data = await response.json();
    currentPromptEl.textContent = data.prompt;
    showStatus("Промт обновлён.");
  } catch (error) {
    console.error(error);
    showStatus("Не удалось сохранить промт.");
  }
});

chatForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = userMessage.value.trim();
  if (!text) {
    return;
  }

  conversation.push({ role: "user", content: text });
  renderMessages();
  userMessage.value = "";
  showStatus("Ждём ответ ботa…");

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: modelSelect?.value,
        messages: conversation,
        stream: false,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || "Ошибка API.");
    }

    const data = await response.json();
    console.log("CHUTES ответ:", data);
    const assistantMessage =
      data?.choices?.[0]?.message?.content?.trim() ||
      data?.choices?.[0]?.message?.reasoning_content?.trim() ||
      data?.choices?.[0]?.content?.trim() ||
      data?.choices?.[0]?.content?.[0]?.text?.trim() ||
      data?.choices?.[0]?.text?.trim();
    if (assistantMessage) {
      conversation.push({ role: "assistant", content: assistantMessage });
      renderMessages();
      showStatus("");
    } else {
      throw new Error("Ответ от модели пустой.");
    }
  } catch (error) {
    console.error(error);
    showStatus("Не получилось получить ответ. Попробуйте снова.");
  }
});

loadSystemPrompt();
