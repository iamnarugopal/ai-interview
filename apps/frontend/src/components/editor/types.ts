import { Editor } from "@tiptap/react";

export interface JobDescriptionEditorProps {
  value?: string;
  onChange?: (html: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

export interface ToolbarProps {
  editor: Editor;
}