import Highlight from "@tiptap/extension-highlight";
import Paragraph from "@tiptap/extension-paragraph";
import { Markdown } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";

import { PieceHeading } from "./pieceHeading";
import { pieceMarks } from "./pieceMarks";

const SafeParagraph = Paragraph.extend({
  renderMarkdown(node, helpers, context) {
    const markdown = this.parent?.(node, helpers, context) ?? "";
    return markdown.replace(/^(#{1,6})(?=[ \t]|$)/, "\\$1");
  },
});

export function editorExtensions() {
  return [
    StarterKit.configure({
      heading: false,
      paragraph: false,
      link: { openOnClick: false },
      trailingNode: false,
    }),
    SafeParagraph,
    PieceHeading,
    Highlight,
    Markdown,
    pieceMarks(),
  ];
}
