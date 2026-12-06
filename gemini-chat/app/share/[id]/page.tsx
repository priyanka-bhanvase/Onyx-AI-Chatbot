import { getShare } from "@/lib/shares";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface Message {
  role: string;
  content: string;
}

interface SharedChat {
  title: string;
  messages: Message[];
}

export default async function SharePage({ params }: { params: { id: string } }) {
  const chat: SharedChat | null = getShare(params.id);

  if (!chat) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#0D0D0D]">
        <div className="text-center">
          <p className="text-[#F5F5F5] text-lg font-medium">Chat not found</p>
          <p className="text-[#606060] text-sm mt-2">This link may have expired.</p>
          <a href="/" className="inline-block mt-4 text-[#D4AF37] text-sm hover:underline">
            Open Onyx AI
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-[#F5F5F5]">
      <div className="sticky top-0 z-10 bg-[#111111] border-b border-[#2A2A2A] px-4 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#D4AF37] flex items-center justify-center">
              <span className="text-black font-bold text-sm">O</span>
            </div>
            <div>
              <h1 className="text-[#F5F5F5] font-semibold text-sm">{chat.title}</h1>
              <p className="text-[#606060] text-xs">Shared from Onyx AI</p>
            </div>
          </div>
          <a
            href="/"
            className="px-3 py-1.5 rounded-lg bg-[#D4AF37] text-black text-xs font-medium hover:bg-[#E8C84A] transition-colors"
          >
            Try Onyx AI
          </a>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        {chat.messages.map((msg: Message, i: number) => (
          <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[75%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-[#D4AF37] text-black rounded-tr-sm font-medium"
                  : "bg-[#1A1A1A] text-[#F5F5F5] rounded-tl-sm border border-[#2A2A2A]"
              }`}
            >
              {msg.role === "user" ? (
                <p>{msg.content}</p>
              ) : (
                <div
                  className="prose prose-invert prose-sm max-w-none
                    prose-headings:text-[#D4AF37] prose-code:text-[#D4AF37]
                    prose-code:bg-[#0D0D0D] prose-code:px-1 prose-code:rounded
                    prose-pre:bg-[#0D0D0D] prose-pre:border prose-pre:border-[#2A2A2A]
                    prose-a:text-[#D4AF37]"
                >
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                </div>
              )}
            </div>
          </div>
        ))}

        <p className="text-center text-[#606060] text-xs pt-4 border-t border-[#2A2A2A]">
          Shared from{" "}
          <a href="/" className="text-[#D4AF37] hover:underline">
            Onyx AI
          </a>
        </p>
      </div>
    </div>
  );
}