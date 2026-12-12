import { Extension } from "@tiptap/core";
import { Plugin } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

import { PIECE_HEADING, pieceDomId } from "./pieces";

export function pieceMarks(colors: () => Map<string, string>) {
  return Extension.create({
    name: "pieceMarks",
    addProseMirrorPlugins() {
      return [
        new Plugin({
          props: {
            decorations(state) {
              const marks: Decoration[] = [];
              const seen = new Set<string>();
              state.doc.descendants((node, pos) => {
                if (node.type.name !== "heading" || node.attrs.level !== 2) {
                  return;
                }
                const match = PIECE_HEADING.exec(node.textContent);
                const color = match && colors().get(match[1]);
                if (!match || !color) {
                  return;
                }
                const first = !seen.has(match[1]);
                seen.add(match[1]);
                marks.push(
                  Decoration.node(pos, pos + node.nodeSize, {
                    ...(first ? { id: pieceDomId(match[1]) } : {}),
                    "data-piece": match[1],
                    style: `--c: ${color}`,
                  }),
                  Decoration.inline(pos + 1, pos + 1 + match[0].length, {
                    class: "piece-id",
                  }),
                );
              });
              return DecorationSet.create(state.doc, marks);
            },
          },
        }),
      ];
    },
  });
}
