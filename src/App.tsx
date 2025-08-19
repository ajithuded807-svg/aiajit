import { useEffect, useRef, useState } from "react";
import { sendChat, type ChatMessage } from "./lib/api";

// All working free models
const FREE_MODELS = [
  { id: "qwen/qwen-2.5-72b-instruct:free", label: "Qwen2.5 72B (free)" },
  { id: "qwen/qwq-32b:free", label: "QwQ 32B (free)" },
  { id: "moonshotai/kimi-dev-72b:free", label: "Kimi Dev 72B (free)" },
  { id: "openai/gpt-oss-120b-two:free", label: "GPT-OSS 120B Two (free)" },
  { id: "deepseek/deepseek-chat-v3-0324:free", label: "DeepSeek Chat V3 (free)" },
  { id: "deepseek/deepseek-r1:free", label: "DeepSeek R1 (free)" },
  { id: "meta-llama/llama-4-maverick:free", label: "Llama 4 Maverick (free)" },
  { id: "meta-llama/llama-4-scout:free", label: "Llama 4 Scout (free)" }
];

export default function App() {
  const [model, setModel] = useState(FREE_MODELS[0].id);
  const [activeModel, setActiveModel] = useState(FREE_MODELS[0].label);
  const [history, setHistory] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [typingContent, setTypingContent] = useState("");

  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [history, typingContent]);

  const starterPrompts = [
    "Suggest budget earphones under ₹1000 for study.",
    "Laptop for coding + light gaming under ₹50,000?",
    "Best phone for photography under ₹20,000?",
    "Backpack for 10th class + sports gear, under ₹1500."
  ];

  async function typeText(text: string) {
    setTypingContent("");
    for (let i = 0; i < text.length; i++) {
      setTypingContent(prev => prev + text[i]);
      await new Promise(res => setTimeout(res, 20));
    }
  }

  async function onSend(e?: React.FormEvent) {
    e?.preventDefault();
    const userText = input.trim();
    if (!userText || loading) return;

    setInput("");
    setHistory(h => [...h, { role: "user", content: userText }]);
    setLoading(true);

    let currentModelIndex = FREE_MODELS.findIndex(m => m.id === model);

    while (currentModelIndex < FREE_MODELS.length) {
      const tryModel = FREE_MODELS[currentModelIndex];
      setActiveModel(tryModel.label);

      try {
        const reply = await sendChat(userText, history, tryModel.id);
        await typeText(reply); // letter-by-letter typing
        setHistory(h => [...h, { role: "assistant", content: reply }]);
        setTypingContent("");
        setModel(tryModel.id);
        break;
      } catch (err: any) {
        if (
          err.message.includes("429") ||
          err.message.includes("rate limit") ||
          err.message.includes("404")
        ) {
          currentModelIndex++;
          if (currentModelIndex >= FREE_MODELS.length) {
            setHistory(h => [...h, { role: "assistant", content: "❗ All free models are busy or hit limits. Try again later." }]);
            setTypingContent("");
          }
        } else {
          setHistory(h => [...h, { role: "assistant", content: `❗ ${err.message}` }]);
          setTypingContent("");
          break;
        }
      }
    }

    setLoading(false);
  }

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: 16, fontFamily: "system-ui, Arial" }}>
      <h1 style={{ fontSize: 24, marginBottom: 4 }}>🛍 Student Shopping AI (Free)</h1>

      <div style={{ display: "flex", gap: 8, marginBottom: 4, alignItems: "center" }}>
        <label>Model:&nbsp;</label>
        <select value={model} onChange={e => setModel(e.target.value)}>
          {FREE_MODELS.map(m => (
            <option key={m.id} value={m.id}>{m.label}</option>
          ))}
        </select>
      </div>

      <p style={{ fontSize: 12, opacity: 0.7, marginBottom: 8 }}>
        Currently responding via: <b>{activeModel}</b>
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 8, marginBottom: 16 }}>
        {starterPrompts.map(p => (
          <button
            key={p}
            onClick={() => setInput(p)}
            style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #ddd", cursor: "pointer" }}
            title="Click to copy into the box below"
          >
            {p}
          </button>
        ))}
      </div>

      <div ref={listRef} style={{
        border: "1px solid #eee", borderRadius: 12, padding: 12,
        height: 420, overflow: "auto", background: "#fafafa"
      }}>
        {history.length === 0 && (
          <p style={{ opacity: 0.7 }}>
            Ask me what to buy! I’ll ask a few quick questions then give exact picks.
          </p>
        )}
        {history.map((m, i) => {
          const isAssistant = m.role === "assistant";
          return (
            <div key={i} style={{
              margin: "10px 0",
              display: "flex",
              justifyContent: m.role === "user" ? "flex-end" : "flex-start"
            }}>
              <div style={{
                maxWidth: "80%",
                background: m.role === "user" ? "#d1e8ff" : "#f4f4f4",
                border: "1px solid #e6e6e6",
                padding: "8px 10px",
                borderRadius: 10,
                color: "#111",
                whiteSpace: "pre-wrap"
              }}>
                <b>{m.role === "user" ? "You" : "Assistant"}</b>
                <div>{isAssistant && loading ? typingContent : m.content}</div>
              </div>
            </div>
          );
        })}
      </div>

      <form onSubmit={onSend} style={{ display: "flex", gap: 8, marginTop: 10 }}>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Type your question…"
          style={{ flex: 1, padding: "10px 12px", borderRadius: 10, border: "1px solid #ddd" }}
        />
        <button
          type="submit"
          disabled={loading}
          style={{ padding: "10px 14px", borderRadius: 10, border: "1px solid #333", background: "#111", color: "white" }}
        >
          Send
        </button>
      </form>

      <p style={{ fontSize: 12, opacity: 0.7, marginTop: 8 }}>
        Free models may have limits; the app automatically switches models if one is busy.
      </p>
    </div>
  );
}