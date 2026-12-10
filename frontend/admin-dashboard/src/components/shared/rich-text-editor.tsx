"use client";

import { useEffect, useId, useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import type { Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import { Bold, Eye, Heading2, Heading3, Heading4, ImageIcon, Italic, Link2, List, ListOrdered, Minus, Pilcrow, Quote, Redo2, Table2, Underline as UnderlineIcon, Undo2, Unlink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/dialog";
import { Input } from "@/components/ui/form";
import { cn } from "@/components/ui/cn";
import { mediaUrl } from "@/lib/config";
import { MediaPicker } from "./media-picker";
import { RichText } from "./rich-text";

function ToolbarButton({ label, active, disabled, onClick, children }: { label: string; active?: boolean; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" title={label} aria-label={label} aria-pressed={active} disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={onClick}
      className={cn("inline-flex h-8 w-8 items-center justify-center rounded text-navy-900 transition-colors hover:bg-navy-100 disabled:opacity-35", active && "bg-navy-900 text-white hover:bg-navy-800")}>
      {children}
    </button>
  );
}
const Sep = () => <span aria-hidden="true" className="mx-1 h-5 w-px bg-navy-100" />;

function isSafeHref(url: string): boolean {
  try { return ["http:", "https:", "mailto:", "tel:"].includes(new URL(url).protocol); } catch { return false; }
}

function Toolbar({ editor, onImage, onLink, preview, onPreview }: { editor: Editor; onImage: () => void; onLink: () => void; preview: boolean; onPreview: () => void }) {
  // Re-render the toolbar when the selection / marks change.
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"), italic: e.isActive("italic"), underline: e.isActive("underline"), paragraph: e.isActive("paragraph"),
      h2: e.isActive("heading", { level: 2 }), h3: e.isActive("heading", { level: 3 }), h4: e.isActive("heading", { level: 4 }),
      bullet: e.isActive("bulletList"), ordered: e.isActive("orderedList"), quote: e.isActive("blockquote"), link: e.isActive("link"), table: e.isActive("table"),
      canUndo: e.can().undo(), canRedo: e.can().redo(),
    }),
  });
  const run = (fn: (c: ReturnType<Editor["chain"]>) => ReturnType<Editor["chain"]>) => () => { fn(editor.chain().focus()).run(); };
  const tableBtn = "rounded px-1.5 py-1 text-xs font-medium hover:bg-navy-100";
  return (
    <div role="toolbar" aria-label="Formatting" className="flex flex-wrap items-center gap-0.5 border-b border-navy-100 bg-navy-50/70 px-1.5 py-1">
      <ToolbarButton label="Bold" active={s.bold} onClick={run((c) => c.toggleBold())}><Bold className="h-4 w-4" /></ToolbarButton>
      <ToolbarButton label="Italic" active={s.italic} onClick={run((c) => c.toggleItalic())}><Italic className="h-4 w-4" /></ToolbarButton>
      <ToolbarButton label="Underline" active={s.underline} onClick={run((c) => c.toggleUnderline())}><UnderlineIcon className="h-4 w-4" /></ToolbarButton>
      <Sep />
      <ToolbarButton label="Paragraph" active={s.paragraph} onClick={run((c) => c.setParagraph())}><Pilcrow className="h-4 w-4" /></ToolbarButton>
      <ToolbarButton label="Heading 2" active={s.h2} onClick={run((c) => c.toggleHeading({ level: 2 }))}><Heading2 className="h-4 w-4" /></ToolbarButton>
      <ToolbarButton label="Heading 3" active={s.h3} onClick={run((c) => c.toggleHeading({ level: 3 }))}><Heading3 className="h-4 w-4" /></ToolbarButton>
      <ToolbarButton label="Heading 4" active={s.h4} onClick={run((c) => c.toggleHeading({ level: 4 }))}><Heading4 className="h-4 w-4" /></ToolbarButton>
      <Sep />
      <ToolbarButton label="Bulleted list" active={s.bullet} onClick={run((c) => c.toggleBulletList())}><List className="h-4 w-4" /></ToolbarButton>
      <ToolbarButton label="Numbered list" active={s.ordered} onClick={run((c) => c.toggleOrderedList())}><ListOrdered className="h-4 w-4" /></ToolbarButton>
      <ToolbarButton label="Quote" active={s.quote} onClick={run((c) => c.toggleBlockquote())}><Quote className="h-4 w-4" /></ToolbarButton>
      <ToolbarButton label="Horizontal rule" onClick={run((c) => c.setHorizontalRule())}><Minus className="h-4 w-4" /></ToolbarButton>
      <Sep />
      <ToolbarButton label="Add or edit link" active={s.link} onClick={onLink}><Link2 className="h-4 w-4" /></ToolbarButton>
      <ToolbarButton label="Remove link" disabled={!s.link} onClick={run((c) => c.unsetLink())}><Unlink className="h-4 w-4" /></ToolbarButton>
      <ToolbarButton label="Insert image from media library" onClick={onImage}><ImageIcon className="h-4 w-4" /></ToolbarButton>
      <ToolbarButton label="Insert table" onClick={run((c) => c.insertTable({ rows: 3, cols: 3, withHeaderRow: true }))}><Table2 className="h-4 w-4" /></ToolbarButton>
      {s.table && (
        <>
          <Sep />
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={run((c) => c.addRowAfter())} className={cn(tableBtn, "text-navy-800")}>+ Row</button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={run((c) => c.addColumnAfter())} className={cn(tableBtn, "text-navy-800")}>+ Column</button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={run((c) => c.deleteRow())} className={cn(tableBtn, "text-red-700")}>− Row</button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={run((c) => c.deleteColumn())} className={cn(tableBtn, "text-red-700")}>− Column</button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={run((c) => c.deleteTable())} className={cn(tableBtn, "text-red-700")}>Delete table</button>
        </>
      )}
      <div className="ml-auto flex items-center gap-0.5">
        <ToolbarButton label="Undo" disabled={!s.canUndo} onClick={run((c) => c.undo())}><Undo2 className="h-4 w-4" /></ToolbarButton>
        <ToolbarButton label="Redo" disabled={!s.canRedo} onClick={run((c) => c.redo())}><Redo2 className="h-4 w-4" /></ToolbarButton>
        <Sep />
        <button type="button" aria-pressed={preview} onClick={onPreview} className={cn("inline-flex h-8 items-center gap-1.5 rounded px-2 text-xs font-semibold", preview ? "bg-gold-500 text-navy-950" : "text-navy-900 hover:bg-navy-100")}>
          <Eye className="h-4 w-4" aria-hidden="true" />Preview
        </button>
      </div>
    </div>
  );
}

