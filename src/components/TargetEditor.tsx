import { Droppable, Draggable, DraggableProvided, DraggableStateSnapshot, DroppableProvided } from 'react-beautiful-dnd';
import { useEffect, useState, useRef, MouseEvent, KeyboardEvent } from 'react';
import { ImageBlock, LaTeXBlock, BulletBlock, RichTextBlock } from './editor/TextBlocks';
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
import { RichTextBlockInfo, BulletBlockInfo, BlockInfo, ImageBlockInfo } from '../classes/BlockInfo';
import { BlockType } from '../enums/BlockType';
import { StatusType } from '../enums/StatusType';
import { Editables } from './editor/Editables';
import '../styles/TargetEditor.css';

interface TargetEditorProps {
  blocks: BlockInfo[];
  onTextChange: (id: string, newText: string) => void;
  onAddBlock: (blocks: BlockInfo[], editingBlock: BlockInfo | null, cursorPosition?: number) => void;
  onUpdateBlocks: (blocks: BlockInfo[]) => void;
  onEditBlock: (block: BlockInfo | null) => void;
  editingBlock: BlockInfo | null;
}

interface BlockProps {
  block: BlockInfo;
  text?: string;
  onKeyDown: (e: KeyboardEvent<HTMLElement>, selection?: Selection | null) => void;
  editable: boolean;
  isEditing: boolean;
  onStyleChange: (blockId: string, newType: BlockType) => void;
  image?: string;
}

function TargetEditor({ blocks, onTextChange, onAddBlock, onEditBlock, editingBlock, onUpdateBlocks }: TargetEditorProps): JSX.Element {
    useEffect(() => {
        if (blocks.length === 0) {
            const block = createBlock(BlockType.TITLE);
            onAddBlock([block], block, 0);
        }
    }, [blocks, onAddBlock]);

  return <div className="split-screen editor target-editor">
    <Editables blocks={blocks} editable={true} onUpdateBlocks={onUpdateBlocks} />
    </div>;
}

