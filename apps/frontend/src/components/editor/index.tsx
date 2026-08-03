"use client";

import { useEffect, useState } from "react";

import { EditorContent, useEditor } from "@tiptap/react";

import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import prettier from "prettier/standalone";
import parserHtml from "prettier/plugins/html";
import Toolbar from "./toolbar";

interface JobDescriptionEditorProps {
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  editable?: boolean;
}

export default function JobDescriptionEditor({
  value = "",
  onChange,
  placeholder = "Write the job description...",
  editable = true,
}: JobDescriptionEditorProps) {
  const [htmlMode, setHtmlMode] = useState(false);
  const [html, setHtml] = useState("");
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
          "prose prose-slate max-w-none min-h-[350px] px-6 py-5 focus:outline-none",
      },
    },

    onUpdate({ editor }) {
      onChange?.(editor.getHTML());
    },
  });

  /**
   * Sync external value
   */
  useEffect(() => {
    if (!editor) return;

    if (value !== editor.getHTML()) {
      editor.commands.setContent(value || "", {
        emitUpdate: false,
      });
    }
  }, [value, editor]);

  const handleToggleHtml = async () => {
    if (!editor) return;

    if (htmlMode) {
      // HTML -> Visual
      editor.commands.setContent(html);
      onChange?.(html);
    } else {
      // Visual -> HTML

      const formatted = await prettier.format(editor.getHTML(), {
        parser: "html",
        plugins: [parserHtml],
      });

      setHtml(formatted);
    }

    setHtmlMode((prev) => !prev);
  };

  if (!editor) return null;

  return (
    <div className="overflow-hidden rounded-lg border bg-background">
      <Toolbar
        editor={editor}
        htmlMode={htmlMode}
        onToggleHtml={handleToggleHtml}
      />

      {htmlMode ? (
        <textarea
          className="min-h-87.5 w-full resize-none border-0 p-5 font-mono text-sm outline-none"
          value={html}
          onChange={(e) => setHtml(e.target.value)}
        />
      ) : (
        <EditorContent editor={editor} />
      )}
    </div>
  );
}
