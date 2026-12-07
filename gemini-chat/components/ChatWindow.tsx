"use client";

import { useEffect, useRef, useState } from "react";
import { Message, Attachment } from "@/types";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import { stripMarkdown } from "@/lib/plainText";

const QUICK_PROMPTS = [
  { icon: "💻", label: "Explain Code",   prompt: "Explain this code snippet to me: " },
  { icon: "✍️", label: "Write an Email", prompt: "Write a professional email about: " },
  { icon: "📚", label: "Summarize Text", prompt: "Summarize the following text: " },
  { icon: "🎯", label: "Generate Ideas", prompt: "Generate creative ideas for: " },
];

interface ChatWindowProps {
  messages: Message[];
  isThinking: boolean;
  onQuickPrompt: (prompt: string) => void;
  onRegenerate: () => void;
  onFeedback: (messageId: string, feedback: "up" | "down") => void;
  onRetry: (content: string, attachments?: Attachment[]) => void;
  onEditMessage: (messageId: string, newContent: string) => void;
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  async function handleCopy() {
    await navigator.clipboard.writeText(stripMarkdown(text));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <button onClick={handleCopy} title="Copy"
      className="flex items-center gap-1 px-2 py-1 rounded-md text-xs text-[#606060] hover:text-[#D4AF37] hover:bg-[#2A2A2A] transition-all duration-200">
      {copied ? (
        <><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg><span>Copied!</span></>
      ) : (
        <><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span>Copy</span></>
      )}
    </button>
  );
}

function CodeBlock({ language, children }: { language: string; children: string }) {
  const [copied, setCopied] = useState(false);
  async function handleCopy() {
    await navigator.clipboard.writeText(stripMarkdown(children));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <div className="relative rounded-lg overflow-hidden border border-[#2A2A2A] my-3">
      <div className="flex items-center justify-between px-4 py-2 bg-[#0D0D0D] border-b border-[#2A2A2A]">
        <span className="text-[#606060] text-xs font-mono">{language || "code"}</span>
        <button onClick={handleCopy}
          className="flex items-center gap-1 text-xs text-[#606060] hover:text-[#D4AF37] transition-colors">
          {copied ? (
            <><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>Copied!</>
          ) : (
            <><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>Copy</>
          )}
        </button>
      </div>
      <SyntaxHighlighter
        language={language || "text"}
        style={oneDark}
        customStyle={{ margin: 0, borderRadius: 0, background: "#111111", fontSize: "0.8rem", padding: "1rem" }}
        showLineNumbers={children.split("\n").length > 4}
      >
        {children}
      </SyntaxHighlighter>
    </div>
  );
}

