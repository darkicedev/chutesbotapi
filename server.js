const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const DEFAULT_MAX_TOKENS = Number(process.env.CHUTES_MAX_TOKENS) || 4096;

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

let systemPrompt = "Ты внимательный и доброжелательный помощник, который говорит по-русски.";

app.get("/api/system-prompt", (req, res) => {
  res.json({ prompt: systemPrompt });
});

app.post("/api/system-prompt", (req, res) => {
  const { prompt } = req.body;
  if (!prompt || typeof prompt !== "string") {
    return res.status(400).json({ error: "Нужно указать текст sys-промта." });
  }
  systemPrompt = prompt.trim();
  res.json({ prompt: systemPrompt });
});

app.post("/api/chat", async (req, res) => {
  const token = process.env.CHUTES_API_TOKEN;
  if (!token) {
    return res.status(500).json({
      error: "CHUTES_API_TOKEN не установлен. Установите переменную окружения.",
    });
  }

  const {
    messages = [],
    model = "zai-org/GLM-4.6",
    max_tokens = DEFAULT_MAX_TOKENS,
    temperature = 0.7,
    stream = false,
    system,
  } = req.body || {};

  if (!Array.isArray(messages)) {
    return res.status(400).json({ error: "Нужно прислать массив сообщений." });
  }

  const hasCustomSystem = typeof system === "string" && system.trim();
  const systemContent = hasCustomSystem ? system.trim() : systemPrompt;

  const payload = {
    model,
    messages: hasCustomSystem
      ? messages
      : [{ role: "system", content: systemContent }, ...messages],
    max_tokens,
    temperature,
    stream,
    system: systemContent,
  };

  try {
    const response = await fetch("https://llm.chutes.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const text = await response.text();
      return res.status(response.status).send(text);
    }

    if (stream) {
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");
      response.body.pipe(res);
    } else {
      const data = await response.json();
      const normalizedChoices = (data.choices || []).map((choice) => {
        if (choice?.message) {
          const content =
            choice.message.content ||
            choice.message.reasoning_content ||
            choice.content ||
            choice.text;
          if (content) {
            return {
              ...choice,
              message: {
                ...choice.message,
                content,
              },
            };
          }
        }
        return choice;
      });

      res.json({ ...data, choices: normalizedChoices });
    }
  } catch (error) {
    console.error("Ошибка при вызове CHUTES:", error);
    res.status(502).json({ error: "Проблема при обращении к CHUTES API." });
  }
});

app.get("/*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Сервер работает на http://localhost:${PORT}`);
});
