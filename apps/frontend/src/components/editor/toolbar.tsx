"use client";

import { useState } from "react";

import { Editor, useEditorState } from "@tiptap/react";
import {
  Bold,
  Italic,
  Underline,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Code2,
  Undo2,
  Redo2,
  Link2,
  Eraser,
  Pilcrow,
  ChevronDown,
  CodeXml,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import Tooltip from "@/components/ui/tooltip";

interface Props {
  editor: Editor;
  htmlMode: boolean;
  onToggleHtml: () => void;
}

export default function Toolbar({ editor, htmlMode, onToggleHtml }: Props) {
  const [url, setUrl] = useState("");

  if (!editor) return null;

  const setLink = () => {
    const previousUrl = editor.getAttributes("link").href;

    const link = window.prompt("Enter URL", previousUrl);

    if (link === null) return;

    if (link === "") {
      editor.chain().focus().unsetLink().run();
      return;
    }

    editor.chain().focus().setLink({ href: link }).run();
  };

  const {
    currentHeading,
    isBold,
    isItalic,
    isUnderline,
    isBulletList,
    isOrderedList,
    isBlockquote,
    isLink,
  } = useEditorState({
    editor,
    selector: ({ editor }) => ({
      currentHeading: editor.isActive("heading", { level: 1 })
        ? "Heading 1"
        : editor.isActive("heading", { level: 2 })
          ? "Heading 2"
          : editor.isActive("heading", { level: 3 })
            ? "Heading 3"
            : "Paragraph",

      isBold: editor.isActive("bold"),
      isItalic: editor.isActive("italic"),
      isUnderline: editor.isActive("underline"),
      isBulletList: editor.isActive("bulletList"),
      isOrderedList: editor.isActive("orderedList"),
      isBlockquote: editor.isActive("blockquote"),
      isLink: editor.isActive("link"),
    }),
  });

  return (
    <div className="sticky top-0 z-10 flex flex-wrap items-center gap-1 rounded-t-xl border-b border-white/10 bg-[#111a22] p-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="min-w-42.5 justify-between">
            {currentHeading}
            <ChevronDown className="size-4" />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent>
          <DropdownMenuItem
            onClick={() => editor.chain().focus().setParagraph().run()}
          >
            Paragraph
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() =>
              editor.chain().focus().toggleHeading({ level: 1 }).run()
            }
          >
            <Heading1 className="mr-2 size-4" />
            Heading 1
          </DropdownMenuItem>

          <DropdownMenuItem
            onClick={() =>
              editor.chain().focus().toggleHeading({ level: 2 }).run()
            }
          >
            <Heading2 className="mr-2 size-4" />
            Heading 2
          </DropdownMenuItem>

          <DropdownMenuItem
            onClick={() =>
              editor.chain().focus().toggleHeading({ level: 3 }).run()
            }
          >
            <Heading3 className="mr-2 size-4" />
            Heading 3
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <div className="mx-1 h-6 w-px bg-border" />

      {/* Bold */}

      <Tooltip title="Bold">
        <Button
          type="button"
          size="icon"
          variant={isBold ? "secondary" : "ghost"}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold className="size-4" />
        </Button>
      </Tooltip>

      {/* Italic */}

      <Tooltip title="Italic">
        <Button
          type="button"
          size="icon"
          variant={isItalic ? "secondary" : "ghost"}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic className="size-4" />
        </Button>
      </Tooltip>

      {/* Underline */}

      <Tooltip title="Underline">
        <Button
          type="button"
          size="icon"
          variant={isUnderline ? "secondary" : "ghost"}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          <Underline className="size-4" />
        </Button>
      </Tooltip>

      <div className="mx-1 h-6 w-px bg-border" />

      {/* Bullet */}

      <Tooltip title="Bullet List">
        <Button
          type="button"
          size="icon"
          variant={isBulletList ? "secondary" : "ghost"}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List className="size-4" />
        </Button>
      </Tooltip>

      {/* Ordered */}

      <Tooltip title="Numbered List">
        <Button
          type="button"
          size="icon"
          variant={isOrderedList ? "secondary" : "ghost"}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className="size-4" />
        </Button>
      </Tooltip>

      <div className="mx-1 h-6 w-px bg-border" />

      {/* Quote */}

      <Tooltip title="Quote">
        <Button
          type="button"
          size="icon"
          variant={isBlockquote ? "secondary" : "ghost"}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          <Quote className="size-4" />
        </Button>
      </Tooltip>

      {/* Code */}

      {/* Link */}

      <Tooltip title="Insert Link">
        <Button
          type="button"
          size="icon"
          variant={isLink ? "secondary" : "ghost"}
          onClick={setLink}
        >
          <Link2 className="size-4" />
        </Button>
      </Tooltip>

      <Tooltip title="HTML Source">
        <Button
          type="button"
          size="icon"
          variant={htmlMode ? "secondary" : "ghost"}
          onClick={onToggleHtml}
        >
          <CodeXml className="size-4" />
        </Button>
      </Tooltip>

      <div className="flex-1" />

      {/* Clear */}

      <Tooltip title="Clear Formatting">
        <Button
          type="button"
          size="icon"
          variant="ghost"
          onClick={() =>
            editor.chain().focus().unsetAllMarks().clearNodes().run()
          }
        >
          <Eraser className="size-4" />
        </Button>
      </Tooltip>
    </div>
  );
}
