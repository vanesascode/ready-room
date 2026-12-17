import { Extension } from "@tiptap/core";
import { Plugin } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

import { pieceDomId } from "./pieces";

export function pieceMarks() {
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
                const id = node.attrs.pieceId as string | undefined;
                if (node.type.name !== "heading" || !id) {
                  return;
                }
                if (!seen.has(id)) {
                  marks.push(
                    Decoration.node(pos, pos + node.nodeSize, {
                      id: pieceDomId(id),
                    }),
                  );
                }
                seen.add(id);
              });
              return DecorationSet.create(state.doc, marks);
            },
          },
        }),
      ];
    },
  });
}