/**
 * Rich-text editor for blog / destination / university HTML. The editor's schema only allows the tags the API
 * accepts (the API still sanitises on save), links are limited to http(s)/mailto/tel, and "Preview" shows the
 * content exactly as it will be rendered after passing through the same allow-list sanitiser.
 */
export function RichTextEditor({ label, value, onChange, hint, error, required, minHeight = "14rem" }: {
  label: string; value: string; onChange: (html: string) => void; hint?: string; error?: string; required?: boolean; minHeight?: string;
}) {
  const id = useId();
  const lastEmitted = useRef(value);
  const [preview, setPreview] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkError, setLinkError] = useState<string | undefined>();

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        strike: false, code: false, codeBlock: false,
        link: { openOnClick: false, autolink: false, defaultProtocol: "https", protocols: ["mailto", "tel"], isAllowedUri: (url) => isSafeHref(url), HTMLAttributes: { rel: "noopener noreferrer nofollow", target: "_blank" } },
      }),
      Image.configure({ allowBase64: false, HTMLAttributes: { loading: "lazy" } }),
      Table.configure({ resizable: false }),
      TableRow, TableHeader, TableCell,
    ],
    content: value || "",
    editorProps: { attributes: { class: "eg-prose", "aria-labelledby": `${id}-label`, "aria-multiline": "true", role: "textbox", style: `min-height:${minHeight}` } },
    onUpdate: ({ editor: e }) => {
      const html = e.isEmpty ? "" : e.getHTML();
      lastEmitted.current = html;
      onChange(html);
    },
  });

  // Keep the editor in sync when the form is reset / loaded with new data.
  useEffect(() => {
    if (editor && value !== lastEmitted.current) {
      lastEmitted.current = value;
      editor.commands.setContent(value || "", { emitUpdate: false });
    }
  }, [value, editor]);

  const openLink = () => {
    if (!editor) return;
    setLinkUrl((editor.getAttributes("link").href as string | undefined) ?? "https://");
    setLinkError(undefined);
    setLinkOpen(true);
  };
  const applyLink = () => {
    if (!editor) return;
    const url = linkUrl.trim();
    if (!isSafeHref(url)) { setLinkError("Enter a full URL starting with https://, mailto: or tel:"); return; }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
    setLinkOpen(false);
  };

  return (
    <div>
      <div className="mb-1 flex items-center gap-1 text-[13px] font-medium text-navy-900">
        <span id={`${id}-label`}>{label}</span>
        {required && <span className="text-red-600" aria-hidden="true">*</span>}
      </div>
      <div className={cn("overflow-hidden rounded-md border bg-white focus-within:outline-2 focus-within:outline-navy-700", error ? "border-red-500" : "border-navy-200")}>
        {editor ? <Toolbar editor={editor} onImage={() => setPickerOpen(true)} onLink={openLink} preview={preview} onPreview={() => setPreview((p) => !p)} /> : <div className="h-10 border-b border-navy-100 bg-navy-50/70" />}
        {preview
          ? <div className="px-3.5 py-3" style={{ minHeight }} aria-label="Preview of sanitised content"><RichText html={value} /></div>
          : <EditorContent editor={editor} />}
      </div>
      {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      {error && <p role="alert" className="mt-1 text-xs font-medium text-red-700">{error}</p>}

      <MediaPicker open={pickerOpen} onClose={() => setPickerOpen(false)} title="Insert image"
        onSelect={(m) => { editor?.chain().focus().setImage({ src: mediaUrl(m.url), alt: m.altText ?? "" }).run(); setPickerOpen(false); }} />

      <Modal open={linkOpen} onClose={() => setLinkOpen(false)} title="Link" size="sm" layer={2}
        footer={<><Button variant="secondary" onClick={() => setLinkOpen(false)}>Cancel</Button><Button onClick={applyLink}>Apply link</Button></>}>
        <form onSubmit={(e) => { e.preventDefault(); applyLink(); }}>
          <Input label="URL" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} error={linkError} data-autofocus inputMode="url" />
        </form>
      </Modal>
    </div>
  );
}
