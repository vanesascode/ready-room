import { Extension, type JSONContent } from "@tiptap/core";
import type { Node as ProseNode } from "@tiptap/pm/model";
import { Plugin, type EditorState, type Transaction } from "@tiptap/pm/state";

export const MAX_INDENT = 5;
const LISTS = ["bulletList", "orderedList"];
const INDENTABLE = ["paragraph", "blockquote", ...LISTS];
const CODE_TAB = "    ";
const MARK = /^<!-- sangria: (\d+) -->[ \t]*(?=\n|$)/;
const MARK_LINE = /^<!-- sangria: \d+ -->[ \t]*$/m;

const levelFrom = (value: unknown) =>
  Math.min(MAX_INDENT, Math.max(0, Math.trunc(Number(value)) || 0));

export function withIndentMarks(doc: JSONContent): JSONContent {
  let previous: JSONContent | null = null;
  const content = doc.content?.flatMap((node) => {
    if (!node.content?.length) {
      return [node];
    }
    const indent: number = node.attrs?.indent ?? 0;
    const wouldJoin =
      LISTS.includes(node.type ?? "") &&
      previous?.type === node.type &&
      previous?.attrs?.indent > 0;
    previous = node;
    return indent > 0 || wouldJoin
      ? [{ type: "indentMark", attrs: { indent } }, node]
      : [node];
  });
  return { ...doc, content };
}

const dropNestedMarks = (node: JSONContent): JSONContent =>
  node.type === "indentMark"
    ? { type: "paragraph" }
    : {
        ...node,
        ...(node.content && { content: node.content.map(dropNestedMarks) }),
      };

export function applyIndentMarks(doc: JSONContent): JSONContent {
  let indent = 0;
  const content: JSONContent[] = [];
  for (const block of doc.content ?? []) {
    if (block.type === "indentMark") {
      indent = levelFrom(block.attrs?.indent);
      continue;
    }
    const node = dropNestedMarks(block);
    content.push(
      indent && INDENTABLE.includes(node.type ?? "")
        ? { ...node, attrs: { ...node.attrs, indent } }
        : node,
    );
    indent = 0;
  }
  return { ...doc, content };
}

const IndentMark = Extension.create({
  name: "indentMark",
  markdownTokenizer: {
    name: "indentMark",
    level: "block",
    start: (src) => src.search(MARK_LINE),
    tokenize(src) {
      const mark = MARK.exec(src);
      return mark
        ? { type: "indentMark", raw: mark[0], indent: mark[1] }
        : undefined;
    },
  },
  parseMarkdown: (token) => ({
    type: "indentMark",
    attrs: { indent: levelFrom(token.indent) },
  }),
  renderMarkdown: (node) => `<!-- sangria: ${node.attrs?.indent} -->`,
});

type Block = { node: ProseNode; pos: number };

function selectedBlocks({ doc, selection }: EditorState): Block[] {
  const { $from, $to, empty } = selection;
  const first = $from.index(0);
  const endsBeforeText =
    !empty && $to.depth > 0 && $to.pos - $to.before(1) === $to.depth;
  const last = Math.max(first, $to.index(0) - (endsBeforeText ? 1 : 0));
  const blocks: Block[] = [];
  doc.forEach((node, pos, index) => {
    if (index >= first && index <= last) {
      blocks.push({ node, pos });
    }
  });
  return blocks;
}

function movesWhole(state: EditorState, block: ProseNode, step: 1 | -1) {
  const { $from, $to } = state.selection;
  let listDepth = 0;
  for (let depth = $from.depth; depth > 0; depth -= 1) {
    const { name } = $from.node(depth).type;
    if (name === "tableCell" || name === "tableHeader") {
      return false;
    }
    if (LISTS.includes(name)) {
      listDepth = depth;
    }
  }
  if (listDepth === 0) {
    return true;
  }
  const endsInList =
    $to.depth >= listDepth && $to.node(listDepth) === $from.node(listDepth);
  if (!endsInList && listDepth > 1) {
    return true;
  }
  const inTopItems =
    $from.depth === listDepth + 2 ||
    !endsInList ||
    $from.index(listDepth) !== $to.index(listDepth);
  return (
    inTopItems &&
    (step === 1 ? $from.index(listDepth) === 0 : block.attrs.indent > 0)
  );
}

