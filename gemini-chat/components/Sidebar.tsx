"use client";

import { useState } from "react";
import { useSession, signIn, signOut } from "next-auth/react";
import { Chat } from "@/types";
import { groupChatsByDate } from "@/lib/storage";

interface SidebarProps {
  chats: Chat[];
  activeChatId: string | null;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onDeleteChat: (id: string) => void;
  onRenameChat: (id: string, newTitle: string) => void;
  onTogglePin: (id: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({
  chats,
  activeChatId,
  onNewChat,
  onSelectChat,
  onDeleteChat,
  onRenameChat,
  onTogglePin,
  isOpen,
  onClose,
}: SidebarProps) {
  const { data: session, status } = useSession();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [search, setSearch] = useState("");
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [loginError, setLoginError] = useState("");

  function startRename(chat: Chat) {
    setEditingId(chat.id);
    setEditValue(chat.title);
  }

  function commitRename() {
    if (editingId) onRenameChat(editingId, editValue);
    setEditingId(null);
  }

  function handleEmailLogin() {
    if (!emailInput.trim() || !passwordInput.trim()) {
      setLoginError("Please enter email and password.");
      return;
    }
    // Local auth placeholder — replace with real backend auth if needed
    setLoginError("");
    setShowLoginModal(false);
    setEmailInput("");
    setPasswordInput("");
  }

  function closeModal() {
    setShowLoginModal(false);
    setLoginError("");
    setEmailInput("");
    setPasswordInput("");
  }

  const user = session?.user;

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/60 z-20 md:hidden" onClick={onClose} />
      )}

