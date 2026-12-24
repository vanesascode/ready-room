import { Extension } from "@tiptap/core";

export const LiteralUnderscores = Extension.create({
  name: "literalUnderscores",
  markdownTokenizer: {
    name: "literalUnderscores",
    level: "inline",
    start: (src) => src.search(/(?<![\p{L}\p{N}])_/u),
    tokenize(src) {
      const run = /^_+/.exec(src)?.[0];
      return run ? { type: "text", raw: run, text: run } : undefined;
    },
  },
});
