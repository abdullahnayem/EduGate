import { sanitizeHtml } from "@/lib/sanitize";
import { cn } from "@/lib/utils";

interface RichTextProps {
  html: string | null | undefined;
  className?: string;
  /** Shift heading levels down (e.g. 1 turns h2 into h3) so the page outline stays valid. */
  demoteHeadings?: number;
}

/** The single place API-provided HTML is rendered. Always passes through the allow-list sanitizer. */
export function RichText({ html, className, demoteHeadings = 0 }: RichTextProps) {
  if (!html || !html.trim()) return null;
  return <div className={cn("prose-edugate", className)} dangerouslySetInnerHTML={{ __html: sanitizeHtml(html, { demoteHeadings }) }} />;
}
