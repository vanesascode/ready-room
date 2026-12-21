import { textblockTypeInputRule } from "@tiptap/core";
import Heading from "@tiptap/extension-heading";

import { PIECE_HEADING } from "../pieces/pieces";

export const PieceHeading = Heading.extend({
  marks: "bold italic strike code highlight link",
  addAttributes() {
    return {
      ...this.parent?.(),
      pieceId: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-piece"),
        renderHTML: (attributes) =>
          attributes.pieceId ? { "data-piece": attributes.pieceId } : {},
      },
    };
  },
  addInputRules() {
    return [1, 3, 4, 5, 6].map((level) =>
      textblockTypeInputRule({
        find: new RegExp(`^(#{${level}})\\s$`),
        type: this.type,
        getAttributes: { level },
      }),
    );
  },
  parseMarkdown(token, helpers) {
    const level = token.depth || 1;
    const tokens = token.tokens ?? [];
    const first = tokens[0];
    const match =
      level === 2 && first?.type === "text"
        ? PIECE_HEADING.exec(token.text ?? "")
        : null;
    if (!match) {
      return helpers.createNode(
        "heading",
        { level },
        helpers.parseInline(tokens),
      );
    }
    const title = (first.text ?? "").slice(match[0].length);
    const rest =
      title === ""
        ? tokens.slice(1)
        : [{ ...first, raw: title, text: title }, ...tokens.slice(1)];
    return helpers.createNode(
      "heading",
      { level, pieceId: match[1] },
      helpers.parseInline(rest),
    );
  },
  renderMarkdown(node, helpers) {
    const level = node.attrs?.level
      ? parseInt(node.attrs.level as string, 10)
      : 1;
    const marks = "#".repeat(level);
    const id = node.attrs?.pieceId as string | null;
    const rendered = node.content ? helpers.renderChildren(node.content) : "";
    const title = id ? rendered.replace(/(^|[ \t])(#+)$/, "$1\\$2") : rendered;
    if (id) {
      return title === "" ? `${marks} ${id}` : `${marks} ${id} ${title}`;
    }
    return node.content ? `${marks} ${title}` : "";
  },
});
