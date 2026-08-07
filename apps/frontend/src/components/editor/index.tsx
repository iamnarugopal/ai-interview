"use client";

import { useEffect, useRef, useState } from "react";

import { EditorContent, useEditor } from "@tiptap/react";

import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import prettier from "prettier/standalone";
import parserHtml from "prettier/plugins/html";
import Toolbar from "./toolbar";
import { sanitizeEditorHtml } from "./sanitizePastedHtml";
import "./editor.css";

interface JobDescriptionEditorProps {
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  editable?: boolean;
}

function getCleanHtml(editor: { getHTML: () => string }) {
  return sanitizeEditorHtml(editor.getHTML());
}

export default function JobDescriptionEditor({
  value = "",
  onChange,
  placeholder = "Write the job description...",
  editable = true,
}: JobDescriptionEditorProps) {
  const [htmlMode, setHtmlMode] = useState(false);
  const [html, setHtml] = useState("");
  const htmlModeRef = useRef(htmlMode);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    htmlModeRef.current = htmlMode;
  }, [htmlMode]);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const editor = useEditor({
    immediatelyRender: false,

    editable,

    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
      }),

      Underline,

      Link.configure({
        openOnClick: false,
        autolink: true,
        linkOnPaste: true,
      }),

      Placeholder.configure({
        placeholder,
      }),
    ],

    content: value,

    editorProps: {
      attributes: {
        class:
          "job-description-editor tiptap prose prose-invert max-w-none min-h-[350px] px-6 py-5 text-slate-400 focus:outline-hidden",
      },
      transformPastedHTML(html) {
        return sanitizeEditorHtml(html);
      },
    },

    onUpdate({ editor }) {
      if (htmlModeRef.current) return;
      onChangeRef.current?.(getCleanHtml(editor));
    },
  });

  // Keep editor in sync with form value, but never while editing HTML source
  useEffect(() => {
    if (!editor || htmlMode) return;

    if (value !== getCleanHtml(editor)) {
      editor.commands.setContent(value || "", {
        emitUpdate: false,
      });
    }
  }, [value, editor, htmlMode]);

  const handleToggleHtml = async () => {
    if (!editor) return;

    if (htmlMode) {
      // HTML source → visual: apply textarea into TipTap, then leave source mode
      const cleaned = sanitizeEditorHtml(html);
      editor.commands.setContent(cleaned || "", { emitUpdate: false });
      const next = getCleanHtml(editor);
      onChange?.(next);
      setHtml(next);
      setHtmlMode(false);
      return;
    }

    // Visual → HTML source
    const current = getCleanHtml(editor);
    try {
      const formatted = await prettier.format(current || "<p></p>", {
        parser: "html",
        plugins: [parserHtml],
      });
      setHtml(formatted);
    } catch {
      setHtml(current);
    }
    setHtmlMode(true);
  };

  if (!editor) return null;

  return (
    <div className="overflow-hidden rounded-lg border border-white/10 bg-[#0b1218]">
      <Toolbar
        editor={editor}
        htmlMode={htmlMode}
        onToggleHtml={handleToggleHtml}
      />

      {/* Keep TipTap mounted so setContent always applies to a live view */}
      <div className={htmlMode ? "hidden" : "block"}>
        <EditorContent editor={editor} />
      </div>

      {htmlMode && (
        <textarea
          className="min-h-87.5 w-full resize-none border-0 bg-transparent p-5 font-mono text-sm text-slate-300 outline-hidden placeholder:text-slate-500"
          value={html}
          onChange={(e) => setHtml(e.target.value)}
        />
      )}
    </div>
  );
}
