import { Editor, Transforms, Path } from 'slate';
import { useCallback } from 'react';

import { parseTextIntoBlocks } from '../utils/textParser';
import { getSlateBlocks } from '../utils/blockInfoUtils';

export const usePasteHandler = (editor: Editor) => {
  const handlePaste = useCallback(
    (e: ClipboardEvent) => {
      if (e.clipboardData) {
        e.preventDefault();

        const text = e.clipboardData.getData('text/plain');

        const blocks = parseTextIntoBlocks(text);

        const slateBlocks = getSlateBlocks(blocks, true, null);

        const { selection } = editor;

        if (!selection) {
          return;
        }

        const currentPath = selection.anchor.path;
        const nextPath = Path.next(currentPath.slice(0, 1));

        Editor.withoutNormalizing(editor, () => {
          Transforms.insertNodes(editor, slateBlocks, {
            at: nextPath,
          });
        });
      }
    },
    [editor],
  );

  return { handlePaste };
};
