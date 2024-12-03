import { useCallback } from 'react';
import { Editor, Transforms } from 'slate';
import { ReactEditor } from 'slate-react';
import { BlockType } from '../enums/BlockType';
import { createBlock } from '../utils/blockUtils';
import { CustomEditor, CustomElement } from '../types/slate';

interface UseEditorClickProps {
  editor: CustomEditor;
  editorId?: 'source' | 'target';
  onUpdateBlocks?: (blocks: any[]) => void;
}

export const useEditorClick = ({
  editor,
  editorId,
  onUpdateBlocks,
}: UseEditorClickProps) => {
  const handleEditorClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (editorId !== 'target' || !onUpdateBlocks) return;

      // Check if click is on editable-div but not on element-container
      const isOnElementContainer = (event.target as HTMLElement).closest(
        '.element-container',
      );
      const isOnEditableDiv = (event.target as HTMLElement).closest(
        '.editable-div',
      );

      if (!isOnElementContainer && isOnEditableDiv) {
        const lastElement = editor.children[
          editor.children.length - 1
        ] as CustomElement;
        if (
          lastElement.type === BlockType.IMAGE ||
          lastElement.type === BlockType.FORMULA
        ) {
          const newBlock = createBlock();
          Editor.withoutNormalizing(editor, () => {
            // Insert at the end of editor's children
            Transforms.insertNodes(
              editor,
              {
                type: newBlock.type,
                children: newBlock.block.children,
                editable: true,
                block: newBlock,
                showDropIndicator: false,
                index: editor.children.length,
              },
              { at: [editor.children.length] },
            );

            // Move cursor to the start of the new block and focus
            Transforms.select(editor, {
              path: [editor.children.length - 1, 0],
              offset: 0,
            });
            ReactEditor.focus(editor);
          });
        } else {
          Editor.withoutNormalizing(editor, () => {
            // Get the last child's index
            const lastChildIndex = lastElement.children.length - 1;

            // Calculate text length of the last child
            const lastChild = lastElement.children[lastChildIndex];
            const lastChildLength = lastChild.text?.length || 0;

            // Move cursor to the end of the last child and focus
            Transforms.select(editor, {
              path: [editor.children.length - 1, lastChildIndex],
              offset: lastChildLength,
            });
            ReactEditor.focus(editor);
          });
        }
      }
    },
    [editor, editorId, onUpdateBlocks],
  );

  return { handleEditorClick };
};
