export function stripMarkdown(md: string): string {
  return md
    .replace(/```[\w-]*\n?([\s\S]*?)```/g, "$1")      // code fences
    .replace(/`([^`]+)`/g, "$1")                       // inline code
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")          // images
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1 ($2)")    // links
    .replace(/^#{1,6}\s+/gm, "")                       // headings
    .replace(/^\s*[-*+]\s+/gm, "• ")                   // bullets
    .replace(/\*\*(.+?)\*\*/g, "$1")                   // bold
    .replace(/\*(.+?)\*/g, "$1")                       // italic
    .replace(/~~(.+?)~~/g, "$1")                       // strikethrough
    .replace(/^>\s?/gm, "")                            // quotes
    .replace(/^\s*---+\s*$/gm, "")                     // horizontal rules
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}