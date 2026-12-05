const json = (body, status = 200) => Response.json(body, { status });

export async function onRequestPost({ request, env }) {
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey) {
    return json({ error: "Gemini API не настроен. Добавьте ключ в настройках Cloudflare." }, 503);
  }

  let body;
  try { body = await request.json(); } catch { body = {}; }
  const messages = body?.messages;
  if (!Array.isArray(messages) || messages.length === 0) {
    return json({ error: "Сообщение не найдено." }, 400);
  }

  const contents = messages.slice(-30).map((item) => ({
    role: item.role === "assistant" ? "model" : "user",
    parts: [{ text: String(item.text || "").slice(0, 12000) }]
  })).filter((item) => item.parts[0].text.trim());

  if (!contents.length || contents[contents.length - 1].role !== "user") {
    return json({ error: "Последнее сообщение должно быть от пользователя." }, 400);
  }

  const model = env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: "Ты FLAMI AI — полезный, точный и дружелюбный ИИ-помощник. Отвечай естественно, на языке пользователя. Не выдумывай факты. Если не уверен, скажи об этом." }]
        },
        contents,
        generationConfig: { temperature: 0.8, maxOutputTokens: 4096 }
      })
    });

    const data = await response.json();
    if (!response.ok) {
      return json({ error: data?.error?.message || `Gemini API вернул ошибку (${response.status}).` }, response.status);
    }

    const answer = data?.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || "").join("").trim();
    if (!answer) {
      return json({ error: "Модель не вернула текстовый ответ. Попробуйте ещё раз." }, 502);
    }
    return json({ answer, model });
  } catch (e) {
    return json({ error: "Не удалось связаться с Gemini." }, 502);
  }
}
