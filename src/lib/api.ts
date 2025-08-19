export type ChatRole = 'user' | 'assistant';
export type ChatMessage = { role: ChatRole; content: string };

export async function sendChat(
  userMessage: string,
  history: ChatMessage[],
  model: string
): Promise<string> {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userMessage, history, model })
  });

  if (!res.ok) {
    // Handle OpenRouter error codes nicely
    // 401 (bad key), 402 (insufficient credits), 403 (moderation), 429 (rate limit), 5xx (model down)
    const txt = await res.text();
    throw new Error(`API error ${res.status}: ${txt}`);
  }

  const data = await res.json();
  return data.reply as string;
}