import { Droppable, Draggable } from 'react-beautiful-dnd';
import { useEffect, useState, useRef } from 'react';
import { H1Block, H2Block, H3Block, ParagraphBlock } from './TextBlocks';
import {
  getBlockType,
  stripBlockMarker,
  addBlockMarker,
} from '../utils/blockUtils';

function TargetEditor({ blocks, onTextChange, onAddBlock }) {
  const [enabled, setEnabled] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const textareaRef = useRef(null);
  const [history, setHistory] = useState([]);
  const [currentHistoryIndex, setCurrentHistoryIndex] = useState(-1);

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
      onAddBlock([
        {
          id: `initial-${Date.now()}`,
          text: '',
        },
      ]);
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
  }, [blocks]);

  const adjustHeight = (element) => {
    if (element) {
      element.style.height = '0px';
      const scrollHeight = element.scrollHeight;
      const isH1 = element.classList.contains('h1-style');
      element.style.height = scrollHeight - (isH1 ? 1 : 0) + 'px';
    }
  };

  const handleAddBlock = (index, e) => {
    e?.stopPropagation();
    const newBlock = {
      id: `new-${Date.now()}`,
      text: '',
    };
    const newBlocks = [...blocks];
    newBlocks.splice(index + 1, 0, newBlock);
    onAddBlock(newBlocks);
    setTimeout(() => setEditingId(newBlock.id), 0);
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

    if (e.key === 'Enter') {
      e.preventDefault();
      const cursorPosition = e.target.selectionStart;
      const text = block.text;

      if (text.trim() === '') {
        const newBlock = { id: `new-${Date.now()}`, text: '' };
        const newBlocks = [...blocks];
        newBlocks.splice(index + 1, 0, newBlock);
        onAddBlock(newBlocks);
        setEditingId(newBlock.id);
        return;
      }

      if (cursorPosition === 0) {
        const newBlock = { id: `new-${Date.now()}`, text: '' };
        const newBlocks = [...blocks];
        newBlocks.splice(index, 0, newBlock);
        onAddBlock(newBlocks);
        setTimeout(() => {
          if (textareaRef.current) {
            textareaRef.current.selectionStart = 0;
            textareaRef.current.selectionEnd = 0;
          }
        }, 0);
      } else if (cursorPosition === text.length) {
        handleAddBlock(index);
      } else {
        const beforeText = text.substring(0, cursorPosition);
        const afterText = text.substring(cursorPosition);

        const newBlock = { id: `new-${Date.now()}`, text: afterText };
        const newBlocks = [...blocks];
        newBlocks[index] = { ...block, text: beforeText };
        newBlocks.splice(index + 1, 0, newBlock);
        onAddBlock(newBlocks);
        setTimeout(() => setEditingId(newBlock.id), 0);
      }
    } else if (e.key === 'Backspace') {
      const cursorPosition = e.target.selectionStart;
      const selectionEnd = e.target.selectionEnd;

      if (
        cursorPosition === selectionEnd &&
        cursorPosition === 0 &&
        index > 0
      ) {
        e.preventDefault();
        const newBlocks = [...blocks];
        const previousBlock = newBlocks[index - 1];
        const currentBlock = newBlocks[index];

        if (currentBlock.text.trim() === '') {
          newBlocks.splice(index, 1);
          onAddBlock(newBlocks);
          setEditingId(previousBlock.id);
          setTimeout(() => {
            if (textareaRef.current) {
              const endPosition = previousBlock.text.length;
              textareaRef.current.selectionStart = endPosition;
              textareaRef.current.selectionEnd = endPosition;
            }
          }, 0);
          return;
        }

        const newText = previousBlock.text + currentBlock.text;
        newBlocks[index - 1] = { ...previousBlock, text: newText };
        newBlocks.splice(index, 1);
        onAddBlock(newBlocks);
        setEditingId(previousBlock.id);

        setTimeout(() => {
          if (textareaRef.current) {
            const cursorPos = previousBlock.text.length;
            textareaRef.current.selectionStart = cursorPos;
            textareaRef.current.selectionEnd = cursorPos;
          }
        }, 0);
      }
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      const textarea = e.target;
      const cursorPosition = textarea.selectionStart;

      const isAtTop = textarea.scrollTop === 0;
      const isAtBottom =
        textarea.scrollTop + textarea.clientHeight >= textarea.scrollHeight;

      if (e.key === 'ArrowUp' && isAtTop && cursorPosition === 0) {
        if (index > 0) {
          e.preventDefault();
          const targetBlock = blocks[index - 1];
          setEditingId(targetBlock.id);

          setTimeout(() => {
            if (textareaRef.current) {
              const targetPosition = targetBlock.text.length;
              textareaRef.current.selectionStart = targetPosition;
              textareaRef.current.selectionEnd = targetPosition;
              textareaRef.current.focus();
            }
          }, 0);
        }
      } else if (
        e.key === 'ArrowDown' &&
        isAtBottom &&
        cursorPosition === textarea.value.length
      ) {
        if (index < blocks.length - 1) {
          e.preventDefault();
          const targetBlock = blocks[index + 1];
          setEditingId(targetBlock.id);

          setTimeout(() => {
            if (textareaRef.current) {
              textareaRef.current.selectionStart = 0;
              textareaRef.current.selectionEnd = 0;
              textareaRef.current.focus();
            }
          }, 0);
        }
      }
    }
  };

  useEffect(() => {
    if (editingId && textareaRef.current) {
      adjustHeight(textareaRef.current);
    }
  }, [editingId]);

  const renderBlock = (block, isEditing, index) => {
    const type = getBlockType(block);
    const props = {
      text: block.text,
      isEditing,
      onChange: (e) => {
        onTextChange(block.id, e.target.value);
        adjustHeight(e.target);
      },
      onKeyDown: (e) => handleKeyDown(e, block, index),
      onBlur: () => setEditingId(null),
      autoFocus: true,
      textareaRef: isEditing ? textareaRef : null,
    };

    switch (type) {
      case 'h1':
        return <H1Block {...props} />;
      case 'h2':
        return <H2Block {...props} />;
      case 'h3':
        return <H3Block {...props} />;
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
                    className={`block ${snapshot.isDragging ? 'dragging' : ''}`}
                    onClick={() => setEditingId(block.id)}
                  >
                    <div className='block-controls'>
                      <button
                        className='add-block-inline'
                        onClick={(e) => handleAddBlock(index, e)}
                      >
                        +
                      </button>
                      <div
                        {...provided.dragHandleProps}
                        className='drag-handle'
                      >
                        ⋮⋮
                      </div>
                    </div>
                    <div className='text-content'>
                      <div onClick={() => setEditingId(block.id)}>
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
