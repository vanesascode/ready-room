import type { JSONContent } from "@tiptap/core";
import { Markdown } from "@tiptap/markdown";

import { applyIndentMarks, withIndentMarks } from "./indent";

export const LITERAL_EQUALS = "\uE010";

function protect(node: JSONContent): JSONContent {
  if (
    node.type === "codeBlock" ||
    node.marks?.some((mark) => mark.type === "code")
  ) {
    return node;
  }
  return {
    ...node,
    ...(node.text && {
      text: node.text.replace(/={2,}/g, (run) =>
        LITERAL_EQUALS.repeat(run.length),
      ),
    }),
    ...(node.content && { content: node.content.map(protect) }),
  };
}

export const LiteralEqualsMarkdown = Markdown.extend({
  onBeforeCreate(event) {
    this.parent?.(event);
    const content = this.editor.options.content;
    if (content && typeof content === "object" && !Array.isArray(content)) {
      this.editor.options.content = applyIndentMarks(content as JSONContent);
    }
    this.editor.getMarkdown = () =>
      this.storage.manager
        .serialize(protect(withIndentMarks(this.editor.getJSON())))
        .replaceAll(LITERAL_EQUALS, "\\=");
  },
});
