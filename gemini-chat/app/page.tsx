"use client";

import { useState, useEffect } from "react";
import Sidebar from "@/components/Sidebar";
import ChatWindow from "@/components/ChatWindow";
import ChatInput from "@/components/ChatInput";
import { Chat, Message, Attachment } from "@/types";
import { loadChats, saveChats } from "@/lib/storage";


// Detect if a message is asking for image generation
function isImagePrompt(text: string): boolean {
  return /^(draw|generate|create|make|paint|sketch|illustrate|show me a picture of|design)\b/i.test(text.trim()) ||
    /\b(generate an? image|draw an? image|create an? image|make an? image|paint an? image)\b/i.test(text);
}

export default function Home() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [isThinking, setIsThinking] = useState(false);
  const [prefill, setPrefill] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const activeChat = chats.find((c) => c.id === activeChatId) || null;

  // ── Load chats on mount — auto-open new chat if none exist ──
useEffect(() => {
  const saved = loadChats();
  setChats(saved);
  setActiveChatId(null); // ← show welcome screen; user picks or starts new chat
  setHydrated(true);
}, []);

  function createNewChat(): Chat {
    const newChat: Chat = {
      id: crypto.randomUUID(),
      title: "New Chat",
      messages: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      pinned: false,
    };
    setChats((prev) => [newChat, ...prev]);
    setActiveChatId(newChat.id);
    setSidebarOpen(false);
    return newChat;
  }

  function handleSelectChat(chatId: string) {
    setActiveChatId(chatId);
    setSidebarOpen(false);
  }

  function handleDeleteChat(chatId: string) {
    setChats((prev) => {
      const updated = prev.filter((c) => c.id !== chatId);
      if (chatId === activeChatId) setActiveChatId(updated.length > 0 ? updated[0].id : null);
      return updated;
    });
  }

  function handleRenameChat(chatId: string, newTitle: string) {
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    setChats((prev) => prev.map((c) => (c.id === chatId ? { ...c, title: trimmed } : c)));
  }

  function handleTogglePin(chatId: string) {
    setChats((prev) => prev.map((c) => (c.id === chatId ? { ...c, pinned: !c.pinned } : c)));
  }

  function handleFeedback(messageId: string, feedback: "up" | "down") {
    setChats((prev) =>
      prev.map((c) =>
        c.id === activeChatId
          ? { ...c, messages: c.messages.map((m) => m.id === messageId ? { ...m, feedback } : m) }
          : c
      )
    );
  }

  // ── Export: TXT ──
  // ── Share chat (Web Share API → clipboard fallback) ──
