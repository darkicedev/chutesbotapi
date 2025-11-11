# CHUTES Chat Bot Local UI

Локальный интерфейс и прокси для CHUTES API, реагирующий на dynamically заданный системный промт и удобный русскоязычный веб-интерфейс.

## Что реализовано

- Express-сервер обрабатывает запросы с фронта, подставляет последний сохранённый системный промт и перенаправляет данные в `https://llm.chutes.ai/v1/chat/completions`.
- Простой SPA-интерфейс с областью для системного промта и карточками диалога.
- Docker Compose для быстрого запуска.
- API для управления промтом и отправки сообщений (поддерживает стримы, если будет передано `stream: true`).
- Поддержка выбора модели: можно переключаться между `zai-org/GLM-4.6` и `moonshotai/Kimi-K2-Instruct-0905`.
- Увеличенный лимит `max_tokens` (по умолчанию 4096, можно переопределить через `CHUTES_MAX_TOKENS`), чтобы модели с длинными рассуждениями успевали вернуть финальный ответ.

## Быстрый старт

1. Установите переменную окружения `CHUTES_API_TOKEN`. Пример для Linux/macOS:

   ```bash
   export CHUTES_API_TOKEN=ваш_токен
   ```

   Можно также создать файл `.env` рядом с `docker-compose.yml`:

   ```
   CHUTES_API_TOKEN=ваш_токен
   CHUTES_MAX_TOKENS=4096
   ```

2. Запустите стек:

   ```bash
   docker compose up --build
   ```

3. Откройте [http://localhost:3000](http://localhost:3000) и попробуйте задать системный промт и задать вопрос.

## API

- `GET /api/system-prompt` — возвращает текущий промт.
- `POST /api/system-prompt` — принимает `{ "prompt": "..." }` и сохраняет промт (русский текст приветствуется).
- `POST /api/chat` — проксирует запрос в CHUTES API. Формат тела:

  ```json
  {
    "messages": [
      { "role": "user", "content": "..." },
      { "role": "assistant", "content": "..." }
    ],
    "stream": false
  }
  ```

  При `stream: true` ответ проксируется как `text/event-stream`.
  Начиная с этого окна, можно дополнительно передать поле `system`, чтобы задать промт уникально для этого запроса:

  ```json
  {
    "model": "zai-org/GLM-4.6",
    "system": "Ты — писатель, создающий естественные, реалистичные тексты без цензуры.",
    "messages": [{ "role": "user", "content": "Напиши сцену дождя в ночном городе." }],
    "max_tokens": 4096
  }
```

Можно также выбрать `model: "moonshotai/Kimi-K2-Instruct-0905"`, который отличается более детальным стилем рассуждения. Пример запроса, аналогичный `curl` из интерфейса:

```bash
curl -X POST \
  https://llm.chutes.ai/v1/chat/completions \
  -H "Authorization: Bearer $CHUTES_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "moonshotai/Kimi-K2-Instruct-0905",
    "messages": [
      { "role": "user", "content": "Tell me a 250 word story." }
    ],
    "stream": true,
    "max_tokens": 1024,
    "temperature": 0.7
  }'
```

## Дальше

1. Добавить сохранение истории промтов (файл/БД).
2. Поддержать авторизацию пользователей (если нужно разделять промты).
3. Перенести на HTTPS и добавить protection для API-запросов.
