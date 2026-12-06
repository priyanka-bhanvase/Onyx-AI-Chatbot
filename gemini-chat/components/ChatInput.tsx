"use client";

import { useState, useRef, useEffect, KeyboardEvent } from "react";
import { Attachment } from "@/types";

interface ChatInputProps {
  onSend: (message: string, attachments?: Attachment[]) => void;
  isLoading: boolean;
  prefillValue?: string;
  onPrefillConsumed?: () => void;
}

export default function ChatInput({ onSend, isLoading, prefillValue, onPrefillConsumed }: ChatInputProps) {
  const [input, setInput] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const attachMenuRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  function resizeTextarea() {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 200) + "px";
  }

  // Close attach menu when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (attachMenuRef.current && !attachMenuRef.current.contains(e.target as Node)) {
        setAttachMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Set up speech recognition once, on mount
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event: any) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setInput(transcript);
      setTimeout(resizeTextarea, 0);
    };

    recognition.onend = () => setIsListening(false);

    recognition.onerror = (event: any) => {
      setIsListening(false);
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        alert("Microphone access was denied. Allow microphone permissions to use voice input.");
      }
    };

    recognitionRef.current = recognition;
    setVoiceSupported(true);
  }, []);

  function toggleListening() {
    if (!recognitionRef.current || isLoading) return;
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      setInput("");
      recognitionRef.current.start();
      setIsListening(true);
    }
  }

  useEffect(() => {
    if (!prefillValue) return;
    setInput(prefillValue);
    onPrefillConsumed?.();
    setTimeout(() => {
      resizeTextarea();
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.selectionStart = el.selectionEnd = el.value.length;
    }, 0);
  }, [prefillValue]);

  function handleSend() {
    const trimmed = input.trim();
    if ((!trimmed && attachments.length === 0) || isLoading) return;
    onSend(trimmed, attachments);
    setInput("");
    setAttachments([]);
    if (textareaRef.current) textareaRef.current.style.height = "auto";
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    for (const file of Array.from(files)) {
      if (file.size > 20 * 1024 * 1024) {
        alert(`"${file.name}" is over 20MB — try a smaller file.`);
        continue;
      }

      if (file.type.startsWith("image/")) {
        // Images: read as base64 for Gemini vision
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = reader.result as string;
          const base64 = dataUrl.split(",")[1];
          setAttachments((prev) => [
            ...prev,
            { name: file.name, kind: "image", mimeType: file.type, previewUrl: dataUrl, base64 },
          ]);
        };
        reader.readAsDataURL(file);

      } else if (file.type === "application/pdf") {
        // PDFs: Gemini reads them natively as base64
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = reader.result as string;
          const base64 = dataUrl.split(",")[1];
          setAttachments((prev) => [
            ...prev,
            { name: file.name, kind: "document", mimeType: "application/pdf", base64 },
          ]);
        };
        reader.readAsDataURL(file);

      } else {
        // DOCX / TXT: extract text on server
        setIsUploading(true);
        try {
          const formData = new FormData();
          formData.append("file", file);
          const res = await fetch("/api/parse", { method: "POST", body: formData });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Failed to parse file");
          setAttachments((prev) => [
            ...prev,
            { name: file.name, kind: "document", mimeType: file.type, extractedText: data.text },
          ]);
        } catch (err) {
          console.error(err);
          alert(`Couldn't read "${file.name}". Try a different file.`);
        } finally {
          setIsUploading(false);
        }
      }
    }
    e.target.value = "";
  }

  function removeAttachment(index: number) {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  }

  const canSend = (input.trim() || attachments.length > 0) && !isLoading;

  return (
    <div className="px-4 py-4 border-t border-[#2A2A2A] bg-[#0D0D0D]">

      {/* Attachment chips */}
      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-2">
          {attachments.map((att, i) => (
            <div
              key={i}
              className="flex items-center gap-1.5 pl-2 pr-1.5 py-1.5 rounded-lg bg-[#1A1A1A] border border-[#2A2A2A] text-xs text-[#A0A0A0]"
            >
              {att.kind === "image" && att.previewUrl ? (
                <img src={att.previewUrl} alt={att.name} className="w-5 h-5 rounded object-cover" />
              ) : (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <polyline points="14 2 14 8 20 8"/>
                </svg>
              )}
              <span className="truncate max-w-[100px]">{att.name}</span>
              <button onClick={() => removeAttachment(i)} className="text-[#606060] hover:text-red-400 ml-0.5">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                  <path d="M18 6L6 18M6 6l12 12"/>
                </svg>
              </button>
            </div>
          ))}
          {isUploading && <span className="text-[#606060] text-xs self-center">Reading file...</span>}
        </div>
      )}

      <div
        className={`flex items-end gap-2 bg-[#1A1A1A] border rounded-2xl px-4 py-3 transition-all duration-200
          ${isLoading ? "border-[#2A2A2A] opacity-70" : "border-[#2A2A2A] focus-within:border-[#D4AF37] focus-within:shadow-[0_0_0_1px_#D4AF3740]"}`}
      >
        {/* Hidden file inputs */}
        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleFileSelect}
          className="hidden"
        />
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,.txt"
          multiple
          onChange={handleFileSelect}
          className="hidden"
        />

        {/* Attach menu */}
        <div className="relative" ref={attachMenuRef}>
          <button
            onClick={() => setAttachMenuOpen((prev) => !prev)}
            disabled={isLoading || isUploading}
            title="Attach"
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-all duration-200 disabled:opacity-50
              ${attachMenuOpen ? "text-[#D4AF37] bg-[#2A2A2A]" : "text-[#606060] hover:text-[#D4AF37] hover:bg-[#2A2A2A]"}`}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>
            </svg>
          </button>

          {attachMenuOpen && (
            <div className="absolute bottom-11 left-0 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl shadow-xl overflow-hidden w-44 z-50">
              {/* Add Photos */}
              <button
                onClick={() => { photoInputRef.current?.click(); setAttachMenuOpen(false); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-[#A0A0A0]
                           hover:bg-[#2A2A2A] hover:text-[#F5F5F5] transition-all duration-200"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="18" height="18" rx="2"/>
                  <circle cx="8.5" cy="8.5" r="1.5"/>
                  <polyline points="21 15 16 10 5 21"/>
                </svg>
                <span>Add Photos</span>
              </button>
              <div className="border-t border-[#2A2A2A]"/>
              {/* Add Files */}
              <button
                onClick={() => { fileInputRef.current?.click(); setAttachMenuOpen(false); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-[#A0A0A0]
                           hover:bg-[#2A2A2A] hover:text-[#F5F5F5] transition-all duration-200"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <polyline points="14 2 14 8 20 8"/>
                </svg>
                <span>Add Files</span>
              </button>
            </div>
          )}
        </div>

        {/* Textarea */}
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          onInput={resizeTextarea}
          disabled={isLoading}
          placeholder={isListening ? "Listening..." : "Message Onyx AI..."}
          rows={1}
          className="flex-1 bg-transparent text-[#F5F5F5] placeholder-[#606060] text-sm
                     resize-none outline-none leading-relaxed max-h-[200px] overflow-y-auto"
        />

        {/* Voice input */}
        {voiceSupported && (
          <button
            onClick={toggleListening}
            disabled={isLoading}
            title={isListening ? "Stop recording" : "Voice input"}
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-all duration-200 disabled:opacity-50
              ${isListening ? "bg-red-500/20 text-red-400 animate-pulse" : "text-[#606060] hover:text-[#D4AF37] hover:bg-[#2A2A2A]"}`}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
              <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
              <line x1="12" y1="19" x2="12" y2="23"/>
              <line x1="8" y1="23" x2="16" y2="23"/>
            </svg>
          </button>
        )}

        {/* Send button */}
        <button
          onClick={handleSend}
          disabled={!canSend}
          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-all duration-200
            ${canSend ? "bg-[#D4AF37] text-black hover:bg-[#E8C84A] cursor-pointer" : "bg-[#2A2A2A] text-[#606060] cursor-not-allowed"}`}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 19V5M5 12l7-7 7 7"/>
          </svg>
        </button>
      </div>

      <p className="text-[#606060] text-xs text-center mt-2">
        {isListening ? "Listening — speak now" : "Press Enter to send · Shift+Enter for new line"}
      </p>
    </div>
  );
}