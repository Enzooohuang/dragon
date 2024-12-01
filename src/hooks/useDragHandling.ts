import { useCallback } from 'react';
import { Editor as SlateEditor, Transforms } from 'slate';
import { CustomElement, CustomEditor } from '../types/slate';
import { createGhostElement, createCollapsedGhost } from '../utils/blockUtils';

interface DragHandlers {
  handleDragStart: (
    e: React.DragEvent<HTMLDivElement>,
    element: CustomElement,
  ) => void;
  handleDragHandleStart: (
    e: React.DragEvent<HTMLDivElement>,
    element: CustomElement,
  ) => void;
}

export const useDragHandling = (
  editor: CustomEditor,
  selectedBlocks?: CustomElement[],
): DragHandlers => {
  const handleDragStart = useCallback(
    (e: React.DragEvent<HTMLDivElement>, element: CustomElement) => {
      e.stopPropagation();

      if (e.target instanceof HTMLElement) {
        if (editor.selection) {
          const selectedText = SlateEditor.string(editor, editor.selection);
          e.dataTransfer.setData('text/plain', selectedText);

          const [start, end] = SlateEditor.edges(editor, editor.selection);
          const selectedElements = [];

          // Collect selected elements
          for (let i = start.path[0]; i <= end.path[0]; i++) {
            const [node] = SlateEditor.node(editor, [i]);
            if (element.editable && (node as CustomElement).index === 0) {
              console.log('skipping first block');
              continue;
            }
            selectedElements.push({
              type: (node as CustomElement).type,
              block: (node as CustomElement).block,
              path: [i],
              sourceEditor: element.editable ? 'target' : 'source',
            });
          }

          if (selectedElements.length === 0) {
            return;
          }

          if (selectedElements.length > 1) {
            const ghost = createCollapsedGhost(selectedElements);
            document.body.appendChild(ghost);
            e.dataTransfer.setDragImage(ghost, 0, 0);
            setTimeout(() => document.body.removeChild(ghost), 0);
          } else {
            const blockElement = e.target.closest('.block-container');
            if (blockElement instanceof HTMLElement) {
              const ghost = createGhostElement(blockElement);
              document.body.appendChild(ghost);
              e.dataTransfer.setDragImage(ghost, 0, 0);
              setTimeout(() => document.body.removeChild(ghost), 0);
            }
          }

          e.dataTransfer.setData(
            'application/json',
            JSON.stringify(selectedElements),
          );
          return;
        }

        // const blockElement = e.target.closest('.block-container');
        // if (blockElement instanceof HTMLElement) {
        //   const ghost = createGhostElement(blockElement);
        //   document.body.appendChild(ghost);
        //   e.dataTransfer.setDragImage(ghost, 0, 0);
        //   setTimeout(() => document.body.removeChild(ghost), 0);

        //   e.dataTransfer.setData(
        //     'application/json',
        //     JSON.stringify([
        //       {
        //         type: element.type,
        //         block: element.block,
        //         path: [element.index],
        //         sourceEditor: element.editable ? 'target' : 'source',
        //       },
        //     ]),
        //   );
        // }
      }

      e.dataTransfer.effectAllowed = 'move';
    },
    [editor],
  );

  const handleDragHandleStart = useCallback(
    (e: React.DragEvent<HTMLDivElement>, element: CustomElement) => {
      e.stopPropagation();

      const isBlockSelected = selectedBlocks?.some((block) => {
        if (element.editable && block.index === 0) {
          return false;
        }
        return block.index === element.index;
      });

      if (!isBlockSelected || selectedBlocks?.length === 1) {
        Transforms.deselect(editor);

        if (e.target instanceof HTMLElement) {
          const blockElement = e.target.closest('.block-container');
          if (blockElement instanceof HTMLElement) {
            const ghost = createGhostElement(blockElement);
            document.body.appendChild(ghost);
            e.dataTransfer.setDragImage(ghost, 0, 0);
            setTimeout(() => document.body.removeChild(ghost), 0);

            e.dataTransfer.setData(
              'application/json',
              JSON.stringify([
                {
                  type: element.type,
                  block: element.block,
                  path: [element.index],
                  sourceEditor: element.editable ? 'target' : 'source',
                },
              ]),
            );
          }
        }
      } else {
        const selectedElements = selectedBlocks?.map((block) => ({
          type: block.type,
          block: block.block,
          path: [block.index],
          sourceEditor: element.editable ? 'target' : 'source',
        }));

        if (!selectedElements) return;

        const ghost = createCollapsedGhost(selectedElements);
        document.body.appendChild(ghost);
        e.dataTransfer.setDragImage(ghost, 0, 0);
        setTimeout(() => document.body.removeChild(ghost), 0);

        e.dataTransfer.setData(
          'application/json',
          JSON.stringify(selectedElements),
        );
      }

      e.dataTransfer.effectAllowed = 'move';
    },
    [editor, selectedBlocks],
  );

  return {
    handleDragStart,
    handleDragHandleStart,
  };
};
