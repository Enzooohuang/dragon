import { useEffect, useState, useCallback } from 'react';
import { createBlock } from '../utils/blockUtils';
import { BlockInfo } from '../classes/BlockInfo';
import { BlockType } from '../enums/BlockType';
import { Editables } from './editor/Editables';
import '../styles/TargetEditor.css';
import { parseDataToElements } from '../utils/blockInfoUtils';
import { Descendant } from 'slate';
import { ActionType } from '../enums/ActionType';
import ChatBox from './ChatBox';
import { CustomElement } from '../types/slate';
import { Editor } from 'slate';
import { AIToolType } from '../enums/AIToolType';
import { ContextSourceType } from '../enums/ContextSourceType';

interface TargetEditorProps {
  blocks: BlockInfo[];
  onAddBlock: (blocks: BlockInfo[]) => void;
  onUpdateBlocks: (blocks: BlockInfo[]) => void;
  onUpdateHTML?: (html: string) => void;
  isLeftSideHidden: boolean;
  handleAddingBlockToAIContext: (
    block: BlockInfo,
    index: number,
    toolType: AIToolType,
    source: ContextSourceType,
  ) => void;
  pendingAIComposerContext?: {
    block: BlockInfo;
    index: number;
    source: ContextSourceType;
  };
  setPendingAIComposerContext: (
    context:
      | {
          block: BlockInfo;
          index: number;
          source: ContextSourceType;
        }
      | undefined,
  ) => void;
}

export interface Action {
  type: ActionType;
  blocks: Descendant[];
  indexFrom: [number, number];
  indexTo: number;
}

