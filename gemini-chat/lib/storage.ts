import { Chat } from "@/types";

const STORAGE_KEY = "onyx-chats";

export function loadChats(): Chat[] {
  if (typeof window === "undefined") return [];
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];
    const parsed: Chat[] = JSON.parse(saved);
    // backfill `pinned` for chats saved before this field existed
    return parsed.map((c) => ({ ...c, pinned: c.pinned ?? false }));
  } catch {
    return [];
  }
}

export function saveChats(chats: Chat[]): void {
  if (typeof window === "undefined") return;
  try {
    if (chats.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {}
}

export interface ChatGroup {
  label: string;
  chats: Chat[];
}

export function groupChatsByDate(chats: Chat[]): ChatGroup[] {
  const pinned = [...chats.filter((c) => c.pinned)].sort((a, b) => b.updatedAt - a.updatedAt);
  const unpinned = [...chats.filter((c) => !c.pinned)].sort((a, b) => b.updatedAt - a.updatedAt);

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 86_400_000;
  const startOfWeek = startOfToday - 6 * 86_400_000;

  const today: Chat[] = [];
  const yesterday: Chat[] = [];
  const lastWeek: Chat[] = [];
  const older: Chat[] = [];

  for (const chat of unpinned) {
    if (chat.updatedAt >= startOfToday) today.push(chat);
    else if (chat.updatedAt >= startOfYesterday) yesterday.push(chat);
    else if (chat.updatedAt >= startOfWeek) lastWeek.push(chat);
    else older.push(chat);
  }

  const groups: ChatGroup[] = [];
  if (pinned.length) groups.push({ label: "Pinned", chats: pinned });
  if (today.length) groups.push({ label: "Today", chats: today });
  if (yesterday.length) groups.push({ label: "Yesterday", chats: yesterday });
  if (lastWeek.length) groups.push({ label: "Previous 7 Days", chats: lastWeek });
  if (older.length) groups.push({ label: "Older", chats: older });

  return groups;
}