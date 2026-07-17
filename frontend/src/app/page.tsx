"use client";

import { useState, useRef, useEffect } from "react";
import { uploadDocument, askQuestion, Source } from "@/lib/api";

interface Message {
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
}

interface Doc {
  filename: string;
  numChunks: number;
}

function SignalTrace({ active }: { active: boolean }) {
  return (
    <svg width="100%" height="20" viewBox="0 0 400 20" preserveAspectRatio="none">
      <path
        d="M0,10 L60,10 L75,3 L90,17 L105,3 L120,17 L135,10 L400,10"
        fill="none"
        stroke="var(--signal)"
        strokeWidth="1.5"
        className={`signal-line ${active ? "" : "idle"}`}
      />
    </svg>
  );
}

export default function Home() {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [uploading, setUploading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, asking]);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const result = await uploadDocument(file);
      setDocs((prev) => [...prev, { filename: result.filename, numChunks: result.num_chunks }]);
    } catch {
      alert("Upload failed. Is the backend running?");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleAsk = async () => {
    if (!question.trim() || asking) return;
    const q = question;
    setMessages((prev) => [...prev, { role: "user", content: q }]);
    setQuestion("");
    setAsking(true);

    try {
      const result = await askQuestion(q);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: result.answer, sources: result.sources },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Something went wrong reaching the backend." },
      ]);
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="h-screen w-screen flex overflow-hidden" style={{ background: "var(--ink)" }}>
      {/* Sidebar */}
      <aside className="w-[300px] shrink-0 border-r flex flex-col" style={{ borderColor: "var(--line)" }}>
        <div className="px-6 py-6 border-b" style={{ borderColor: "var(--line)" }}>
          <div className="flex items-center gap-2">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ background: "var(--signal)", boxShadow: "0 0 8px var(--signal)" }}
            />
            <h1 className="font-display text-xl font-semibold tracking-tight" style={{ color: "var(--text)" }}>
              Cortex
            </h1>
          </div>
          <p className="text-xs mt-2 leading-relaxed" style={{ color: "var(--muted)" }}>
            Ask questions about your documents. Every answer is traced back to its source.
          </p>
        </div>

        <div className="px-6 py-5">
          <label
            htmlFor="upload"
            className="block w-full text-center text-sm font-medium rounded-lg py-2.5 cursor-pointer transition-colors"
            style={{
              background: uploading ? "var(--surface)" : "var(--signal)",
              color: uploading ? "var(--muted)" : "#0a0c10",
            }}
          >
            {uploading ? "Indexing…" : "Upload PDF"}
          </label>
          <input id="upload" type="file" accept="application/pdf" onChange={handleFileSelect} className="hidden" />
        </div>

        <div className="flex-1 overflow-y-auto px-6 pb-6 flex flex-col gap-2">
          {docs.length === 0 && (
            <p className="text-xs" style={{ color: "var(--muted)" }}>
              No documents indexed yet.
            </p>
          )}
          {docs.map((doc, i) => (
            <div
              key={i}
              className="rounded-lg px-3 py-2.5 border"
              style={{ background: "var(--surface)", borderColor: "var(--line)" }}
            >
              <p className="text-sm truncate" style={{ color: "var(--text)" }}>
                {doc.filename}
              </p>
              <p className="font-mono text-[11px] mt-0.5" style={{ color: "var(--muted)" }}>
                {doc.numChunks} chunks
              </p>
            </div>
          ))}
        </div>

        <div className="px-6 py-4 border-t text-[11px] font-mono" style={{ borderColor: "var(--line)", color: "var(--muted)" }}>
          local inference · zero cost
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 flex flex-col min-w-0">
        <div className="px-8 pt-6 pb-2">
          <SignalTrace active={asking} />
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto px-8 py-4">
          <div className="max-w-3xl mx-auto flex flex-col gap-5">
            {messages.length === 0 && (
              <div className="pt-20 text-center">
                <p className="font-display text-lg" style={{ color: "var(--muted)" }}>
                  Upload a document, then ask it anything.
                </p>
              </div>
            )}

            {messages.map((msg, i) => (
              <div key={i} className={`msg-in ${msg.role === "user" ? "self-end max-w-[75%]" : "max-w-[85%]"}`}>
                {msg.role === "user" ? (
                  <div
                    className="rounded-xl rounded-br-sm px-4 py-2.5 text-sm"
                    style={{ background: "var(--signal)", color: "#0a0c10" }}
                  >
                    {msg.content}
                  </div>
                ) : (
                  <div className="pl-4 border-l-2" style={{ borderColor: "var(--signal)" }}>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap" style={{ color: "var(--text)" }}>
                      {msg.content}
                    </p>
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {msg.sources.map((source, j) => (
                          <details key={j} className="group">
                            <summary
                              className="font-mono text-[11px] px-2 py-1 rounded cursor-pointer list-none border"
                              style={{ background: "var(--surface)", borderColor: "var(--line)", color: "var(--ember)" }}
                            >
                              [{j + 1}] {source.filename}:{source.chunk_index}
                            </summary>
                            <p
                              className="font-mono text-[11px] mt-1.5 p-2.5 rounded whitespace-pre-wrap max-w-md"
                              style={{ background: "var(--surface)", color: "var(--muted)" }}
                            >
                              {source.text}
                            </p>
                          </details>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}

            {asking && (
              <div className="pl-4 border-l-2" style={{ borderColor: "var(--signal)" }}>
                <p className="text-sm font-mono" style={{ color: "var(--muted)" }}>
                  retrieving…
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="px-8 py-6 border-t" style={{ borderColor: "var(--line)" }}>
          <div className="max-w-3xl mx-auto flex gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAsk()}
              placeholder="Ask something about your document…"
              className="flex-1 rounded-lg px-4 py-3 text-sm outline-none border focus:ring-1"
              style={{ background: "var(--surface)", borderColor: "var(--line)", color: "var(--text)" }}
            />
            <button
              onClick={handleAsk}
              disabled={asking || !question.trim()}
              className="px-5 rounded-lg text-sm font-medium transition-opacity disabled:opacity-40"
              style={{ background: "var(--signal)", color: "#0a0c10" }}
            >
              Ask
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}