async function shareChat() {
  if (!activeChat || activeChat.messages.length === 0) return;

  const response = await fetch("/api/share", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      id: activeChat.id,
      title: activeChat.title,
      messages: activeChat.messages.map((m) => ({ role: m.role, content: m.content })),
    }),
  });

  const data = await response.json();
  if (data.url) {
    await navigator.clipboard.writeText(data.url);
    alert(`Share link copied to clipboard!\n\n${data.url}\n\nAnyone with this link can view the conversation.`);
  }
}

  // ── Export: PDF ──
 async function exportPDF() {
  if (!activeChat) return;
  const { default: jsPDF } = await import("jspdf"); // ← load only in browser, on demand

  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  const maxWidth = pageWidth - margin * 2;
  let y = 20;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(212, 175, 55);
  doc.text(activeChat.title, margin, y);
  y += 10;

  doc.setFontSize(9);
  doc.setTextColor(100, 100, 100);
  doc.text(`Exported from Onyx AI · ${new Date().toLocaleDateString()}`, margin, y);
  y += 8;

  doc.setDrawColor(42, 42, 42);
  doc.line(margin, y, pageWidth - margin, y);
  y += 8;

  for (const msg of activeChat.messages) {
    if (y > 270) { doc.addPage(); y = 20; }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(msg.role === "user" ? 212 : 160, msg.role === "user" ? 175 : 160, msg.role === "user" ? 55 : 160);
    doc.text(msg.role === "user" ? "You" : "Onyx AI", margin, y);
    y += 5;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(40, 40, 40);

    const clean = msg.content.replace(/[*_`#>]/g, "").replace(/\n{3,}/g, "\n\n");
    const lines = doc.splitTextToSize(clean, maxWidth);

    for (const line of lines) {
      if (y > 275) { doc.addPage(); y = 20; }
      doc.text(line, margin, y);
      y += 5;
    }
    y += 6;
  }

  doc.save(`${activeChat.title.replace(/[^a-z0-9]/gi, "_")}.pdf`);
}

  // ── Export: Copy entire chat ──
  async function copyChat() {
    if (!activeChat) return;
    const text = activeChat.messages
      .map((m) => `${m.role === "user" ? "You" : "Onyx AI"}:\n${m.content}`)
      .join("\n\n---\n\n");
    await navigator.clipboard.writeText(text);
  }
  // Retry — resend a user message fresh
function handleRetry(content: string, attachments?: Attachment[]) {
  if (!activeChat) return;
  // Strip messages from this user message onward
  const messages = activeChat.messages;
  const lastUserIdx = [...messages].map(m => m.role).lastIndexOf("user");
  const trimmed = messages.slice(0, lastUserIdx);
  const chatTrimmed: Chat = { ...activeChat, messages: trimmed };
  setChats(prev => prev.map(c => c.id === activeChat.id ? chatTrimmed : c));
  sendMessage(content, attachments, chatTrimmed);
}

// Edit — replace message content and resend from that point
function handleEditMessage(messageId: string, newContent: string) {
  if (!activeChat) return;
  const messages = activeChat.messages;
  const idx = messages.findIndex(m => m.id === messageId);
  if (idx === -1) return;
  const trimmed = messages.slice(0, idx); // remove edited msg + everything after
  const chatTrimmed: Chat = { ...activeChat, messages: trimmed };
  setChats(prev => prev.map(c => c.id === activeChat.id ? chatTrimmed : c));
  sendMessage(newContent, messages[idx].attachments, chatTrimmed);
}

  async function sendMessage(content: string, attachments?: Attachment[], chatOverride?: Chat) {
    let chat = chatOverride || activeChat;
    if (!chat) chat = createNewChat();

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content,
      timestamp: Date.now(),
      attachments,
    };

    const updatedMessages = [...(chat.messages || []), userMessage];

    setChats((prev) =>
      prev.map((c) =>
        c.id === chat!.id ? { ...c, messages: updatedMessages, updatedAt: Date.now() } : c
      )
    );

    setIsThinking(true);

    try {
      // ── Image generation branch ──
      if (isImagePrompt(content) && (!attachments || attachments.length === 0)) {
        const response = await fetch("/api/image", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: content }),
        });

        const data = await response.json();
        if (!response.ok) throw new Error(data.error);

        const imageUrl = `data:${data.mimeType};base64,${data.imageData}`;
        const assistantMessage: Message = {
          id: crypto.randomUUID(),
          role: "assistant",
          content: data.text || "Here's your generated image!",
          imageUrl,
          timestamp: Date.now(),
        };

        const isFirstMessage = updatedMessages.length === 1;
        const newTitle = isFirstMessage ? content.slice(0, 40) + (content.length > 40 ? "..." : "") : chat!.title;

        setChats((prev) =>
          prev.map((c) =>
            c.id === chat!.id
              ? { ...c, title: newTitle, messages: [...updatedMessages, assistantMessage], updatedAt: Date.now() }
              : c
          )
        );
        return;
      }

      // ── Normal chat branch ──
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: updatedMessages }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      const assistantMessage: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data.content,
        timestamp: Date.now(),
      };

      const isFirstMessage = updatedMessages.length === 1;
      const newTitle = isFirstMessage ? content.slice(0, 40) + (content.length > 40 ? "..." : "") : chat!.title;

      setChats((prev) =>
        prev.map((c) =>
          c.id === chat!.id
            ? { ...c, title: newTitle, messages: [...updatedMessages, assistantMessage], updatedAt: Date.now() }
            : c
        )
      );
    } catch (error: any) {
      const errorMessage: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: `Sorry, something went wrong: ${error.message}`,
        timestamp: Date.now(),
      };
      setChats((prev) =>
        prev.map((c) => (c.id === chat!.id ? { ...c, messages: [...updatedMessages, errorMessage] } : c))
      );
    } finally {
      setIsThinking(false);
    }
  }

  function handleRegenerate() {
    if (!activeChat) return;
    const messages = activeChat.messages;
    const lastUserMsg = [...messages].reverse().find((m) => m.role === "user");
    if (!lastUserMsg) return;
    const trimmed = messages.slice(0, messages.lastIndexOf(lastUserMsg));
    const chatWithoutLast: Chat = { ...activeChat, messages: trimmed };
    setChats((prev) => prev.map((c) => (c.id === activeChat.id ? chatWithoutLast : c)));
    sendMessage(lastUserMsg.content, lastUserMsg.attachments, chatWithoutLast);
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#0D0D0D]">
      <Sidebar
        chats={chats}
        activeChatId={activeChatId}
        onNewChat={createNewChat}
        onSelectChat={handleSelectChat}
        onDeleteChat={handleDeleteChat}
        onRenameChat={handleRenameChat}
        onTogglePin={handleTogglePin}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Mobile top bar */}
        <div className="md:hidden flex items-center gap-3 px-4 py-3 border-b border-[#2A2A2A] bg-[#111111]">
          <button onClick={() => setSidebarOpen(true)} className="text-[#A0A0A0] hover:text-[#F5F5F5] transition-colors">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
            </svg>
          </button>
          <span className="text-[#F5F5F5] font-semibold text-sm">Onyx AI</span>
        </div>

        {activeChat && activeChat.messages.length > 0 && (
  <div className="hidden md:flex items-center justify-end gap-2 px-4 py-2 border-b border-[#2A2A2A] bg-[#111111]">
    <span className="text-[#606060] text-xs mr-1">Export:</span>
    <ExportButton onClick={exportPDF} icon="pdf" label="PDF" />
    <ShareButton onShare={shareChat} />         {/* ← replaces TXT */}
    <CopyAllButton onCopy={copyChat} />
  </div>
)}

        <ChatWindow
          messages={activeChat?.messages || []}
          isThinking={isThinking}
          onQuickPrompt={(prompt) => setPrefill(prompt)}
          onRegenerate={handleRegenerate}
          onFeedback={handleFeedback}
          onRetry={handleRetry}
          onEditMessage={handleEditMessage}
        />
        <ChatInput
          onSend={sendMessage}
          isLoading={isThinking}
          prefillValue={prefill}
          onPrefillConsumed={() => setPrefill("")}
        />
      </div>
    </div>
  );
}

// ── Small helper components for the export toolbar ──
function ExportButton({ onClick, label }: { onClick: () => void; icon: string; label: string }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-[#A0A0A0]
                 border border-[#2A2A2A] hover:border-[#D4AF37] hover:text-[#D4AF37] transition-all duration-200"
    >
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
        <polyline points="7 10 12 15 17 10"/>
        <line x1="12" y1="15" x2="12" y2="3"/>
      </svg>
      {label}
    </button>
  );
}

function ShareButton({ onShare }: { onShare: () => Promise<void> }) {
  const [shared, setShared] = useState(false);
  async function handle() {
    await onShare();
    setShared(true);
    setTimeout(() => setShared(false), 2000);
  }
  return (
    <button
      onClick={handle}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-[#A0A0A0]
                 border border-[#2A2A2A] hover:border-[#D4AF37] hover:text-[#D4AF37] transition-all duration-200"
    >
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
        <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/>
        <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
      </svg>
      {shared ? "Shared!" : "Share"}
    </button>
  );
}

function CopyAllButton({ onCopy }: { onCopy: () => Promise<void> }) {
  const [copied, setCopied] = useState(false);
  async function handle() {
    await onCopy();
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <button
      onClick={handle}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-[#A0A0A0]
                 border border-[#2A2A2A] hover:border-[#D4AF37] hover:text-[#D4AF37] transition-all duration-200"
    >
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="9" y="9" width="13" height="13" rx="2"/>
        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
      </svg>
      {copied ? "Copied!" : "Copy All"}
    </button>
  );
}