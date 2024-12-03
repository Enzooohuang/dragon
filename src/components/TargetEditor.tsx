import {
  Droppable,
  Draggable,
  DraggableProvided,
  DraggableStateSnapshot,
  DroppableProvided,
} from 'react-beautiful-dnd';
import {
  useEffect,
  useState,
  useRef,
  MouseEvent,
  KeyboardEvent,
  useCallback,
} from 'react';
import {
  ImageBlock,
  LaTeXBlock,
  BulletBlock,
  RichTextBlock,
} from './editor/TextBlocks';
import {
  createBlock,
  handleImageAndLatexBlockKeyDown,
  handleEnterKeyDown,
  handleBackspaceKeyDown,
  handleArrowKeyDown,
  handleBulletBlockKeyDown,
} from '../utils/blockUtils';
import BlockOptionsPanel from './BlockOptionsPanel';
import { DroppableId } from '../enums/DroppableId';
import {
  RichTextBlockInfo,
  BulletBlockInfo,
  BlockInfo,
  ImageBlockInfo,
} from '../classes/BlockInfo';
import { BlockType } from '../enums/BlockType';
import { StatusType } from '../enums/StatusType';
import { Editables } from './editor/Editables';
import { useSlate } from 'slate-react';
import '../styles/TargetEditor.css';
import { Transforms, Editor, Selection } from 'slate';
import { parseDataToElements } from '../utils/blockInfoUtils';
import { Descendant } from 'slate';
import { ActionType } from '../enums/ActionType';
import ChatBox from './ChatBox';
import { CustomElement } from '../types/slate';

interface TargetEditorProps {
  blocks: BlockInfo[];
  onTextChange: (id: string, newText: string) => void;
  onAddBlock: (blocks: BlockInfo[]) => void;
  onUpdateBlocks: (blocks: BlockInfo[]) => void;
  onEditBlock: (block: BlockInfo | null) => void;
  editingBlock: BlockInfo | null;
  onUpdateHTML?: (html: string) => void;
}

interface BlockProps {
  block: BlockInfo;
  text?: string;
  onKeyDown: (
    e: KeyboardEvent<HTMLElement>,
    selection?: Selection | null,
  ) => void;
  editable: boolean;
  isEditing: boolean;
  onStyleChange: (blockId: string, newType: BlockType) => void;
  image?: string;
}

export interface Action {
  type: ActionType;
  blocks: Descendant[];
  indexFrom: [number, number];
  indexTo: number;
}

function TargetEditor({
  blocks,
  onTextChange,
  onAddBlock,
  onEditBlock,
  editingBlock,
  onUpdateBlocks,
  onUpdateHTML,
}: TargetEditorProps): JSX.Element {
  const [showDropIndicatorOnElementID, setShowDropIndicatorOnElementID] =
    useState<string | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const [selectedBlocks, setSelectedBlocks] = useState<CustomElement[]>([]);

  useEffect(() => {
    // initalization and title sanity check logic
    if (blocks.length === 0) {
      const block = createBlock(BlockType.TITLE);
      const firstParagraph = createBlock(BlockType.PARAGRAPH);
      onAddBlock([block, firstParagraph]);
    } else if (blocks.length === 1 && blocks[0].type !== BlockType.TITLE) {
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
      const text = event.dataTransfer;
      const dropIndicatorElementID = getDropIndicatorElementID(event);
      setShowDropIndicatorOnElementID(dropIndicatorElementID);
    },
    [blocks],
  );

  const handleDragLeave = useCallback(() => {
    setShowDropIndicatorOnElementID(null);
  }, []);

  const handleDrop = useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();

      const dropIndicatorElementID = getDropIndicatorElementID(event);

      if (dropIndicatorElementID === null) {
        console.log('dropIndicatorElementID is null');
        setShowDropIndicatorOnElementID(null);
        return;
      }

      let dropIndex = blocks.findIndex(
        (block) => block.id === dropIndicatorElementID,
      );

      try {
        const data = JSON.parse(event.dataTransfer.getData('application/json'));
        const newElements = parseDataToElements(data, true);

        console.log('newElements', newElements);

        if (data[0].sourceEditor === 'source') {
          setAction({
            type: ActionType.INSERT_BLOCK,
            blocks: newElements,
            indexFrom: [-1, -1],
            indexTo: dropIndex + 1,
          });
        } else {
          if (data[0].path[0] === dropIndex) {
            console.log('same block');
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

  return (
    <div className="editor flex flex-col flex-1 overflow-hidden h-full overflow-y-auto overflow-x-hidden bg-white relative min-w-0">
      <div
        className="flex-1 overflow-y-auto relative pl-2 pr-2"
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
        />
      </div>
      <div className="flex-shrink-0 b-5">
        <ChatBox
          targetEditorBlocks={blocks}
          selectedBlocks={selectedBlocks}
          onRemoveSelectedBlocks={() => setSelectedBlocks([])}
          onAddBlocks={onAddBlock}
        />
      </div>
    </div>
  );
}

export default TargetEditor;
