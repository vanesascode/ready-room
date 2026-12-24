import {
  Extension,
  type MarkdownLexerConfiguration,
  type MarkdownToken,
} from "@tiptap/core";

const CODE_SPAN = /^(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)/;

export function readHtmlMark(
  type: string,
  tag: string,
  src: string,
  lexer: MarkdownLexerConfiguration,
): MarkdownToken | undefined {
  const opening = new RegExp(`^<${tag}(?:\\s[^>]*)?>`, "i").exec(src)?.[0];
  if (!opening) {
    return undefined;
  }
  const delimiters = new RegExp(`\\\\[\\s\\S]|\`+|</${tag}>`, "gi");
  delimiters.lastIndex = opening.length;
  for (let match = delimiters.exec(src); match; match = delimiters.exec(src)) {
    if (match[0].startsWith("`")) {
      const code = CODE_SPAN.exec(src.slice(match.index));
      if (code) {
        delimiters.lastIndex = match.index + code[0].length;
      }
    } else if (match[0].startsWith("<")) {
      const text = src.slice(opening.length, match.index);
      return {
        type,
        raw: src.slice(0, delimiters.lastIndex),
        text,
        opening,
        tokens: lexer.inlineTokens(text),
      };
    }
  }
  return undefined;
}

export function htmlMark(mark: string, tag: string) {
  const name = `${mark}Html`;
  return Extension.create({
    name,
    markdownTokenName: name,
    markdownTokenizer: {
      name,
      level: "inline",
      start: (src) => src.toLowerCase().indexOf(`<${tag}`),
      tokenize: (src, _tokens, lexer) => readHtmlMark(name, tag, src, lexer),
    },
    parseMarkdown: (token, helpers) =>
      helpers.applyMark(mark, helpers.parseInline(token.tokens ?? [])),
  });
}
