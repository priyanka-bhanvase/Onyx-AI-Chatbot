import fs from "fs";
import path from "path";

const SHARES_FILE = path.join(process.cwd(), ".shares.json");

interface SharedChat {
  id: string;
  title: string;
  messages: Array<{ role: string; content: string }>;
  createdAt: number;
}

function readShares(): Record<string, SharedChat> {
  try {
    if (fs.existsSync(SHARES_FILE)) return JSON.parse(fs.readFileSync(SHARES_FILE, "utf-8"));
  } catch {}
  return {};
}

function writeShares(shares: Record<string, SharedChat>): void {
  try { fs.writeFileSync(SHARES_FILE, JSON.stringify(shares)); } catch {}
}

export function saveShare(chat: SharedChat): void {
  const shares = readShares();
  shares[chat.id] = chat;
  writeShares(shares);
}

export function getShare(id: string): SharedChat | null {
  return readShares()[id] || null;
}