function shiftCode(state: EditorState, step: 1 | -1): Transaction | null {
  const { $from, $to, from, to, empty } = state.selection;
  if (!$from.parent.type.spec.code || !$from.sameParent($to)) {
    return null;
  }
  const { tr } = state;
  if (empty && step === 1) {
    return tr.insertText(CODE_TAB, from);
  }
  let start = $from.start();
  for (const line of $from.parent.textContent.split("\n")) {
    const touched =
      start + line.length >= from && (start < to || start <= from);
    if (touched && step === 1) {
      tr.insertText(CODE_TAB, tr.mapping.map(start));
    } else if (touched) {
      const spaces = /^ {0,4}/.exec(line)![0].length;
      tr.delete(tr.mapping.map(start), tr.mapping.map(start + spaces));
    }
    start += line.length + 1;
  }
  return tr;
}

function shiftBlocks(state: EditorState, step: 1 | -1): Transaction | null {
  const selected = selectedBlocks(state);
  if (selected.length === 1 && !movesWhole(state, selected[0].node, step)) {
    return null;
  }
  const blocks = selected.filter(
    ({ node }) =>
      INDENTABLE.includes(node.type.name) &&
      (step === 1 || node.attrs.indent > 0),
  );
  if (
    blocks.length === 0 ||
    blocks.some(({ node }) => node.attrs.indent + step > MAX_INDENT)
  ) {
    return null;
  }
  const { tr } = state;
  blocks.forEach(({ node, pos }) =>
    tr.setNodeAttribute(pos, "indent", node.attrs.indent + step),
  );
  return tr;
}

export function indentAt({ doc, selection }: EditorState): number {
  return doc.maybeChild(selection.$from.index(0))?.attrs.indent ?? 0;
}

export function keepIndent(tr: Transaction, indent: number) {
  const { from, to } = tr.selection;
  tr.doc.nodesBetween(from, to, (node, pos) => {
    if (indent > 0 && node.type.name === "paragraph" && !node.attrs.indent) {
      tr.setNodeAttribute(pos, "indent", indent);
    }
    return false;
  });
  return true;
}

function moveNestedIndents(state: EditorState): Transaction | null {
  const { tr } = state;
  state.doc.forEach((block, start) => {
    let isFirstText = true;
    block.descendants((node, offset) => {
      const indent = node.attrs.indent as number | undefined;
      if (indent) {
        tr.setNodeAttribute(start + 1 + offset, "indent", 0);
        if (isFirstText && block.attrs.indent === 0) {
          tr.setNodeAttribute(start, "indent", indent);
        }
      }
      if (node.isTextblock) {
        isFirstText = false;
      }
      return !node.isTextblock;
    });
  });
  return tr.docChanged ? tr : null;
}

function leaveWithEscape() {
  let leaving = false;
  return new Plugin({
    props: {
      handleDOMEvents: {
        mousedown() {
          leaving = false;
          return false;
        },
        keydown(_view, event) {
          if (event.key === "Shift") {
            return false;
          }
          const leaves = leaving && event.key === "Tab";
          leaving = event.key === "Escape";
          return leaves;
        },
      },
    },
  });
}

const Indent = Extension.create({
  name: "indent",
  priority: 900,
  addGlobalAttributes() {
    return [
      {
        types: INDENTABLE,
        attributes: {
          indent: {
            default: 0,
            parseHTML: (element) =>
              levelFrom(element.getAttribute("data-indent")),
            renderHTML: ({ indent }) =>
              indent
                ? { "data-indent": indent, style: `--indent: ${indent}` }
                : {},
          },
        },
      },
    ];
  },
  addProseMirrorPlugins() {
    return [
      leaveWithEscape(),
      new Plugin({
        appendTransaction: (transactions, _old, state) =>
          transactions.some((transaction) => transaction.docChanged)
            ? moveNestedIndents(state)
            : null,
      }),
    ];
  },
  addKeyboardShortcuts() {
    const shift = (step: 1 | -1) => () => {
      const { state } = this.editor;
      const transaction = shiftCode(state, step) ?? shiftBlocks(state, step);
      if (transaction) {
        this.editor.view.dispatch(transaction.scrollIntoView());
      }
      return transaction !== null;
    };
    return {
      Tab: shift(1),
      "Shift-Tab": shift(-1),
      Backspace: () => {
        const { $from, empty } = this.editor.state.selection;
        return (
          empty && $from.depth === 1 && $from.parentOffset === 0 && shift(-1)()
        );
      },
    };
  },
});

const StayInText = Extension.create({
  name: "stayInText",
  priority: 1,
  addKeyboardShortcuts() {
    return { Tab: () => true, "Shift-Tab": () => true };
  },
});

export const indentExtensions = [Indent, IndentMark, StayInText];
