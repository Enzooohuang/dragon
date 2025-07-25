import { useEffect, useState, useCallback, useMemo } from 'react';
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
import { useYjsDocument } from '../hooks/useYjsDocument';
import { ConnectionStatus } from '../enums/ConnectionStatus';

interface TargetEditorProps {
  blocks: BlockInfo[];
  onAddBlock: (blocks: BlockInfo[]) => void;
  onUpdateBlocks: (blocks: BlockInfo[]) => void;
  onUpdateHTML?: (html: string) => void;
  isLeftSideHidden: boolean;
  handleAddingBlockToAIContext: (
    blocks: CustomElement[],
    toolType: AIToolType,
    source: ContextSourceType,
  ) => void;
  pendingAIComposerContext?: {
    blocks: CustomElement[];
    source: ContextSourceType;
  };
  setPendingAIComposerContext: (
    context:
      | {
          blocks: CustomElement[];
          source: ContextSourceType;
        }
      | undefined,
  ) => void;
  // New optional prop for Yjs collaboration
  documentId?: string;
  sourceHash?: string; // Reference to source content hash
  enableCollaboration?: boolean;
  onCollaborationStatusChange?: (status: ConnectionStatus) => void;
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
  documentId,
  sourceHash,
  enableCollaboration = false,
  onCollaborationStatusChange,
}: TargetEditorProps): JSX.Element {
  const [showDropIndicatorOnElementID, setShowDropIndicatorOnElementID] =
    useState<string | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const [selectedBlocks, setSelectedBlocks] = useState<CustomElement[]>([]);
  const [editor, setEditor] = useState<Editor | null>(null);

  // Initialize Yjs collaboration if enabled
  const yjsDocument = useYjsDocument({
    documentId: documentId || 'default-doc',
    enableOfflineStorage: true,
    autoConnect: enableCollaboration && !!documentId,
  });

  // Use collaborative blocks if Yjs is enabled, otherwise use props
  const rawCurrentBlocks = enableCollaboration && documentId ? yjsDocument.blocks : blocks;
  const currentBlocks = useMemo(() => {
    return Array.isArray(rawCurrentBlocks) 
      ? rawCurrentBlocks.filter(block => block && block.type) 
      : [];
  }, [rawCurrentBlocks]);
  
  const currentUpdateBlocks = enableCollaboration && documentId ? yjsDocument.updateBlocks : onUpdateBlocks;
  const currentAddBlocks = enableCollaboration && documentId ? yjsDocument.addBlocks : onAddBlock;

  useEffect(() => {
    // For collaborative documents, only initialize if document is ready and truly empty
    if (enableCollaboration && documentId) {
      if (yjsDocument.isReadyForInitialization()) {
        const block = createBlock(BlockType.TITLE);
        const firstParagraph = createBlock(BlockType.PARAGRAPH);
        currentAddBlocks([block, firstParagraph]);
      } else if (currentBlocks.length > 0) {
        // Document has content, check for title and paragraph structure
        if (currentBlocks[0].type !== BlockType.TITLE) {
          const titleBlock = createBlock(BlockType.TITLE);
          currentAddBlocks([titleBlock], 0);
        } else if (currentBlocks.length === 1 && currentBlocks[0].type === BlockType.TITLE) {
          const firstParagraph = createBlock(BlockType.PARAGRAPH);
          currentAddBlocks([firstParagraph]);
        }
      }
    } else {
      // For non-collaborative documents, use immediate initialization
      if (currentBlocks.length === 0) {
        const block = createBlock(BlockType.TITLE);
        const firstParagraph = createBlock(BlockType.PARAGRAPH);
        currentAddBlocks([block, firstParagraph]);
      } else if (currentBlocks[0].type !== BlockType.TITLE) {
        const titleBlock = createBlock(BlockType.TITLE);
        currentAddBlocks([titleBlock], 0);
      } else if (currentBlocks.length === 1 && currentBlocks[0].type === BlockType.TITLE) {
        const firstParagraph = createBlock(BlockType.PARAGRAPH);
        currentAddBlocks([firstParagraph]);
      }
    }
  }, [currentBlocks, currentAddBlocks, enableCollaboration, documentId, yjsDocument]);

  // Monitor collaboration connection status
  useEffect(() => {
    if (enableCollaboration && documentId && onCollaborationStatusChange) {
      onCollaborationStatusChange(yjsDocument.connectionStatus);
    }
  }, [yjsDocument.connectionStatus, enableCollaboration, documentId, onCollaborationStatusChange]);

  // Store source hash reference in document metadata
  useEffect(() => {
    if (sourceHash && yjsDocument.yjsManager && enableCollaboration) {
      // Store the source hash reference in Yjs document metadata
      yjsDocument.yjsManager.setMetadata('source_hash', sourceHash);
    }
  }, [sourceHash, yjsDocument.yjsManager, enableCollaboration]);

  // Save state when component unmounts (navigation away)
  useEffect(() => {
    return () => {
      if (enableCollaboration && documentId && yjsDocument.saveDocumentState) {
        // Save immediately when component unmounts
        yjsDocument.saveDocumentState().catch(error => {
          console.error('Failed to save document state on TargetEditor unmount:', error);
        });
      }
    };
  }, [enableCollaboration, documentId, yjsDocument]);

  // Sync Yjs blocks back to parent component for title display and other local state
  useEffect(() => {
    if (enableCollaboration && documentId && currentBlocks.length > 0) {
      onUpdateBlocks(currentBlocks);
    }
  }, [currentBlocks, enableCollaboration, documentId, onUpdateBlocks]);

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
          const indexInBlockInfo = currentBlocks.findIndex((block) => block.id === id);
          if (indexInBlockInfo > 0) {
            return currentBlocks[indexInBlockInfo - 1].id;
          } else return null;
        } else {
          return id;
        }
      }
      if (isOverWhiteSpace(event)) {
        if (currentBlocks.length > 0) {
          return currentBlocks[currentBlocks.length - 1].id;
        } else return null;
      }
      return null;
    },
    [currentBlocks],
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

      let dropIndex = currentBlocks.findIndex(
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
    [currentBlocks, getDropIndicatorElementID],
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
          blocks={currentBlocks}
          editable={true}
          onUpdateBlocks={currentUpdateBlocks}
          editorId="target"
          showDropIndicatorOnElementID={showDropIndicatorOnElementID}
          action={action}
          setAction={setAction}
          onSelectionChange={setSelectedBlocks}
          selectedBlocks={selectedBlocks}
          onUpdateHTML={onUpdateHTML}
          onEditorReady={handleEditorReady}
          handleAddingBlockToAIContext={(blocks, toolType) =>
            handleAddingBlockToAIContext(
              blocks,
              toolType,
              ContextSourceType.TARGET,
            )
          }
          documentId={documentId}
        />
      </div>
      <div
        className={`flex-shrink-0 b-5 ${
          isLeftSideHidden ? 'pl-[25%] pr-[25%]' : ''
        }`}
      >
        {editor && (
          <ChatBox
            targetEditorBlocks={currentBlocks}
            selectedBlocks={selectedBlocks}
            onRemoveSelectedBlocks={() => setSelectedBlocks([])}
            onAddBlocks={currentAddBlocks}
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
