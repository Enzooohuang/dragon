import { useState, useEffect, useRef } from 'react';
import { DragDropContext, DropResult } from 'react-beautiful-dnd';
import { useLocation } from 'react-router-dom';
import SourceEditor from './SourceEditor';
import TargetEditor from './TargetEditor';
import { parseTextIntoBlocks } from '../utils/textParser';
import { BlockType } from '../enums/BlockType';
import ChatBox from './ChatBox';
import Divider from './Divider';
import logo from '../assets/logo.svg';
import smartSearchIcon from '../assets/smartsearch.svg';
import summaryIcon from '../assets/summary.svg';
import highlightsIcon from '../assets/highlights.svg';
import exportIcon from '../assets/export.svg';
import shareIcon from '../assets/share.svg';
import moreIcon from '../assets/more.svg';
import collapseIcon from '../assets/collapse.svg';
import { DroppableId } from '../enums/DroppableId';
import { BlockInfo } from '../classes/BlockInfo';
import '../styles/Workspace.css';
import { useScrollable } from '../hooks/useScrollable';

const BREAKPOINT_WIDTH = 1350;

interface SourceBlocksMap {
  input: BlockInfo[];
  chat: BlockInfo[];
}

interface WorkspaceProps {}

function Workspace(): JSX.Element {
  const location = useLocation();
  const [sourceBlocksMap, setSourceBlocksMap] = useState<SourceBlocksMap>({ input: [], chat: [] });
  const [leftBlocks, setLeftBlocks] = useState<BlockInfo[]>([]);
  const [rightBlocks, setRightBlocks] = useState<BlockInfo[]>([]);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [droppedBlocks, setDroppedBlocks] = useState<BlockInfo[]>([]);
  const [editingBlock, setEditingBlock] = useState<BlockInfo | null>(null);
  const [mode, setMode] = useState<'input' | 'chat'>('input');
  const [showActionsDropdown, setShowActionsDropdown] = useState<boolean>(false);
  const [isNarrowScreen, setIsNarrowScreen] = useState<boolean>(window.innerWidth < BREAKPOINT_WIDTH);
  const actionsRef = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);
  useScrollable(workspaceRef);

  useEffect(() => {
    const textToUse = location.state?.pdfResponse?.text;
    const imageMap = location.state?.pdfResponse?.images;
    const filename = location.state?.filename;
    const initialBlocks = location.state?.pdfResponse
      ? parseTextIntoBlocks(textToUse, imageMap, filename)
      : [];
    setSourceBlocksMap(prev => ({ ...prev, input: initialBlocks }));
  }, [location.state]);

  useEffect(() => {
    if (sourceBlocksMap && sourceBlocksMap[mode]) {
      setLeftBlocks(sourceBlocksMap[mode]);
    }
  }, [mode, sourceBlocksMap]);

  useEffect(() => {
    const checkWidth = () => {
      setIsNarrowScreen(window.innerWidth < BREAKPOINT_WIDTH);
    };

    window.addEventListener('resize', checkWidth);
    checkWidth();

    return () => window.removeEventListener('resize', checkWidth);
  }, []);

  const handleDragStart = (): void => {
    setIsDragging(true);
  };

  const handleDragEnd = (result: DropResult): void => {
    setIsDragging(false);
    const { source, destination } = result;

    if (!destination) {
      return;
    }

    if (source.droppableId === DroppableId.LEFT) {
      if (destination.droppableId === DroppableId.CHAT) {
        const sourceBlock = leftBlocks[source.index];
        const isDuplicate = droppedBlocks.some(block => block.id === sourceBlock.id);
        if (!isDuplicate) {
          setDroppedBlocks([...droppedBlocks, sourceBlock]);
        }
        return;
      }

      if (destination.droppableId === DroppableId.RIGHT) {
        const sourceBlock = leftBlocks[source.index];
        const newBlock = sourceBlock.clone();

        const newRightBlocks = Array.from(rightBlocks);
        newRightBlocks.splice(destination.index, 0, newBlock);
        setRightBlocks(newRightBlocks);
      }
    }

    if (source.droppableId === DroppableId.RIGHT && destination.droppableId === DroppableId.RIGHT) {
      const newBlocks = Array.from(rightBlocks);
      const [removed] = newBlocks.splice(source.index, 1);
      newBlocks.splice(destination.index, 0, removed);
      setRightBlocks(newBlocks);
    }
  };

  const handleTextChange = (id: string, newText: string): void => {
    // setRightBlocks(
    //   rightBlocks.map(block => {
    //     if (block.id === id) {
    //       return { ...block, text: newText };
    //     }
    //     return block;
    //   })
    // );
  };

  const addNewBlock = (newBlocks: BlockInfo[], newEditingBlock: BlockInfo | null, cursorPosition?: number): void => {
    setRightBlocks(prevBlocks => {
      if (newEditingBlock) {
        setEditingBlock(newEditingBlock);
        setTimeout(() => {
          const targetDiv = document.querySelector(`[data-block-id="${newEditingBlock.id}"]`);
          if (targetDiv instanceof HTMLElement) {
            targetDiv.focus();

            const range = document.createRange();
            const sel = window.getSelection();
            if (sel) {
              const textNode = targetDiv.firstChild || targetDiv;

              if (typeof cursorPosition === 'number') {
                const position = Math.min(cursorPosition, textNode.textContent?.length || 0);
                range.setStart(textNode, position);
                range.setEnd(textNode, position);
              } else {
                range.selectNodeContents(targetDiv);
                range.collapse(false);
              }

              sel.removeAllRanges();
              sel.addRange(range);
            }
          }
        }, 0);
      }
      return newBlocks;
    });
  };

  const handleRemoveBlock = (blockId: string): void => {
    setDroppedBlocks(droppedBlocks.filter(block => block.id !== blockId));
  };

  const handleClearEditingBlock = (): void => {
    setEditingBlock(null);
  };

  const onUpdateBlocks = (blocks: BlockInfo[]): void => {
    setRightBlocks(blocks);
  };

  const handleUpdateBlocks = (
    editingId: string | null,
    updatedBlocks: BlockInfo[] | null,
    originalBlock?: BlockInfo | null,
    action?: 'accept' | 'reject',
    shouldClearEditingBlock = true
  ): void => {
    // if (action === 'accept') {
    //   setRightBlocks(prevBlocks => {
    //     const newBlocks = prevBlocks.map(block =>
    //       block.status === 'pending' ? { ...block, status: 'accepted' } : block
    //     );
    //     return newBlocks.filter(block => block.status !== 'old');
    //   });
    //   if (shouldClearEditingBlock) {
    //     handleClearEditingBlock();
    //   }
    //   return;
    // } else if (action === 'reject') {
    //   if (originalBlock) {
    //     setRightBlocks(prevBlocks => {
    //       const newBlocks = prevBlocks.map(block =>
    //         block.status === 'old' ? { ...block, status: 'accepted' } : block
    //       );
    //       return newBlocks.filter(block => block.status !== 'pending');
    //     });
    //   } else {
    //     setRightBlocks(prevBlocks => prevBlocks.filter(block => block.status !== 'pending'));
    //   }
    //   if (shouldClearEditingBlock) {
    //     handleClearEditingBlock();
    //   }
    //   return;
    // }

    // if (editingId) {
    //   setRightBlocks(prevBlocks => {
    //     const editingIndex = prevBlocks.findIndex(block => block.id === editingId);
    //     if (editingIndex !== -1) {
    //       const newBlocks = [...prevBlocks];
    //       newBlocks[editingIndex] = updatedBlocks[0];
    //       newBlocks.splice(editingIndex + 1, 0, ...updatedBlocks.slice(1));
    //       const lastBlock = updatedBlocks[updatedBlocks.length - 1];
    //       setTimeout(() => setEditingBlock(lastBlock), 0);
    //       return newBlocks;
    //     }
    //     return prevBlocks;
    //   });
    // } else {
    //   setRightBlocks(prevBlocks => {
    //     const newBlocks = [...prevBlocks, ...updatedBlocks];
    //     const lastBlock = updatedBlocks[updatedBlocks.length - 1];
    //     setTimeout(() => setEditingBlock(lastBlock), 0);
    //     return newBlocks;
    //   });
    // }
  };

  const setChatBlocks = (blocks: BlockInfo[]): void => {
    setSourceBlocksMap(prev => ({ ...prev, chat: blocks }));
  };

  const toggleMode = (): void => {
    setMode(mode === 'input' ? 'chat' : 'input');
  };

  return (
    <div className="App" ref={workspaceRef}>
      <DragDropContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="editor-container">
          <div className="logo-container">
            <img src={logo} alt="Logo" className="editor-logo" />
            <div className="mode-toggle">
              <div
                className={`mode-toggle-button ${mode === 'input' ? 'active' : ''}`}
                onClick={() => toggleMode()}
              >
                Input
              </div>
              <div
                className={`mode-toggle-button ${mode === 'chat' ? 'active' : ''}`}
                onClick={() => toggleMode()}
              >
                Chat
              </div>
            </div>
            {isNarrowScreen ? (
              <div className="actions-dropdown" ref={actionsRef}>
                <button
                  className="dropdown-trigger"
                  onClick={() => setShowActionsDropdown(!showActionsDropdown)}
                >
                  Actions ▼
                </button>
                {showActionsDropdown && (
                  <div className="dropdown-menu">
                    <button className="dropdown-item">
                      <img src={smartSearchIcon} alt="Smart Search" className="action-icon" />
                      <span>Smart Search</span>
                    </button>
                    <button className="dropdown-item">
                      <img src={summaryIcon} alt="Summary" className="action-icon" />
                      <span>Summary</span>
                    </button>
                    <button className="dropdown-item">
                      <img src={highlightsIcon} alt="Highlight" className="action-icon" />
                      <span>Highlight</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="editor-actions">
                <button className="action-button">
                  <img src={smartSearchIcon} alt="Smart Search" className="action-icon" />
                  <span>Smart Search</span>
                </button>
                <button className="action-button">
                  <img src={summaryIcon} alt="Summary" className="action-icon" />
                  <span>Summary</span>
                </button>
                <button className="action-button">
                  <img src={highlightsIcon} alt="Highlight" className="action-icon highlight-icon" />
                  <span>Highlight</span>
                </button>
              </div>
            )}
          </div>
          <SourceEditor
            blocks={leftBlocks}
            isDragging={isDragging}
            mode={mode}
            setChatBlocks={setChatBlocks}
          />
        </div>
        <Divider />
        <div className="target-container">
          <div className="target-header">
            <img src={collapseIcon} alt="Collapse" className="collapse-icon" />
            <div className="file-name">
              Personal Folder /{' '}
              {rightBlocks &&
              rightBlocks.length > 0 &&
              rightBlocks[0].type === BlockType.H1 &&
              rightBlocks[0].block.children[0].text !== ''
                ? rightBlocks[0].block.children[0].text.substring(0, 20)
                : 'Untitled Document'}
            </div>
            <div className="header-actions">
              <button className="header-action-button">
                <img src={exportIcon} alt="Export" className="header-icon" />
              </button>
              <button className="header-action-button">
                <img src={shareIcon} alt="Share" className="header-icon" />
              </button>
              <button className="header-action-button">
                <img src={moreIcon} alt="More" className="header-icon" />
              </button>
            </div>
          </div>
          <TargetEditor
            blocks={rightBlocks}
            onTextChange={handleTextChange}
            onAddBlock={addNewBlock}
            onEditBlock={setEditingBlock}
            editingBlock={editingBlock}
            onUpdateBlocks={onUpdateBlocks}
          />
          <ChatBox
            droppedBlocks={droppedBlocks}
            onRemoveBlock={handleRemoveBlock}
            editingBlock={editingBlock}
            onClearEditingBlock={handleClearEditingBlock}
            onUpdateBlocks={handleUpdateBlocks}
            leftBlocks={leftBlocks}
            rightBlocks={rightBlocks}
          />
        </div>
      </DragDropContext>
    </div>
  );
}

export default Workspace; 