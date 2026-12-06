import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { messages } = await req.json();

    if (!messages || messages.length === 0) {
      return NextResponse.json({ error: "No messages provided" }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "API key not configured" }, { status: 500 });
    }

    const contents = messages.map((msg: any) => {
      const parts: any[] = [];

      // Text + extracted text from DOCX/TXT documents
  const docContext = (msg.attachments || [])
    .filter((a: any) => a.kind === "document" && a.extractedText)
    .map((a: any) => `\n\n[Attached file: ${a.name}]\n${a.extractedText}`)
    .join("");

      parts.push({ text: msg.content + docContext });

      // Images and PDFs as inline data — Gemini reads both natively
  for (const att of msg.attachments || []) {
    if (att.base64 && (att.kind === "image" || att.mimeType === "application/pdf")) {
      parts.push({ inlineData: { mimeType: att.mimeType, data: att.base64 } });
    }
  }

      return {
        role: msg.role === "assistant" ? "model" : "user",
        parts,
      };
    });

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents,
        systemInstruction: {
          parts: [{ text: "You are Onyx AI, a sophisticated and helpful AI assistant. Format responses with markdown — use code blocks for code, bold for emphasis, and bullet points for lists." }]
        },
        generationConfig: {
          temperature: 0.9,
          maxOutputTokens: 2048,
        },
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error?.message || `API error ${response.status}`);
    }

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error("Empty response from API");

    return NextResponse.json({ content: text });

  } catch (error: any) {
    console.error("Gemini API error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}