import { Droppable, Draggable } from 'react-beautiful-dnd';
import { useEffect, useState, useRef } from 'react';
import { H1Block, H2Block, H3Block, ParagraphBlock, ImageBlock } from './TextBlocks';
import { getBlockType, createBlock, handleImageBlockKeyDown, handleEnterKeyDown, handleBackspaceKeyDown, handleArrowKeyDown } from '../utils/blockUtils';

function TargetEditor({
  blocks,
  onTextChange,
  onAddBlock,
  onEditBlock,
  editingBlock,
}) {
  const [enabled, setEnabled] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const textareaRef = useRef(null);
  const [history, setHistory] = useState([]);
  const [currentHistoryIndex, setCurrentHistoryIndex] = useState(-1);
  const [openPanelId, setOpenPanelId] = useState(null);
  const panelRef = useRef(null);
  const dragHandleRef = useRef(null);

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
    if (blocks.length === 0) {
      const block = createBlock('', 'h1');
      onAddBlock([block], block, 0);
    }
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

      if (editingBlock.type === 'image') {
        return;
      }

      const textarea = document.querySelector(
        `[data-block-id="${editingBlock.id}"]`
      );
      // Get the target editor container
      const targetEditor = document.querySelector('.target-editor');
      if (targetEditor) {
        // Get textarea position relative to target editor
        const textareaRect = textarea.getBoundingClientRect();
        const editorRect = targetEditor.getBoundingClientRect();
        const relativeTop = textareaRect.top - editorRect.top;

        // Calculate ideal scroll position (center the textarea)
        const idealScrollTop =
          targetEditor.scrollTop +
          relativeTop -
          editorRect.height / 2 +
          textareaRect.height / 2;

        // Smooth scroll to position
        targetEditor.scrollTo({
          top: idealScrollTop,
          behavior: 'smooth',
        });
      }
    }
  }, [editingBlock, editingId]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (openPanelId) {
        // Check if click is inside panel or on the drag handle that opened the panel
        const isClickInsidePanel = panelRef.current && panelRef.current.contains(event.target);
        const isClickOnDragHandle = dragHandleRef.current && dragHandleRef.current.contains(event.target);
        
        // Only close if click is outside both panel and drag handle
        if (!isClickInsidePanel && !isClickOnDragHandle) {
          // Add small delay to prevent race conditions with click events
          setTimeout(() => {
            setOpenPanelId(null);
          }, 0);
        }
      }
    };

    // Only attach listener if panel is open
    if (openPanelId) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [openPanelId]);

  const handleAddBlock = (index, e) => {
    e?.stopPropagation();
    const newBlock = {
      id: `new-${Date.now()}`,
      text: '',
    };
    const newBlocks = [...blocks];
    newBlocks.splice(index + 1, 0, newBlock);
    onAddBlock(newBlocks, newBlock, 0);
  };

  const handleUndo = () => {
    if (currentHistoryIndex > 0) {
      const newIndex = currentHistoryIndex - 1;
      setCurrentHistoryIndex(newIndex);
      onAddBlock(history[newIndex]);
    }
  };

  const handleRedo = () => {
    if (currentHistoryIndex < history.length - 1) {
      const newIndex = currentHistoryIndex + 1;
      setCurrentHistoryIndex(newIndex);
      onAddBlock(history[newIndex]);
    }
  };

  const handleKeyDown = (e, block, index) => {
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

    if (editingBlock.type === 'image') {
      handleImageBlockKeyDown(e, block, index, blocks, handleBlockClick, onAddBlock);
      return;
    }

    if (e.key === 'Enter') {
      handleEnterKeyDown(e, block, index, blocks, onAddBlock);
      return;
    }

    if (e.key === 'Backspace') {
      handleBackspaceKeyDown(e, block, index, blocks, onAddBlock);
      return;
    }

    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      handleArrowKeyDown(e, block, index, blocks, handleBlockClick);
      return;
    }
  };

  const handleBlockClick = (blockId) => {
    if (blockId !== editingId) {
      onEditBlock(blocks.find((block) => block.id === blockId));
    }
  };

  const handlePanelToggle = (e, blockId) => {
    e.stopPropagation();
    setOpenPanelId(openPanelId === blockId ? null : blockId);
  };

  const handleStyleChange = (blockId, newType) => {
    const updatedBlocks = blocks.map(block => 
      block.id === blockId ? { ...block, type: newType } : block
    );
    onAddBlock(updatedBlocks);
    setOpenPanelId(null);
  };

  const renderBlock = (block, isEditing, index) => {
    const type = getBlockType(block);
    const props = {
      text: block.text,
      isEditing,
      onChange: (e) => {
        onTextChange(block.id, e.target.value);
      },
      onKeyDown: (e) => handleKeyDown(e, block, index),
      textareaRef: isEditing ? textareaRef : null,
      status: block.status,
      id: block.id,
      type: block.type,
    };

    switch (type) {
      case 'h1':
        return <H1Block {...props} />;
      case 'h2':
        return <H2Block {...props} />;
      case 'h3':
        return <H3Block {...props} />;
      case 'image':
        return <ImageBlock {...props} image={block.image} />;
      default:
        return <ParagraphBlock {...props} />;
    }
  };

  if (!enabled) {
    return null;
  }

  return (
    <div className='split-screen editor target-editor'>
      <Droppable
        droppableId='right'
        type='BLOCK'
      >
        {(provided, snapshot) => (
          <div
            {...provided.droppableProps}
            ref={provided.innerRef}
            className={`text-blocks ${
              snapshot.isDraggingOver ? 'dragging-over' : ''
            }`}
          >
            {blocks.map((block, index) => (
              <Draggable
                key={block.id}
                draggableId={block.id}
                index={index}
              >
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.draggableProps}
                    className={`block ${
                      snapshot.isDragging ? 'dragging' : ''
                    } ${editingId === block.id ? 'editing' : ''}`}
                    onClick={() => handleBlockClick(block.id)}
                  >
                    <div className='block-controls'>
                      <p className='block-index'>{index + 1}</p>
                      <div
                        {...provided.dragHandleProps}
                        className='drag-handle target-editor-controls'
                        onClick={(e) => handlePanelToggle(e, block.id)}
                        ref={block.id === openPanelId ? dragHandleRef : null}
                      >
                        ⋮⋮
                      </div>
                      
                    </div>
                    {openPanelId === block.id && (
                        <div 
                          ref={panelRef}
                          className='block-options-panel'
                        >
                          <button 
                            className='panel-option'
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAddBlock(index);
                              setOpenPanelId(null);
                            }}
                          >
                            Add new block
                          </button>
                          <div className='style-options'>
                            <button 
                              className='panel-option'
                              onClick={(e) => {
                                e.stopPropagation();
                                handleStyleChange(block.id, 'h1');
                              }}
                            >
                              Heading 1
                            </button>
                            <button 
                              className='panel-option'
                              onClick={(e) => {
                                e.stopPropagation();
                                handleStyleChange(block.id, 'h2');
                              }}
                            >
                              Heading 2
                            </button>
                            <button 
                              className='panel-option'
                              onClick={(e) => {
                                e.stopPropagation();
                                handleStyleChange(block.id, 'h3');
                              }}
                            >
                              Heading 3
                            </button>
                            <button 
                              className='panel-option'
                              onClick={(e) => {
                                e.stopPropagation();
                                handleStyleChange(block.id, 'paragraph');
                              }}
                            >
                              Paragraph
                            </button>
                          </div>
                        </div>
                      )}
                    <div className='text-content'>
                      <div onClick={() => handleBlockClick(block.id)}>
                        {renderBlock(block, editingId === block.id, index)}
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