function TargetEditorOld({ blocks, onTextChange, onAddBlock, onEditBlock, editingBlock, onUpdateBlocks }: TargetEditorProps): JSX.Element {
  const [enabled, setEnabled] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [history, setHistory] = useState<BlockInfo[][]>([]);
  const [currentHistoryIndex, setCurrentHistoryIndex] = useState<number>(-1);
  const [openPanelId, setOpenPanelId] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const dragHandleRef = useRef<HTMLDivElement>(null);
  const [isSelecting, setIsSelecting] = useState<boolean>(false);

  useEffect(() => {
    const animation = requestAnimationFrame(() => {
      setEnabled(true);
    });

    return () => {
      cancelAnimationFrame(animation);
      setEnabled(false);
    };
  }, []);

  useEffect(() => {
    console.log('blocks', blocks);
    if (blocks.length === 0) {
      const block = new RichTextBlockInfo({ type: BlockType.H1, filename: '', block: { children: [{ text: '' }]}, status: StatusType.ACCEPTED });
      onAddBlock([block], block, 0);
    }
    console.log(blocks);
  }, [blocks, onAddBlock]);

  useEffect(() => {
    if (blocks.length > 0) {
      const currentEntry = history[currentHistoryIndex];
      if (JSON.stringify(currentEntry) !== JSON.stringify(blocks)) {
        const newHistory = history.slice(0, currentHistoryIndex + 1);
        newHistory.push(blocks);
        setHistory(newHistory);
        setCurrentHistoryIndex(newHistory.length - 1);
      }
    }
  }, [blocks, currentHistoryIndex, editingId, history]);

  useEffect(() => {
    if (!editingBlock) {
      setEditingId(null);
    } else if (editingBlock && editingId !== editingBlock.id) {
      setEditingId(editingBlock.id);
    }
  }, [editingBlock, editingId]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | Event) => {
      if (openPanelId) {
        const target = event.target as Node;
        const isClickInsidePanel = panelRef.current && panelRef.current.contains(target);
        const isClickOnDragHandle = dragHandleRef.current && dragHandleRef.current.contains(target);

        if (!isClickInsidePanel && !isClickOnDragHandle) {
          setTimeout(() => {
            setOpenPanelId(null);
          }, 0);
        }
      }
    };

    if (openPanelId) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [openPanelId]);

  const handleAddBlock = (index: number, e?: MouseEvent): void => {
    e?.stopPropagation();
    const newBlock = createBlock();
    const newBlocks = [...blocks];
    newBlocks.splice(index + 1, 0, newBlock);
    onAddBlock(newBlocks, newBlock, 0);
  };

  const handleUndo = (): void => {
    if (currentHistoryIndex > 0) {
      const newIndex = currentHistoryIndex - 1;
      setCurrentHistoryIndex(newIndex);
      onAddBlock(history[newIndex], null);
    }
  };

  const handleRedo = (): void => {
    if (currentHistoryIndex < history.length - 1) {
      const newIndex = currentHistoryIndex + 1;
      setCurrentHistoryIndex(newIndex);
      onAddBlock(history[newIndex], null);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLElement>, block: BlockInfo, index: number, selection?: Selection | null): void => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
      e.preventDefault();
      if (e.shiftKey) {
        handleRedo();
      } else {
        handleUndo();
      }
      return;
    }

    if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
      e.preventDefault();
      handleRedo();
      return;
    }

    if (block.type === BlockType.IMAGE || block.type === BlockType.FORMULA) {
      handleImageAndLatexBlockKeyDown(e, block, index, blocks, handleBlockClick, onAddBlock);
      return;
    }

    switch (e.key) {
      case 'Enter':
        handleEnterKeyDown(e, block, index, blocks, onAddBlock);
        return;
      case 'Backspace':
        if (window.getSelection()?.getRangeAt(0).startOffset === 0) {
          handleBackspaceKeyDown(e, block, index, blocks, onAddBlock);
        }
        return;
      case 'ArrowUp':
      case 'ArrowDown':
        handleArrowKeyDown(e, block, index, blocks, handleBlockClick);
        return;
      default:
        console.log('default');
        return;
    }
  };

  const handleBlockClick = (blockId: string): void => {
    if (blockId !== editingId) {
      onEditBlock(blocks.find(block => block.id === blockId) || null);
    }
  };

  const handlePanelToggle = (e: MouseEvent, blockId: string): void => {
    e.stopPropagation();
    setOpenPanelId(openPanelId === blockId ? null : blockId);
  };

  const handleStyleChange = (blockId: string, newType: BlockType): void => {
    const updatedBlocks = blocks.map(block => {
      if (block.id === blockId) {
        if (newType === BlockType.BULLET) {
          return new BulletBlockInfo({ 
            ...block, 
            type: BlockType.BULLET, 
            filename: '', 
            block: block.block,
            level: 0 
          });
        } else {
          return new RichTextBlockInfo({ 
            ...block, 
            type: newType, 
            filename: '', 
            block: block.block 
          });
        }
      }
      return block;
    });
    onAddBlock(
      updatedBlocks,
      blocks.find(block => block.id === blockId) || null,
      0
    );
    setOpenPanelId(null);
  };

  const renderBlock = (block: BlockInfo, index: number): JSX.Element => {
    const props: BlockProps = {
      block,
      onKeyDown: (e, selection) => handleKeyDown(e, block, index, selection),
      editable: !isSelecting,
      isEditing: editingId === block.id,
      onStyleChange: handleStyleChange,
      image: block.type === BlockType.IMAGE ? (block as ImageBlockInfo).image : undefined,
    };

    switch (block.type) {
      case BlockType.IMAGE:
        return <ImageBlock {...props} />;
      case BlockType.FORMULA:
        return <LaTeXBlock {...props} />;
      case BlockType.BULLET:
        return <BulletBlock {...props} />;
      default:
        return <RichTextBlock {...props} />;
    }
  };

  if (!enabled) {
    return <div></div>;
  }

  return (
    <div className="split-screen editor target-editor">
      <Droppable droppableId={DroppableId.RIGHT} type="BLOCK">
        {(provided: DroppableProvided, snapshot) => (
          <div
            {...provided.droppableProps}
            ref={provided.innerRef}
            className={`text-blocks ${snapshot.isDraggingOver ? 'dragging-over' : ''}`}
          >
            {blocks.map((block, index) => (
              <Draggable key={block.id} draggableId={block.id} index={index}>
                {(provided: DraggableProvided, snapshot: DraggableStateSnapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.draggableProps}
                    className={`block ${
                      snapshot.isDragging ? 'dragging' : ''
                    } ${editingId === block.id ? 'editing' : ''}`}
                    onClick={() => handleBlockClick(block.id)}
                  >
                    <div className="block-controls">
                      <p className="block-index">{index + 1}</p>
                      <div
                        {...provided.dragHandleProps}
                        className="drag-handle target-editor-controls"
                        onClick={(e: MouseEvent) => handlePanelToggle(e, block.id)}
                        ref={block.id === openPanelId ? dragHandleRef : null}
                      >
                        ⋮⋮
                      </div>
                    </div>
                    {openPanelId === block.id && (
                      <BlockOptionsPanel
                        panelRef={panelRef}
                        blocks={blocks}
                        onAddBlock={handleAddBlock}
                        onStyleChange={handleStyleChange}
                        index={index}
                        blockId={block.id}
                        setOpenPanelId={setOpenPanelId}
                      />
                    )}
                    <div className="text-content">
                      <div onClick={() => handleBlockClick(block.id)}>
                        {renderBlock(block, index)}
                      </div>
                    </div>
                  </div>
                )}
              </Draggable>
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>
    </div>
  );
}

export default TargetEditor; 