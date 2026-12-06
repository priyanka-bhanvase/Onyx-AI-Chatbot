export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
}

export interface Chat {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
}
export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
}

export interface Chat {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
  pinned?: boolean; // ← new
}
export interface Attachment {
  name: string;
  kind: "image" | "document";
  mimeType: string;
  previewUrl?: string;    // data URL, used to render image thumbnails
  base64?: string;        // raw base64 (no prefix) — sent to Gemini for images
  extractedText?: string; // parsed text — sent to Gemini for documents
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  attachments?: Attachment[]; // ← new
  feedback?: "up" | "down";
  imageUrl?: string; // base64 data URL for AI-generated images
}

export interface Chat {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
  pinned?: boolean;
}