function SpeakButton({ text }: { text: string }) {
  const [speaking, setSpeaking] = useState(false);
  function handleSpeak() {
    if (!window.speechSynthesis) return;
    if (speaking) { window.speechSynthesis.cancel(); setSpeaking(false); return; }
    const clean = text.replace(/[*_`#>\[\]!]/g, "").replace(/\n+/g, " ").trim();
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
    setSpeaking(true);
  }
  return (
    <button onClick={handleSpeak} title={speaking ? "Stop" : "Read aloud"}
      className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs transition-all duration-200
        ${speaking ? "text-[#D4AF37] bg-[#2A2A2A]" : "text-[#606060] hover:text-[#D4AF37] hover:bg-[#2A2A2A]"}`}>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        {speaking ? (
          <><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></>
        ) : (
          <><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></>
        )}
      </svg>
      <span>{speaking ? "Stop" : "Speak"}</span>
    </button>
  );
}

export default function ChatWindow({
  messages, isThinking, onQuickPrompt, onRegenerate, onFeedback, onRetry, onEditMessage
}: ChatWindowProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isThinking]);

  const lastAssistantIndex = messages.map((m) => m.role).lastIndexOf("assistant");
  const lastUserIndex = messages.map((m) => m.role).lastIndexOf("user");

  function commitEdit(messageId: string) {
    const trimmed = editValue.trim();
    if (!trimmed) return;
    onEditMessage(messageId, trimmed);
    setEditingId(null);
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 space-y-6">

      {messages.length === 0 && !isThinking && (
        <div className="flex flex-col items-center justify-center h-full text-center gap-6">
          <div className="w-16 h-16 rounded-2xl bg-[#D4AF37] flex items-center justify-center">
            <span className="text-black font-bold text-2xl">O</span>
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-[#F5F5F5]">✨ What can I help with today?</h1>
            <p className="text-[#606060] text-sm max-w-sm mt-2">
              Ask me anything — I'm powered by Google Gemini and ready to assist.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 w-full max-w-sm mt-2">
            {QUICK_PROMPTS.map(({ icon, label, prompt }) => (
              <button key={label} onClick={() => onQuickPrompt(prompt)}
                className="flex items-center gap-2 px-4 py-3 rounded-xl bg-[#1A1A1A] border border-[#2A2A2A]
                           hover:border-[#D4AF37] hover:text-[#D4AF37] text-[#A0A0A0] text-sm font-medium text-left transition-all duration-200">
                <span className="text-lg">{icon}</span>
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {messages.map((message, index) => (
        <div key={message.id} className={`group flex gap-3 ${message.role === "user" ? "justify-end" : "justify-start"}`}>
          <div className="flex flex-col gap-1 max-w-[75%]">
            <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
              message.role === "user"
                ? "bg-[#D4AF37] text-black rounded-tr-sm font-medium"
                : "bg-[#1A1A1A] text-[#F5F5F5] rounded-tl-sm border border-[#2A2A2A]"
            }`}>
              {message.role === "user" ? (
                <div>
                  {message.attachments && message.attachments.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-2">
                      {message.attachments.map((att, i) =>
                        att.kind === "image" ? (
                          <img key={i} src={att.previewUrl} alt={att.name}
                            className="w-20 h-20 object-cover rounded-lg border border-black/20" />
                        ) : (
                          <div key={i} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-black/10 text-xs font-medium">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                              <polyline points="14 2 14 8 20 8"/>
                            </svg>
                            <span className="truncate max-w-[120px]">{att.name}</span>
                          </div>
                        )
                      )}
                    </div>
                  )}

                  {editingId === message.id ? (
                    <div className="flex flex-col gap-2 min-w-[200px]">
                      <textarea
                        autoFocus
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); commitEdit(message.id); }
                          if (e.key === "Escape") setEditingId(null);
                        }}
                        rows={3}
                        className="bg-black/20 text-black rounded-lg px-3 py-2 text-sm
                                   resize-none outline-none border border-black/30 w-full"
                      />
                      <div className="flex gap-2 justify-end">
                        <button onClick={() => setEditingId(null)}
                          className="px-3 py-1 rounded-lg text-xs bg-black/10 hover:bg-black/20 transition-colors">
                          Cancel
                        </button>
                        <button onClick={() => commitEdit(message.id)}
                          className="px-3 py-1 rounded-lg text-xs bg-black/30 hover:bg-black/40 font-medium transition-colors">
                          Send
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p>{message.content}</p>
                  )}
                </div>
              ) : (
                <div>
                  {message.imageUrl && (
                    <div className="mb-3">
                      <img src={message.imageUrl} alt="AI generated"
                        className="rounded-xl max-w-full border border-[#2A2A2A]" />
                      <a href={message.imageUrl} download="onyx-image.png"
                        className="inline-flex items-center gap-1 mt-2 text-xs text-[#606060] hover:text-[#D4AF37] transition-colors">
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                          <polyline points="7 10 12 15 17 10"/>
                          <line x1="12" y1="15" x2="12" y2="3"/>
                        </svg>
                        Download image
                      </a>
                    </div>
                  )}
                  <div className="prose prose-invert prose-sm max-w-none
                    prose-p:leading-relaxed prose-p:my-1
                    prose-headings:text-[#D4AF37] prose-headings:font-semibold
                    prose-strong:text-[#F5F5F5] prose-strong:font-semibold
                    prose-code:text-[#D4AF37] prose-code:bg-[#0D0D0D] prose-code:px-1 prose-code:rounded prose-code:text-xs
                    prose-pre:p-0 prose-pre:bg-transparent prose-pre:border-0
                    prose-ul:my-1 prose-ol:my-1 prose-li:my-0
                    prose-table:text-sm prose-th:text-[#D4AF37] prose-td:border-[#2A2A2A]
                    prose-blockquote:border-[#D4AF37] prose-blockquote:text-[#A0A0A0]
                    prose-a:text-[#D4AF37] prose-a:no-underline hover:prose-a:underline
                    prose-img:rounded-xl prose-img:border prose-img:border-[#2A2A2A]">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        code({ node, className, children, ...props }: any) {
                          const match = /language-(\w+)/.exec(className || "");
                          const isBlock = !props.inline && match;
                          if (isBlock) {
                            return <CodeBlock language={match![1]}>{String(children).replace(/\n$/, "")}</CodeBlock>;
                          }
                          return <code className={className} {...props}>{children}</code>;
                        },
                      }}
                    >
                      {message.content}
                    </ReactMarkdown>
                  </div>
                </div>
              )}
            </div>

            {/* ── User message actions (Copy, Edit, Retry) ── */}
            {message.role === "user" && editingId !== message.id && (
              <div className="flex items-center gap-0.5 px-1 justify-end opacity-0 group-hover:opacity-100 transition-all duration-200">
                <CopyButton text={message.content} />
                <button
                  onClick={() => { setEditingId(message.id); setEditValue(message.content); }}
                  title="Edit message"
                  className="flex items-center gap-1 px-2 py-1 rounded-md text-xs text-[#606060] hover:text-[#D4AF37] hover:bg-[#2A2A2A] transition-all duration-200"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/>
                    <path d="m15 5 4 4"/>
                  </svg>
                  <span>Edit</span>
                </button>
                {index === lastUserIndex && !isThinking && (
                  <button
                    onClick={() => onRetry(message.content, message.attachments)}
                    title="Retry"
                    className="flex items-center gap-1 px-2 py-1 rounded-md text-xs text-[#606060] hover:text-[#D4AF37] hover:bg-[#2A2A2A] transition-all duration-200"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M23 4v6h-6"/><path d="M1 20v-6h6"/>
                      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
                    </svg>
                    <span>Retry</span>
                  </button>
                )}
              </div>
            )}

            {/* ── AI message actions ── */}
            {message.role === "assistant" && (
              <div className="flex items-center gap-0.5 px-1 flex-wrap">
                <CopyButton text={message.content} />
                <SpeakButton text={message.content} />
                <button onClick={() => onFeedback(message.id, "up")} title="Good response"
                  className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs transition-all duration-200
                    ${message.feedback === "up" ? "text-[#D4AF37] bg-[#2A2A2A]" : "text-[#606060] hover:text-[#D4AF37] hover:bg-[#2A2A2A]"}`}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill={message.feedback === "up" ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
                    <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14z"/>
                    <path d="M7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/>
                  </svg>
                </button>
                <button onClick={() => onFeedback(message.id, "down")} title="Bad response"
                  className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs transition-all duration-200
                    ${message.feedback === "down" ? "text-red-400 bg-[#2A2A2A]" : "text-[#606060] hover:text-red-400 hover:bg-[#2A2A2A]"}`}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill={message.feedback === "down" ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
                    <path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3H10z"/>
                    <path d="M17 2h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17"/>
                  </svg>
                </button>
                {index === lastAssistantIndex && !isThinking && (
                  <button onClick={onRegenerate} title="Regenerate"
                    className="flex items-center gap-1 px-2 py-1 rounded-md text-xs text-[#606060] hover:text-[#D4AF37] hover:bg-[#2A2A2A] transition-all duration-200">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M23 4v6h-6"/><path d="M1 20v-6h6"/>
                      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
                    </svg>
                    <span>Regenerate</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      ))}

      {isThinking && (
        <div className="flex gap-3 justify-start">
          <div className="bg-[#1A1A1A] border border-[#2A2A2A] px-4 py-3 rounded-2xl rounded-tl-sm flex items-center gap-3">
            <span className="text-[#A0A0A0] text-sm font-medium">Onyx AI is thinking</span>
            <div className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-[#D4AF37] rounded-full animate-bounce [animation-delay:0ms]"/>
              <span className="w-1.5 h-1.5 bg-[#D4AF37] rounded-full animate-bounce [animation-delay:150ms]"/>
              <span className="w-1.5 h-1.5 bg-[#D4AF37] rounded-full animate-bounce [animation-delay:300ms]"/>
            </div>
          </div>
        </div>
      )}
      <div ref={bottomRef} />
    </div>
  );
}