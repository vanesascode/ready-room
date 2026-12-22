import Highlight from "@tiptap/extension-highlight";
import Paragraph from "@tiptap/extension-paragraph";
import { TableKit } from "@tiptap/extension-table";
import { Markdown } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";

import {
  DEFAULT_HIGHLIGHT,
  highlightColor,
  paletteVariable,
} from "./highlightColors";
import { PieceHeading } from "./pieceHeading";
import { pieceMarks } from "./pieceMarks";

const SafeParagraph = Paragraph.extend({
  renderMarkdown(node, helpers, context) {
    const markdown = this.parent?.(node, helpers, context) ?? "";
    return markdown
      .replace(/^([-=*_])(?=[-=*_ \t]*$)/gm, "\\$1")
      .replace(/^(#{1,6}|[+\-*])(?=[ \t]|$)/gm, "\\$1")
      .replace(/^(\d+|[a-zA-Z]{1,3})([.)])(?=[ \t]|$)/gm, "$1\\$2");
  },
});

const ColoredHighlight = Highlight.extend({
  addAttributes() {
    return {
      color: {
        default: DEFAULT_HIGHLIGHT,
        parseHTML: (element) =>
          highlightColor(element.getAttribute("data-color")),
        renderHTML: (attributes) => {
          const color = highlightColor(attributes.color);
          return {
            "data-color": color,
            style: `--highlight: ${paletteVariable(color)}`,
          };
        },
      },
    };
  },
  renderMarkdown(node, helpers) {
    const color = highlightColor(node.attrs?.color);
    const text = helpers.renderChildren(node);
    return color === DEFAULT_HIGHLIGHT
      ? `==${text}==`
      : `<mark data-color="${color}">${text}</mark>`;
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
    ColoredHighlight,
    TableKit,
    Markdown,
    pieceMarks(),
  ];
}