function TargetEditor({
  blocks,
  onAddBlock,
  onUpdateBlocks,
  onUpdateHTML,
  isLeftSideHidden,
  handleAddingBlockToAIContext,
  pendingAIComposerContext,
  setPendingAIComposerContext,
}: TargetEditorProps): JSX.Element {
  const [showDropIndicatorOnElementID, setShowDropIndicatorOnElementID] =
    useState<string | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const [selectedBlocks, setSelectedBlocks] = useState<CustomElement[]>([]);
  const [editor, setEditor] = useState<Editor | null>(null);

  useEffect(() => {
    // initalization and title sanity check logic
    if (blocks.length === 0) {
      const block = createBlock(BlockType.TITLE);
      const firstParagraph = createBlock(BlockType.PARAGRAPH);
      onAddBlock([block, firstParagraph]);
    } else if (blocks[0].type !== BlockType.TITLE) {
      const titleBlock = createBlock(BlockType.TITLE);
      onAddBlock([titleBlock, ...blocks]);
    } else if (blocks.length === 1 && blocks[0].type === BlockType.TITLE) {
      const firstParagraph = createBlock(BlockType.PARAGRAPH);
      onAddBlock([...blocks, firstParagraph]);
    }
  }, [blocks, onAddBlock]);

  const isOverWhiteSpace = (
    event: React.DragEvent<HTMLDivElement>,
  ): boolean => {
    try {
      const isOverTextContent =
        (event.target as HTMLElement).closest('.element-container') !== null;
      if (isOverTextContent) {
        return false;
      }

      // Find target editor element
      const isOverTargetEditor =
        (event.target as HTMLElement).closest('.editable-div') !== null;
      if (!isOverTargetEditor) {
        return false;
      }
      return true;
    } catch (error) {
      return false;
    }
  };

  const getDropIndicatorElementID = useCallback(
    (event: React.DragEvent<HTMLDivElement>): string | null => {
      // if (isOverDragHandle(event)) {
      //     return null;
      // }

      const closestElement = (event.target as HTMLElement).closest(
        '.element-container',
      );
      if (closestElement) {
        const id = closestElement.id; // Get the `id` of the closest element
        const rect = closestElement.getBoundingClientRect();

        // Calculate the vertical midpoint
        const midpoint = rect.top + rect.height / 2;

        // Determine if the cursor is in the upper or lower part
        if (event.clientY < midpoint) {
          const indexInBlockInfo = blocks.findIndex((block) => block.id === id);
          if (indexInBlockInfo > 0) {
            return blocks[indexInBlockInfo - 1].id;
          } else return null;
        } else {
          return id;
        }
      }
      if (isOverWhiteSpace(event)) {
        if (blocks.length > 0) {
          return blocks[blocks.length - 1].id;
        } else return null;
      }
      return null;
    },
    [blocks],
  );

  const handleDragOver = useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      const dropIndicatorElementID = getDropIndicatorElementID(event);
      setShowDropIndicatorOnElementID(dropIndicatorElementID);
    },
    [getDropIndicatorElementID],
  );

  const handleDragLeave = useCallback(() => {
    setShowDropIndicatorOnElementID(null);
  }, []);

  const handleDrop = useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();

      const dropIndicatorElementID = getDropIndicatorElementID(event);

      if (dropIndicatorElementID === null) {
        console.error('dropIndicatorElementID is null');
        setShowDropIndicatorOnElementID(null);
        return;
      }

      let dropIndex = blocks.findIndex(
        (block) => block.id === dropIndicatorElementID,
      );

      try {
        const data = JSON.parse(event.dataTransfer.getData('application/json'));
        const newElements = parseDataToElements(data, true);

        if (data[0].sourceEditor === 'source') {
          setAction({
            type: ActionType.INSERT_BLOCK,
            blocks: newElements,
            indexFrom: [-1, -1],
            indexTo: dropIndex + 1,
          });
        } else {
          if (data[0].path[0] === dropIndex) {
            return;
          }
          if (data[0].path[0] > dropIndex) {
            dropIndex += 1;
          }
          setAction({
            type: ActionType.MOVE_BLOCK,
            blocks: newElements,
            indexFrom: [data[0].path[0], data[newElements.length - 1].path[0]],
            indexTo: dropIndex,
          });
        }
      } catch (error) {
        console.error('Drop error:', error);
      } finally {
        setShowDropIndicatorOnElementID(null);
      }
    },
    [blocks, getDropIndicatorElementID],
  );

  const handleEditorReady = (newEditor: Editor) => {
    setEditor(newEditor);
  };

  return (
    <div className="editor flex flex-col flex-1 overflow-hidden h-full overflow-y-auto overflow-x-hidden bg-white relative min-w-0">
      <div
        className={`flex-1 overflow-y-auto relative  h-full ${
          isLeftSideHidden ? 'pl-[25%] pr-[25%]' : 'pl-2 pr-2'
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <Editables
          blocks={blocks}
          editable={true}
          onUpdateBlocks={onUpdateBlocks}
          editorId="target"
          showDropIndicatorOnElementID={showDropIndicatorOnElementID}
          action={action}
          setAction={setAction}
          onSelectionChange={setSelectedBlocks}
          selectedBlocks={selectedBlocks}
          onUpdateHTML={onUpdateHTML}
          onEditorReady={handleEditorReady}
          handleAddingBlockToAIContext={(block, index, toolType) =>
            handleAddingBlockToAIContext(
              block,
              index,
              toolType,
              ContextSourceType.TARGET,
            )
          }
        />
      </div>
      <div
        className={`flex-shrink-0 b-5 ${
          isLeftSideHidden ? 'pl-[25%] pr-[25%]' : ''
        }`}
      >
        {editor && (
          <ChatBox
            targetEditorBlocks={blocks}
            selectedBlocks={selectedBlocks}
            onRemoveSelectedBlocks={() => setSelectedBlocks([])}
            onAddBlocks={onAddBlock}
            editor={editor}
            pendingAIComposerContext={pendingAIComposerContext}
            setPendingAIComposerContext={setPendingAIComposerContext}
          />
        )}
      </div>
    </div>
  );
}

export default TargetEditor;
