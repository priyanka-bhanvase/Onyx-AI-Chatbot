import { NextRequest, NextResponse } from "next/server";
import { saveShare, getShare } from "@/lib/shares";

export async function POST(req: NextRequest) {
  try {
    const { id, title, messages } = await req.json();
    saveShare({ id, title, messages, createdAt: Date.now() });

    const host = req.headers.get("host") || "localhost:3000";
    const protocol = host.startsWith("localhost") ? "http" : "https";
    return NextResponse.json({ url: `${protocol}://${host}/share/${id}` });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "No ID" }, { status: 400 });
  const chat = getShare(id);
  if (!chat) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(chat);
}