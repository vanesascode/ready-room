import { markInputRule, markPasteRule } from "@tiptap/core";
import Bold, {
  starInputRegex as boldTyped,
  starPasteRegex as boldPasted,
} from "@tiptap/extension-bold";
import Highlight from "@tiptap/extension-highlight";
import Italic, {
  starInputRegex as italicTyped,
  starPasteRegex as italicPasted,
} from "@tiptap/extension-italic";
import Paragraph from "@tiptap/extension-paragraph";
import { TableKit } from "@tiptap/extension-table";
import StarterKit from "@tiptap/starter-kit";

import {
  DEFAULT_HIGHLIGHT,
  highlightColor,
  highlightVariable,
} from "./highlightColors";
import { htmlMark, readHtmlMark } from "./htmlMarks";
import { indentExtensions } from "./indent";
import { LITERAL_EQUALS, LiteralEqualsMarkdown } from "./literalEquals";
import { LiteralUnderscores } from "./literalUnderscores";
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

const StarOnlyBold = Bold.extend({
  addInputRules() {
    return [markInputRule({ find: boldTyped, type: this.type })];
  },
  addPasteRules() {
    return [markPasteRule({ find: boldPasted, type: this.type })];
  },
});

const StarOnlyItalic = Italic.extend({
  addInputRules() {
    return [markInputRule({ find: italicTyped, type: this.type })];
  },
  addPasteRules() {
    return [markPasteRule({ find: italicPasted, type: this.type })];
  },
});

const BLUE_HIGHLIGHT = /^==(?![\s=])((?:[^=]|=(?!=))*[^=\s])==/;
const UNSAFE_IN_BLUE = new RegExp(
  `^[=${LITERAL_EQUALS}]|[=${LITERAL_EQUALS}]$`,
);
const HIGHLIGHT_TYPED = /(?:^|\s)(==(?!\s)([^=]*[^=\s])==)$/;
const HIGHLIGHT_PASTED = /(?:^|\s)(==(?!\s)([^=]*[^=\s])==)(?!=)/g;
const WRITTEN_AS_LINK = /^(https?:\/\/|www\.|mailto:)|@/i;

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
            style: `--highlight: ${highlightVariable(color)}`,
          };
        },
      },
    };
  },
  addInputRules() {
    return [markInputRule({ find: HIGHLIGHT_TYPED, type: this.type })];
  },
  addPasteRules() {
    return [markPasteRule({ find: HIGHLIGHT_PASTED, type: this.type })];
  },
  markdownTokenizer: {
    name: "highlight",
    level: "inline",
    start: (src) => src.search(/==|<mark/i),
    tokenize(src, _tokens, lexer) {
      const blue = BLUE_HIGHLIGHT.exec(src);
      return blue
        ? {
            type: "highlight",
            raw: blue[0],
            text: blue[1],
            tokens: lexer.inlineTokens(blue[1]),
          }
        : readHtmlMark("highlight", "mark", src, lexer);
    },
  },
  parseMarkdown(token, helpers) {
    const color = /data-color="([^"]*)"/i.exec(String(token.opening ?? ""));
    return helpers.applyMark(
      "highlight",
      helpers.parseInline(token.tokens ?? []),
      { color: highlightColor(color?.[1]) },
    );
  },
  renderMarkdown(node, helpers, context) {
    const color = highlightColor(node.attrs?.color);
    const text = helpers.renderChildren(node);
    const plainText = String(context.meta?.markText ?? "");
    return color === DEFAULT_HIGHLIGHT && !UNSAFE_IN_BLUE.test(plainText)
      ? `==${text}==`
      : `<mark data-color="${color}">${text}</mark>`;
  },
});

export function editorExtensions() {
  return [
    StarOnlyBold,
    StarOnlyItalic,
    StarterKit.configure({
      bold: false,
      italic: false,
      heading: false,
      paragraph: false,
      link: {
        openOnClick: false,
        shouldAutoLink: (url) => WRITTEN_AS_LINK.test(url),
      },
      trailingNode: false,
    }),
    SafeParagraph,
    PieceHeading,
    ColoredHighlight,
    htmlMark("bold", "strong"),
    htmlMark("italic", "em"),
    TableKit,
    ...indentExtensions,
    LiteralUnderscores,
    LiteralEqualsMarkdown,
    pieceMarks(),
  ];
}
