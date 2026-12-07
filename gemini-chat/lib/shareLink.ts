import LZString from "lz-string";
import { Message } from "@/types";

// Chat -> short URL-safe string
export function encodeChat(title: string, messages: Message[]): string {
  const json = JSON.stringify({
    t: title,
    m: messages.map((m) => ({ r: m.role, c: m.content })),
  });
  return LZString.compressToEncodedURIComponent(json);
}

// URL-safe string -> chat (or null if the link is broken)
export function decodeChat(data: string) {
  const json = LZString.decompressFromEncodedURIComponent(data);
  if (!json) return null;
  const parsed = JSON.parse(json);
  return {
    title: parsed.t as string,
    messages: parsed.m.map((x: { r: string; c: string }) => ({
      role: x.r,
      content: x.c,
    })) as { role: "user" | "assistant"; content: string }[],
  };
}