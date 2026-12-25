import type { Editor } from "@tiptap/core";

import { indentAt, keepIndent } from "./indent";

export const FORMAT_NAMES = [
  "italic",
  "underline",
  "highlight",
  "bulletList",
  "blockquote",
] as const;

export type FormatName = (typeof FORMAT_NAMES)[number];

export type Formats = Record<FormatName, { active: boolean; allowed: boolean }>;

const BLOCK_FORMATS: FormatName[] = ["bulletList", "blockquote"];

export function touchesTitle(current: Editor): boolean {
  const { from, to } = current.state.selection;
  let found = false;
  current.state.doc.nodesBetween(from, to, (node) => {
    found ||= node.type.name === "heading";
  });
  return found;
}

function toggle(current: Editor, name: FormatName) {
  const commands = {
    italic: () => current.chain().focus().toggleItalic(),
    underline: () => current.chain().focus().toggleUnderline(),
    highlight: () => current.chain().focus().toggleHighlight(),
    bulletList: () => current.chain().focus().toggleBulletList(),
    blockquote: () => current.chain().focus().toggleBlockquote(),
  };
  return commands[name]();
}

function canToggle(current: Editor, name: FormatName): boolean {
  if (BLOCK_FORMATS.includes(name) && touchesTitle(current)) {
    return false;
  }
  const can = current.can();
  const checks = {
    italic: () => can.toggleItalic(),
    underline: () => can.toggleUnderline(),
    highlight: () => can.toggleHighlight(),
    bulletList: () => can.toggleBulletList(),
    blockquote: () => can.toggleBlockquote(),
  };
  return checks[name]();
}

export function formatsOf(current: Editor): Formats {
  return Object.fromEntries(
    FORMAT_NAMES.map((name) => [
      name,
      { active: current.isActive(name), allowed: canToggle(current, name) },
    ]),
  ) as Formats;
}

export function noFormats(): Formats {
  return Object.fromEntries(
    FORMAT_NAMES.map((name) => [name, { active: false, allowed: false }]),
  ) as Formats;
}

export function applyFormat(current: Editor, name: FormatName) {
  if (canToggle(current, name)) {
    const indent = BLOCK_FORMATS.includes(name) ? indentAt(current.state) : 0;
    toggle(current, name)
      .command(({ tr }) => keepIndent(tr, indent))
      .run();
  }
}
