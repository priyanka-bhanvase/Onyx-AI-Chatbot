"use client";

import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { decodeChat } from "@/lib/shareLink";

type Shared = ReturnType<typeof decodeChat>;

export default function SharedChatPage() {
  const [chat, setChat] = useState<Shared>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    try {
      const result = decodeChat(window.location.hash.slice(1));
      if (result) setChat(result);
      else setFailed(true);
    } catch {
      setFailed(true);
    }
  }, []);

  if (failed) {
    return <div className="p-10 text-[#A0A0A0]">This share link is invalid or incomplete.</div>;
  }
  if (!chat) return null;

  return (
    <div className="w-full h-screen overflow-y-auto px-4 py-8">
      <div className="max-w-3xl mx-auto space-y-4">
        <h1 className="text-xl font-semibold text-[#D4AF37]">{chat.title}</h1>
        {chat.messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "flex justify-end" : "flex"}>
            <div
              className={`max-w-[85%] px-4 py-3 rounded-2xl text-sm ${
                m.role === "user"
                  ? "bg-[#D4AF37] text-black"
                  : "bg-[#1A1A1A] border border-[#2A2A2A] text-[#F5F5F5]"
              }`}
            >
              <div className="prose prose-invert prose-sm max-w-none">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}