      {/* Login modal */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
          <div className="bg-[#111111] border border-[#2A2A2A] rounded-2xl p-6 w-full max-w-sm shadow-2xl">

            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#D4AF37] flex items-center justify-center shrink-0">
                  <span className="text-black font-bold text-sm">O</span>
                </div>
                <h2 className="text-[#F5F5F5] font-semibold">Sign in to Onyx AI</h2>
              </div>
              <button
                onClick={closeModal}
                className="text-[#606060] hover:text-[#F5F5F5] transition-colors"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6L6 18M6 6l12 12"/>
                </svg>
              </button>
            </div>

            {/* Google Sign-In */}
            <button
              onClick={() => { signIn("google"); closeModal(); }}
              className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl
                         bg-white text-gray-800 font-medium text-sm
                         hover:bg-gray-100 transition-all duration-200 shadow-sm"
            >
              <svg width="18" height="18" viewBox="0 0 48 48">
                <path fill="#FFC107" d="M43.6 20H24v8h11.3C33.7 33.1 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34.1 6.5 29.3 4.5 24 4.5 12.7 4.5 3.5 13.7 3.5 25S12.7 45.5 24 45.5c10.5 0 19.5-7.6 19.5-20.5 0-1.4-.1-2.7-.4-4z"/>
                <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34.1 6.5 29.3 4.5 24 4.5c-7.7 0-14.3 4.4-17.7 10.2z"/>
                <path fill="#4CAF50" d="M24 45.5c5.2 0 9.9-1.9 13.5-5l-6.2-5.2C29.4 37 26.8 38 24 38c-5.2 0-9.6-2.9-11.3-7H6.4l.1.1C9.8 41.1 16.4 45.5 24 45.5z"/>
                <path fill="#1976D2" d="M43.6 20H24v8h11.3c-.8 2.3-2.3 4.2-4.2 5.5l6.2 5.2c3.7-3.4 6.2-8.4 6.2-14.7 0-1.4-.1-2.7-.4-4z"/>
              </svg>
              Continue with Google
            </button>

            {/* Divider */}
            <div className="flex items-center gap-3 my-4">
              <div className="flex-1 border-t border-[#2A2A2A]"/>
              <span className="text-[#606060] text-xs">or</span>
              <div className="flex-1 border-t border-[#2A2A2A]"/>
            </div>

            {/* Email + Password */}
            <div className="space-y-3">
              <input
                type="email"
                placeholder="Email address"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleEmailLogin()}
                className="w-full px-3 py-2.5 rounded-lg bg-[#1A1A1A] border border-[#2A2A2A]
                           text-[#F5F5F5] placeholder-[#606060] text-sm outline-none
                           focus:border-[#D4AF37] transition-colors"
              />
              <input
                type="password"
                placeholder="Password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleEmailLogin()}
                className="w-full px-3 py-2.5 rounded-lg bg-[#1A1A1A] border border-[#2A2A2A]
                           text-[#F5F5F5] placeholder-[#606060] text-sm outline-none
                           focus:border-[#D4AF37] transition-colors"
              />
              {loginError && <p className="text-red-400 text-xs">{loginError}</p>}
              <button
                onClick={handleEmailLogin}
                className="w-full py-2.5 rounded-lg bg-[#D4AF37] text-black text-sm font-semibold
                           hover:bg-[#E8C84A] transition-all"
              >
                Continue
              </button>
            </div>

            <p className="text-[#606060] text-xs text-center mt-4">
              Don&apos;t have an account?{" "}
              <span className="text-[#D4AF37] cursor-pointer hover:underline">Sign up</span>
            </p>
          </div>
        </div>
      )}

      {/* Sidebar panel */}
      <div className={`
        flex flex-col h-full bg-[#111111] border-r border-[#2A2A2A] shrink-0
        w-64 z-30 fixed md:relative transition-transform duration-300
        ${isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
      `}>

        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-[#2A2A2A]">
          <div className="w-8 h-8 rounded-lg bg-[#D4AF37] flex items-center justify-center shrink-0">
            <span className="text-black font-bold text-sm">O</span>
          </div>
          <span className="text-[#F5F5F5] font-semibold tracking-wide">Onyx AI</span>
          <button onClick={onClose} className="ml-auto md:hidden text-[#606060] hover:text-[#F5F5F5] transition-colors">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>

        {/* New Chat */}
        <div className="px-3 py-3">
          <button
            onClick={onNewChat}
            className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg
                       border border-[#2A2A2A] text-[#A0A0A0] text-sm
                       hover:border-[#D4AF37] hover:text-[#D4AF37] transition-all duration-200"
          >
            <span className="text-lg leading-none">+</span>
            <span>New Chat</span>
          </button>
        </div>

        {/* Search */}
        <div className="px-3 pb-2">
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#1A1A1A] border border-[#2A2A2A] focus-within:border-[#D4AF37] transition-all">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[#606060] shrink-0">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search chats..."
              className="bg-transparent text-[#F5F5F5] placeholder-[#606060] text-xs outline-none w-full"
            />
            {search && (
              <button onClick={() => setSearch("")} className="text-[#606060] hover:text-[#F5F5F5]">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                  <path d="M18 6L6 18M6 6l12 12"/>
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Chat list */}
        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-4">
          {chats.length === 0 ? (
            <p className="text-[#606060] text-xs text-center mt-8 px-4">
              No conversations yet.<br />Start a new chat!
            </p>
          ) : (() => {
            const filtered = search.trim()
              ? chats.filter((c) => c.title.toLowerCase().includes(search.toLowerCase()))
              : chats;

            if (filtered.length === 0) {
              return (
                <p className="text-[#606060] text-xs text-center mt-6">
                  No chats match &ldquo;{search}&rdquo;
                </p>
              );
            }

            const groups = groupChatsByDate(filtered);

            return groups.map((group) => (
              <div key={group.label}>
                <p className="text-[#606060] text-[11px] font-medium uppercase tracking-wider px-3 pb-1.5">
                  {group.label}
                </p>
                <div className="space-y-1">
                  {group.chats.map((chat) => (
                    <div key={chat.id} className="group relative flex items-center">
                      {editingId === chat.id ? (
                        <input
                          autoFocus
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          onBlur={commitRename}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") commitRename();
                            if (e.key === "Escape") setEditingId(null);
                          }}
                          className="w-full px-3 py-2.5 rounded-lg text-sm bg-[#1A1A1A] text-[#F5F5F5] border border-[#D4AF37] outline-none"
                        />
                      ) : (
                        <button
                          onClick={() => onSelectChat(chat.id)}
                          className={`w-full text-left px-3 py-2.5 rounded-lg text-sm pr-20 truncate transition-all duration-200
                            ${chat.id === activeChatId
                              ? "bg-[#D4AF3720] text-[#D4AF37] border border-[#D4AF3740]"
                              : "text-[#A0A0A0] hover:bg-[#1A1A1A] hover:text-[#F5F5F5]"}`}
                        >
                          {chat.title}
                        </button>
                      )}

                      {editingId !== chat.id && (
                        <div className="absolute right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all duration-200">
                          <button
                            onClick={(e) => { e.stopPropagation(); onTogglePin(chat.id); }}
                            className={`p-1 transition-colors ${chat.pinned ? "text-[#D4AF37]" : "text-[#606060] hover:text-[#D4AF37]"}`}
                            title={chat.pinned ? "Unpin" : "Pin"}
                          >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M12 17v5"/><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"/>
                            </svg>
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); startRename(chat); }}
                            className="p-1 text-[#606060] hover:text-[#F5F5F5] transition-colors"
                            title="Rename"
                          >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/>
                              <path d="m15 5 4 4"/>
                            </svg>
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); onDeleteChat(chat.id); }}
                            className="p-1 text-[#606060] hover:text-red-400 transition-colors"
                            title="Delete"
                          >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/>
                              <path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/>
                            </svg>
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ));
          })()}
        </div>

        {/* Footer */}
        <div className="px-4 py-4 border-t border-[#2A2A2A] space-y-3">
          {status === "loading" ? (
            <div className="flex items-center gap-2 px-2">
              <div className="w-7 h-7 rounded-full bg-[#2A2A2A] animate-pulse"/>
              <div className="h-3 w-20 bg-[#2A2A2A] rounded animate-pulse"/>
            </div>
          ) : user ? (
            /* Signed in */
            <div className="space-y-2">
              <div className="flex items-center gap-2 px-2">
                {user.image ? (
                  <img
                    src={user.image}
                    alt={user.name || ""}
                    className="w-7 h-7 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-[#D4AF37] flex items-center justify-center shrink-0">
                    <span className="text-black text-xs font-bold">
                      {user.name?.charAt(0).toUpperCase() ?? "U"}
                    </span>
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-[#F5F5F5] text-xs font-medium truncate">{user.name}</p>
                  <p className="text-[#606060] text-[10px] truncate">{user.email}</p>
                </div>
              </div>
              <button
                onClick={() => signOut()}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[#606060] text-xs
                           hover:text-red-400 hover:bg-[#1A1A1A] transition-all duration-200"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                  <polyline points="16 17 21 12 16 7"/>
                  <line x1="21" y1="12" x2="9" y2="12"/>
                </svg>
                <span>Sign out</span>
              </button>
            </div>
          ) : (
            /* Signed out */
            <button
              onClick={() => setShowLoginModal(true)}
              className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg
                         border border-[#2A2A2A] text-[#A0A0A0] text-sm
                         hover:border-[#D4AF37] hover:text-[#D4AF37] transition-all duration-200"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>
                <polyline points="10 17 15 12 10 7"/>
                <line x1="15" y1="12" x2="3" y2="12"/>
              </svg>
              <span>Sign in</span>
            </button>
          )}

          <p className="text-[#606060] text-xs text-center">Powered by Gemini</p>
        </div>
      </div>
    </>
  );
}