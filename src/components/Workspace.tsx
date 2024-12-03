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
import QAEditor from './QAEditor';
import html2pdf, { Html2PdfOptions } from 'html2pdf.js';

const BREAKPOINT_WIDTH = 1350;

interface SourceBlocksMap {
  input: BlockInfo[];
  chat: BlockInfo[];
}

interface WorkspaceProps {}

function Workspace(): JSX.Element {
  const location = useLocation();
  const [sourceBlocksMap, setSourceBlocksMap] = useState<SourceBlocksMap>({
    input: [],
    chat: [],
  });
  const [leftBlocks, setLeftBlocks] = useState<BlockInfo[]>([]);
  const [rightBlocks, setRightBlocks] = useState<BlockInfo[]>([]);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [droppedBlocks, setDroppedBlocks] = useState<BlockInfo[]>([]);
  const [editingBlock, setEditingBlock] = useState<BlockInfo | null>(null);
  const [mode, setMode] = useState<'input' | 'chat'>('input');
  const [html, setHtml] = useState<string>('');
  const [showActionsDropdown, setShowActionsDropdown] =
    useState<boolean>(false);
  const [isNarrowScreen, setIsNarrowScreen] = useState<boolean>(
    window.innerWidth < BREAKPOINT_WIDTH,
  );
  const actionsRef = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const [showExportDropdown, setShowExportDropdown] = useState<boolean>(false);
  const exportDropdownRef = useRef<HTMLDivElement>(null);
  useScrollable(workspaceRef);

  useEffect(() => {
    const textToUse = location.state?.pdfResponse?.text;
    const imageMap = location.state?.pdfResponse?.images;
    const filename = location.state?.filename;
    const initialBlocks = location.state?.pdfResponse
      ? parseTextIntoBlocks(textToUse, imageMap, filename)
      : [];
    setSourceBlocksMap((prev) => ({ ...prev, input: initialBlocks }));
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

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        exportDropdownRef.current &&
        !exportDropdownRef.current.contains(event.target as Node)
      ) {
        setShowExportDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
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
        const isDuplicate = droppedBlocks.some(
          (block) => block.id === sourceBlock.id,
        );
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

    if (
      source.droppableId === DroppableId.RIGHT &&
      destination.droppableId === DroppableId.RIGHT
    ) {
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

  const addNewBlock = (newBlocks: BlockInfo[]): void => {
    setRightBlocks(newBlocks);
  };

  const handleRemoveBlock = (blockId: string): void => {
    setDroppedBlocks(droppedBlocks.filter((block) => block.id !== blockId));
  };

  const handleClearEditingBlock = (): void => {
    setEditingBlock(null);
  };

  const onUpdateBlocks = (blocks: BlockInfo[]): void => {
    console.log(blocks.length);
    setRightBlocks(blocks);
  };

  const handleUpdateBlocks = (
    editingId: string | null,
    updatedBlocks: BlockInfo[] | null,
    originalBlock?: BlockInfo | null,
    action?: 'accept' | 'reject',
    shouldClearEditingBlock = true,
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
    setSourceBlocksMap((prev) => ({ ...prev, chat: blocks }));
  };

  const toggleMode = (): void => {
    setMode(mode === 'input' ? 'chat' : 'input');
  };

  const handleUpdateQABlocks = (blocks: BlockInfo[]): void => {
    setSourceBlocksMap((prev) => ({ ...prev, chat: blocks }));
  };

  const handleExportHTML = (): void => {
    const blob = new Blob([html], { type: 'text/html' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'document.html';

    document.body.appendChild(link);
    link.click();

    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
    setShowExportDropdown(false);
  };

  const handleExportPDF = async (): Promise<void> => {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;
    tempDiv.style.padding = '20px';
    document.body.appendChild(tempDiv);

    const opt: Html2PdfOptions = {
      margin: 0.5,
      filename: 'document.pdf',
      image: {
        type: 'jpeg',
        quality: 1.0,
      },
      html2canvas: {
        scale: 4,
        useCORS: true,
        letterRendering: true,
        scrollY: -window.scrollY,
      },
      jsPDF: {
        unit: 'in',
        format: 'letter',
        orientation: 'portrait' as 'portrait' | 'landscape',
      },
    };

    try {
      await html2pdf().set(opt).from(tempDiv).save();
    } catch (error) {
      console.error('Failed to generate PDF:', error);
    } finally {
      document.body.removeChild(tempDiv);
      setShowExportDropdown(false);
    }
  };

  return (
    <div className="App" ref={workspaceRef}>
      <div className="editor-container">
        <div className="logo-container">
          <img src={logo} alt="Logo" className="editor-logo" />
          <div className="mode-toggle">
            <div
              className={`mode-toggle-button ${
                mode === 'input' ? 'active' : ''
              }`}
              onClick={() => toggleMode()}
            >
              Input
            </div>
            <div
              className={`mode-toggle-button ${
                mode === 'chat' ? 'active' : ''
              }`}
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
                    <img
                      src={smartSearchIcon}
                      alt="Smart Search"
                      className="action-icon"
                    />
                    <span>Smart Search</span>
                  </button>
                  <button className="dropdown-item">
                    <img
                      src={summaryIcon}
                      alt="Summary"
                      className="action-icon"
                    />
                    <span>Summary</span>
                  </button>
                  <button className="dropdown-item">
                    <img
                      src={highlightsIcon}
                      alt="Highlight"
                      className="action-icon"
                    />
                    <span>Highlight</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="editor-actions">
              <button className="action-button">
                <img
                  src={smartSearchIcon}
                  alt="Smart Search"
                  className="action-icon"
                />
                <span>Smart Search</span>
              </button>
              <button className="action-button">
                <img src={summaryIcon} alt="Summary" className="action-icon" />
                <span>Summary</span>
              </button>
              <button className="action-button">
                <img
                  src={highlightsIcon}
                  alt="Highlight"
                  className="action-icon highlight-icon"
                />
                <span>Highlight</span>
              </button>
            </div>
          )}
        </div>
        {mode === 'input' ? (
          <SourceEditor
            blocks={sourceBlocksMap.input}
            isDragging={isDragging}
            mode={mode}
            setChatBlocks={setChatBlocks}
          />
        ) : (
          <QAEditor
            blocks={sourceBlocksMap.chat}
            onUpdateBlocks={handleUpdateQABlocks}
          />
        )}
      </div>
      <Divider />
      <div className="editor-container">
        <div className="target-header">
          <img src={collapseIcon} alt="Collapse" className="collapse-icon" />
          <div className="file-name">
            Personal Folder /{' '}
            {rightBlocks &&
            rightBlocks.length > 0 &&
            rightBlocks[0].type === BlockType.TITLE &&
            rightBlocks[0].block.children[0].text !== ''
              ? rightBlocks[0].block.children[0].text.substring(0, 20)
              : 'Untitled Document'}
          </div>
          <div className="header-actions">
            <div className="relative" ref={exportDropdownRef}>
              <button
                className="header-action-button"
                onClick={() => setShowExportDropdown(!showExportDropdown)}
              >
                <img src={exportIcon} alt="Export" className="header-icon" />
              </button>
              {showExportDropdown && (
                <div className="absolute right-0 mt-2 w-48 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-50">
                  <div className="py-1" role="menu">
                    <button
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={handleExportHTML}
                    >
                      Export as HTML
                    </button>
                    <button
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={handleExportPDF}
                    >
                      Export as PDF
                    </button>
                  </div>
                </div>
              )}
            </div>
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
          onUpdateHTML={setHtml}
        />
      </div>
    </div>
  );
}

export default Workspace;
