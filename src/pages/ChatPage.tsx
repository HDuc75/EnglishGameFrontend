import { useEffect, useRef, useState } from "react";
import { chatAi, type ChatMessage } from "@/api/endpoints";

export function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", content: "Hi! Tell me what topic you want to practice today." },
  ]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);

  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function send() {
    const t = text.trim();
    if (!t || loading) return;

    const next: ChatMessage[] = [...messages, { role: "user", content: t }];
    setMessages(next);
    setText("");
    setLoading(true);

    try {
      const res = await chatAi({
        topic: "General",
        level: "A2",
        messages: next,
      });

      setMessages([...next, { role: "assistant", content: res.reply }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container">
      <h1 className="h1">AI Chat</h1>

      <div
        className="card"
        style={{
          height: 560,
          display: "flex",
          flexDirection: "column",
          gap: 12,
          padding: 14,
        }}
      >
        <div
          style={{
            flex: 1,
            overflow: "auto",
            display: "flex",
            flexDirection: "column",
            gap: 10,
            padding: 6,
          }}
        >
          {messages.map((m, i) => {
            const isUser = m.role === "user";
            return (
              <div
                key={i}
                style={{
                  display: "flex",
                  justifyContent: isUser ? "flex-end" : "flex-start",
                }}
              >
                <div
                  style={{
                    maxWidth: "72%",
                    padding: "10px 12px",
                    borderRadius: 14,
                    border: "1px solid var(--border)",
                    background: isUser ? "var(--accent-soft)" : "var(--surface)",
                    color: "var(--text)",
                    whiteSpace: "pre-wrap",
                    lineHeight: 1.35,
                  }}
                >
                  {m.content}
                </div>
              </div>
            );
          })}

          {loading && (
            <div style={{ display: "flex", justifyContent: "flex-start" }}>
              <div
                style={{
                  maxWidth: "72%",
                  padding: "10px 12px",
                  borderRadius: 14,
                  border: "1px solid var(--border)",
                  background: "var(--surface)",
                  color: "var(--muted)",
                }}
              >
                Đang trả lời…
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <input
            className="input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Nhập tin nhắn..."
            onKeyDown={(e) => {
              if (e.key === "Enter") send();
            }}
          />
          <button className="btn" onClick={send} disabled={loading || !text.trim()}>
            Send
          </button>
        </div>
      </div>
    </div>
  );
}