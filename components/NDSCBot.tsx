"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUp, ArrowUpRight, X } from "lucide-react";
import styles from "./NDSCBot.module.css";

const WORKER_URL =
  process.env.NEXT_PUBLIC_WORKER_URL ||
  "https://ndsc-ai-bot.foysalmahmud1627.workers.dev/chat";

type Msg = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = [
  "About NDSC?",
  "Departments of NDSC",
  "How to become a member?",
  "What is AUDRI?",
  "Current leadership and Developers?",
  "History of NDSC?",
  "Achievements?",
];

function parseMarkdown(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\n/g, "<br/>");
}

function ClubMark() {
  return (
    <svg className={styles.mark} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      {[0,120,240].map(angle => (
        <path key={angle} transform={`rotate(${angle} 24 24)`}
          d="M24 24C17 17 14 4.5 24 4.5S31 17 24 24Z"
          stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"/>
      ))}
      <circle cx="24" cy="24" r="3.5" fill="currentColor"/>
    </svg>
  );
}

export default function NDSCBot() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([
    { role: "assistant", content: "Welcome to Notre Dame Science Club. What would you like to know?" },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [msgs, loading, open]);

  useEffect(() => {
    if (open) inputRef.current?.focus({ preventScroll: true });
  }, [open]);

  const send = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading || streaming) return;
    if (inputRef.current) inputRef.current.style.height = "auto";

    const userMsg: Msg = { role: "user", content: trimmed };
    setMsgs((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    // Build history to send (last 10 messages + new user msg)
    const historyToSend = [...msgs, userMsg]
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content }));

    try {
      const res = await fetch(WORKER_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: historyToSend }),
      });

      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);

      const contentType = res.headers.get("content-type") || "";

      // SSE streaming path
      if (contentType.includes("text/event-stream")) {
        // Add empty assistant bubble to stream into
        setMsgs((prev) => [...prev, { role: "assistant", content: "" }]);
        setLoading(false);
        setStreaming(true);

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let fullText = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            const trimmedLine = line.trim();
            if (!trimmedLine || trimmedLine === "data: [DONE]") continue;
            if (trimmedLine.startsWith("data: ")) {
              try {
                const payload = JSON.parse(trimmedLine.slice(6));
                if (payload.token) {
                  fullText += payload.token;
                  setMsgs((prev) => {
                    const updated = [...prev];
                    updated[updated.length - 1] = {
                      role: "assistant",
                      content: fullText,
                    };
                    return updated;
                  });
                  await new Promise((r) => setTimeout(r, 18));
                }
              } catch (_) {}
            }
          }
        }

        setStreaming(false);

      // Fallback: plain JSON path (non-streaming models)
      } else {
        const data = await res.json();
        const reply = data.reply || data.content || "Sorry, no response received.";
        setMsgs((prev) => [...prev, { role: "assistant", content: reply }]);
        setLoading(false);
      }

    } catch (_) {
      setMsgs((prev) => [
        ...prev,
        { role: "assistant", content: "Something went wrong. Please try again shortly." },
      ]);
      setLoading(false);
      setStreaming(false);
    }
  }, [loading, streaming, msgs]);

  const close = () => {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  };

  return (
    <div className={styles.dock} onKeyDown={e => {
      if (e.key === "Escape" && open) { e.preventDefault(); close(); }
    }}>
      <button type="button" className={styles.trigger} ref={trigger}
        aria-label={open ? "Close AI assistant" : "Open AI assistant"}
        aria-controls={open ? "ndsc-assistant" : undefined} aria-expanded={open}
        onClick={() => open ? close() : setOpen(true)}>
        {open ? <X size={22} aria-hidden="true" /> : <ClubMark />}
        {!open && <span aria-hidden="true">Ask NDSC</span>}
      </button>
      {open && (
        <section id="ndsc-assistant" className={styles.panel} role="dialog" aria-labelledby="ndsc-ai-title">
          <div className={styles.head}>
            <div className={styles.seal}><ClubMark /></div>
            <div>
              <div className={styles.label}>Notre Dame Science Club</div>
              <h2 id="ndsc-ai-title">NDSC <em>Assistant</em></h2>
            </div>
            <button type="button" aria-label="Close" onClick={close}><X size={18} /></button>
          </div>
          <div className={styles.scroll} ref={logRef}>
            <div role="log" aria-label="Conversation" aria-relevant="additions" aria-busy={streaming}>
              {msgs.map((msg, i) => msg.role === "user" ?
                <div key={i} className={styles.question}>{msg.content}</div> :
                <div key={i} className={styles.answer}>
                  <span dangerouslySetInnerHTML={{ __html: parseMarkdown(msg.content) }} />
                  {streaming && i === msgs.length - 1 && <i className={styles.cursor} />}
                </div>
              )}
              {loading && <div role="status" className={styles.typing}>Thinking<span>…</span></div>}
            </div>
            {msgs.length === 1 && !loading && (
              <div className={styles.prompts}>
                <div className={styles.label}>Suggested questions</div>
                {SUGGESTIONS.map(s => (
                  <button key={s} type="button" onClick={() => send(s)}>
                    {s}<ArrowUpRight size={14} aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className={styles.footer}>
            <div className={styles.compose}>
              <textarea ref={inputRef} value={input} rows={1} aria-label="Ask the NDSC assistant"
                placeholder="Ask about the club…"
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    send(input);
                  }
                }}
                onInput={e => {
                  const el = e.currentTarget;
                  el.style.height = "auto";
                  el.style.height = Math.min(el.scrollHeight, 96) + "px";
                }} />
              <button type="button" aria-label="Send message" onClick={() => send(input)}
                disabled={loading || streaming || !input.trim()}><ArrowUp size={20} /></button>
            </div>
            <p>AI assistant <span>· Enter to send · Shift + Enter for a new line</span></p>
          </div>
        </section>
      )}
    </div>
  );
}
