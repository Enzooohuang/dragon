import { useState, useEffect, useRef } from 'react';
import { DragDropContext } from 'react-beautiful-dnd';
import { useLocation } from 'react-router-dom';
import SourceEditor from './SourceEditor';
import TargetEditor from './TargetEditor';
import { parseTextIntoBlocks } from '../utils/textParser';
import { createBlock } from '../utils/blockUtils';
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

const BREAKPOINT_WIDTH = 1350; // Adjust this value based on your needs

function Workspace() {
  const location = useLocation();
  const [sourceBlocksMap, setSourceBlocksMap] = useState({'input': [], 'chat': []});
  const [leftBlocks, setLeftBlocks] = useState([]);
  const [rightBlocks, setRightBlocks] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [droppedBlocks, setDroppedBlocks] = useState([]);
  const [editingBlock, setEditingBlock] = useState(null);
  const [mode, setMode] = useState('input');
  const [showActionsDropdown, setShowActionsDropdown] = useState(false);
  const [isNarrowScreen, setIsNarrowScreen] = useState(window.innerWidth < BREAKPOINT_WIDTH);
  const actionsRef = useRef(null);

  useEffect(() => {
    // Use PDF response text if available, otherwise use default rawText
    const textToUse = location.state?.pdfResponse?.text;
    const imageMap = location.state?.pdfResponse?.images
    const filename = location.state?.filename;
    const initialBlocks = location.state?.pdfResponse ? parseTextIntoBlocks(textToUse, imageMap, filename) : [];
    setSourceBlocksMap((prev) => ({...prev, 'input': initialBlocks}));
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
    checkWidth(); // Initial check

    return () => window.removeEventListener('resize', checkWidth);
  }, []);

  const handleDragStart = () => {
    setIsDragging(true);
  };

  const handleDragEnd = (result) => {
    setIsDragging(false);
    const { source, destination } = result;

    if (!destination) {
      return;
    }

    if (source.droppableId === 'left') {
      if (destination.droppableId === 'chat') {
        const sourceBlock = leftBlocks[source.index];
        const isDuplicate = droppedBlocks.some(
          (block) => block.id === sourceBlock.id
        );
        if (!isDuplicate) {
          setDroppedBlocks([...droppedBlocks, sourceBlock]);
        }
        return;
      }

      if (destination.droppableId === 'right') {
        const sourceBlock = leftBlocks[source.index];
        const newBlock = createBlock(sourceBlock.text, sourceBlock.type, sourceBlock.image);

        const newRightBlocks = Array.from(rightBlocks);
        newRightBlocks.splice(destination.index, 0, newBlock);
        setRightBlocks(newRightBlocks);
      }
    }

    if (source.droppableId === 'right' && destination.droppableId === 'right') {
      const newBlocks = Array.from(rightBlocks);
      const [removed] = newBlocks.splice(source.index, 1);
      newBlocks.splice(destination.index, 0, removed);
      setRightBlocks(newBlocks);
    }
  };

  const handleTextChange = (id, newText, side) => {
    const setBlocks = side === 'left' ? setLeftBlocks : setRightBlocks;
    const blocks = side === 'left' ? leftBlocks : rightBlocks;

    setBlocks(
      blocks.map((block) => {
        if (block.id === id) {
          return { ...block, text: newText };
        }
        return block;
      })
    );
  };

  const addNewBlock = (newBlocks, newEditingBlock, cursorPosition) => {
    setRightBlocks((prevBlocks) => {
      if (newEditingBlock) {
        setEditingBlock(newEditingBlock);
        // Wait for DOM update
        setTimeout(() => {
          const textarea = document.querySelector(
            `[data-block-id="${newEditingBlock.id}"]`
          );
          if (textarea) {
            textarea.focus();
            textarea.selectionStart = cursorPosition;
            textarea.selectionEnd = cursorPosition;
          }
        }, 0);
      }
      return newBlocks;
    });
  };

  const handleRemoveBlock = (blockId) => {
    setDroppedBlocks(droppedBlocks.filter((block) => block.id !== blockId));
  };

  const handleClearEditingBlock = () => {
    setEditingBlock(null);
  };

  const handleUpdateBlocks = (
    editingId,
    updatedBlocks,
    originalBlock,
    action,
    shouldClearEditingBlock = true
  ) => {
    if (action === 'accept') {
      setRightBlocks((prevBlocks) => {
        const newBlocks = prevBlocks.map((block) =>
          block.status === 'pending' ? { ...block, status: 'accepted' } : block
        );
        return newBlocks.filter((block) => block.status !== 'old');
      });
      if (shouldClearEditingBlock) {
        handleClearEditingBlock();
      }
      return;
    } else if (action === 'reject') {
      if (originalBlock) {
        setRightBlocks((prevBlocks) => {
          const newBlocks = prevBlocks.map((block) =>
            block.status === 'old' ? { ...block, status: 'accepted' } : block
          );
          return newBlocks.filter((block) => block.status !== 'pending');
        });
      } else {
        setRightBlocks((prevBlocks) =>
          prevBlocks.filter((block) => block.status !== 'pending')
        );
      }
      if (shouldClearEditingBlock) {
        handleClearEditingBlock();
      }
      return;
    }

    // Handle normal block updates
    if (editingId) {
      setRightBlocks((prevBlocks) => {
        const editingIndex = prevBlocks.findIndex(
          (block) => block.id === editingId
        );
        if (editingIndex !== -1) {
          const newBlocks = [...prevBlocks];
          newBlocks[editingIndex] = updatedBlocks[0];
          newBlocks.splice(editingIndex + 1, 0, ...updatedBlocks.slice(1));
          // Set editing block in the next tick
          const lastBlock = updatedBlocks[updatedBlocks.length - 1];
          setTimeout(() => setEditingBlock(lastBlock), 0);
          return newBlocks;
        }
        return prevBlocks;
      });
    } else {
      setRightBlocks((prevBlocks) => {
        const newBlocks = [...prevBlocks, ...updatedBlocks];
        // Set editing block in the next tick
        const lastBlock = updatedBlocks[updatedBlocks.length - 1];
        setTimeout(() => setEditingBlock(lastBlock), 0);
        return newBlocks;
      });
    }
  };

  const setChatBlocks = (blocks) => {
    setSourceBlocksMap((prev) => ({...prev, 'chat': blocks}));
  };

  const toggleMode = () => {
    setMode(mode === 'input' ? 'chat' : 'input');
  };

  return (
    <div className='App'>
      <DragDropContext
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className='editor-container'>
          <div className='logo-container'>
            <img
              src={logo}
              alt='Logo'
              className='editor-logo'
            />
            <div className="mode-toggle">
              <div className={`mode-toggle-button ${mode === 'input' ? 'active' : ''}`} onClick={() => toggleMode()}>
                Input
              </div>
              <div className={`mode-toggle-button ${mode === 'chat' ? 'active' : ''}`} onClick={() => toggleMode()}>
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
                    <button className='dropdown-item'>
                      <img src={smartSearchIcon} alt='Smart Search' className='action-icon' />
                      <span>Smart Search</span>
                    </button>
                    <button className='dropdown-item'>
                      <img src={summaryIcon} alt='Summary' className='action-icon' />
                      <span>Summary</span>
                    </button>
                    <button className='dropdown-item'>
                      <img src={highlightsIcon} alt='Highlight' className='action-icon' />
                      <span>Highlight</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className='editor-actions'>
                <button className='action-button'>
                  <img src={smartSearchIcon} alt='Smart Search' className='action-icon' />
                  <span>Smart Search</span>
                </button>
                <button className='action-button'>
                  <img src={summaryIcon} alt='Summary' className='action-icon' />
                  <span>Summary</span>
                </button>
                <button className='action-button'>
                  <img src={highlightsIcon} alt='Highlight' className='action-icon highlight-icon' />
                  <span>Highlight</span>
                </button>
              </div>
            )}
          </div>
          <SourceEditor
            blocks={leftBlocks}
            onTextChange={(id, text) => handleTextChange(id, text, 'left')}
            onAddBlock={addNewBlock}
            isDragging={isDragging}
            mode={mode}
            setChatBlocks={setChatBlocks}
          />
        </div>
        <Divider />
        <div className='target-container'>
          <div className='target-header'>
            <img src={collapseIcon} alt='Collapse' className='collapse-icon' />
            <div className='file-name'>
              Personal Folder / {rightBlocks && rightBlocks.length > 0 && rightBlocks[0].type === 'h1' && rightBlocks[0].text.split('\n')[0] !== '' ? rightBlocks[0].text.split('\n')[0].substring(0, 20) : 'Untitled Document'}
            </div>
            <div className='header-actions'>
              <button className='header-action-button'>
                <img src={exportIcon} alt="Export" className="header-icon" />
              </button>
              <button className='header-action-button'>
                <img src={shareIcon} alt="Share" className="header-icon" />
              </button>
              <button className='header-action-button'>
                <img src={moreIcon} alt="More" className="header-icon" />
              </button>
            </div>
          </div>
          <TargetEditor
            blocks={rightBlocks}
            onTextChange={(id, text) => handleTextChange(id, text, 'right')}
            onAddBlock={addNewBlock}
            onEditBlock={setEditingBlock}
            editingBlock={editingBlock}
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
