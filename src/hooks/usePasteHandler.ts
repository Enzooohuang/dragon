import { Editor, Transforms, Path, Range, Element } from 'slate';
import { useCallback } from 'react';

import { parseMarkdown } from '../utils/markdownParser';
import { getSlateBlocks } from '../utils/blockInfoUtils';
import { CustomElement } from '../types/slate';
import { updateElementBlockInfoWithNewElement } from '../utils/blockUtils';

export const usePasteHandler = (editor: Editor) => {
  const handlePaste = useCallback(
    (e: ClipboardEvent) => {
      if (e.clipboardData) {
        e.preventDefault();
        const text = e.clipboardData.getData('text/plain');
        const blocks = parseMarkdown(text);
        const slateBlocks = getSlateBlocks(blocks, true, null);
        const { selection } = editor;
        if (!selection) return;

        const selectedBlocks = Array.from(
          Editor.nodes(editor, {
            at: selection,
            match: (n) => Element.isElement(n),
          }),
        );

        const start = Range.start(selection);
        const end = Range.end(selection);
        const [_, firstPath] = selectedBlocks[0];
        const lastBlock = selectedBlocks[selectedBlocks.length - 1];

        const beforeFragment = Editor.fragment(editor, {
          anchor: { path: [...firstPath, 0], offset: 0 },
          focus: start,
        });

        const afterFragment = Editor.fragment(editor, {
          anchor: end,
          focus: {
            path: [
              ...lastBlock[1],
              (lastBlock[0] as CustomElement).children.length - 1,
            ],
            offset: (lastBlock[0] as CustomElement).children[
              (lastBlock[0] as CustomElement).children.length - 1
            ].text.length,
          },
        });

        let newSlateBlocks;
        let newCursorIndex: number;
        if (slateBlocks.length === 1) {
          const beforeBlock = beforeFragment[0] as CustomElement;
          const afterBlock = afterFragment[0] as CustomElement;
          const children = [
            ...beforeBlock.children,
            ...(slateBlocks[0] as CustomElement).children,
            ...afterBlock.children,
          ];
          newSlateBlocks = [{ ...slateBlocks[0], children: children }];

          // Calculate cursor index by summing text lengths
          newCursorIndex =
            beforeBlock.children.reduce(
              (sum, child) => sum + child.text.length,
              0,
            ) +
            (slateBlocks[0] as CustomElement).children.reduce(
              (sum, child) => sum + child.text.length,
              0,
            );
        } else {
          newSlateBlocks = slateBlocks.map((block, index) => {
            if (index === 0) {
              const newBlock = beforeFragment[0] as CustomElement;
              const children = [
                ...newBlock.children,
                ...(block as CustomElement).children,
              ];
              return { ...newBlock, children: children };
            } else if (index === slateBlocks.length - 1) {
              const newBlock = block as CustomElement;
              const children = [
                ...newBlock.children,
                ...(afterFragment[0] as CustomElement).children,
              ];
              return { ...newBlock, children: children };
            }
            return block;
          });

          // Calculate cursor index by summing text lengths
          newCursorIndex = (
            slateBlocks[slateBlocks.length - 1] as CustomElement
          ).children.reduce((sum, child) => sum + child.text.length, 0);
        }

        const updatedSlateBlocks =
          updateElementBlockInfoWithNewElement(newSlateBlocks);

        Editor.withoutNormalizing(editor, () => {
          // Delete all selected blocks
          for (let i = selectedBlocks.length - 1; i >= 0; i--) {
            Transforms.removeNodes(editor, {
              at: selectedBlocks[i][1],
            });
          }

          // Insert the new blocks at the first selected block's position
          Transforms.insertNodes(editor, updatedSlateBlocks, {
            at: firstPath,
          });

          // Set selection to end of pasted text
          const lastNewBlock = slateBlocks[
            slateBlocks.length - 1
          ] as CustomElement;
          const lastChildren = lastNewBlock.children;

          Transforms.select(editor, {
            path: [
              firstPath[0] + updatedSlateBlocks.length - 1,
              lastChildren.length - 1,
            ],
            offset: newCursorIndex,
          });
        });
      }
    },
    [editor],
  );

  return { handlePaste };
};
