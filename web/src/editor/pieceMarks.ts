import { Extension } from "@tiptap/core";
import { Plugin } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

import { pieceDomId } from "../pieces/pieces";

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
                const attributes: Record<string, string> = {};
                if (!seen.has(id)) {
                  attributes.id = pieceDomId(id);
                }
                if (Object.keys(attributes).length > 0) {
                  marks.push(
                    Decoration.node(pos, pos + node.nodeSize, attributes),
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
