import React, { useEffect, useState, useRef } from 'react';
import { Droppable } from 'react-beautiful-dnd';
import AIicon from '../assets/aiicon.svg';
import uploadIcon from '../assets/uploadfile.svg';
import editingIcon from '../assets/editing.svg';
import exampleReply from '../exampleReply';
import { parseTextIntoBlocks } from '../utils/textParser';
import { createBlock, getBlockType } from '../utils/blockUtils';

function ChatBox({
  droppedBlocks,
  onRemoveBlock,
  editingBlock,
  onClearEditingBlock,
  onUpdateBlocks,
  rightBlocks,
}) {
  const [message, setMessage] = useState('');
  const [enabled, setEnabled] = useState(false);
  const [originalBlock, setOriginalBlock] = useState(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      const handleResize = () => {
        requestAnimationFrame(() => {
          adjustHeight(textarea);
        });
      };

      adjustHeight(textarea);
      window.addEventListener('resize', handleResize);

      return () => {
        window.removeEventListener('resize', handleResize);
      };
    }
  }, [textareaRef]);

  useEffect(() => {
    const animation = requestAnimationFrame(() => {
      setEnabled(true);
    });

    return () => {
      cancelAnimationFrame(animation);
      setEnabled(false);
    };
  }, []);

  // Adjust height only when text exceeds one line
  const adjustHeight = (element) => {
    if (element) {
      element.style.height = '24px'; // Reset to one line
      // Only adjust if content exceeds one line
      const scrollHeight = element.scrollHeight - 16;
      if (scrollHeight > 24) {
        element.style.height = `${scrollHeight}px`;
      }
    }
  };

  useEffect(() => {
    if (textareaRef.current) {
      adjustHeight(textareaRef.current);
    }
  }, [message, droppedBlocks]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onUpdateBlocks(null, null, null, 'accept');
      if (message.trim()) {
        const messageData = {
          message: message,
          editingBlock: editingBlock
            ? {
                id: editingBlock.id,
                content: editingBlock.text,
              }
            : null,
          droppedBlocks: droppedBlocks.map((block) => ({
            id: block.id,
            content: block.text,
          })),
        };

        console.log('Sending message:', messageData);

        // Parse reply into blocks
        const replyBlocks = parseTextIntoBlocks(exampleReply);

        if (editingBlock) {
          setOriginalBlock({ ...editingBlock, status: 'accepted' });
          // Convert parsed blocks into proper format with types and pending status
          const updatedBlocks = replyBlocks.map((block, index) => {
            getBlockType(block);
            if (index === 0) {
              return {
                ...editingBlock,
                text: block.text,
                type: block.type,
                status: 'pending',
              };
            }
            return {
              ...createBlock(block.text, block.type),
              status: 'pending',
            };
          });

          onUpdateBlocks(editingBlock.id, updatedBlocks);
        } else {
          // Handle new blocks
          const newBlocks = replyBlocks.map((block) => {
            getBlockType(block);
            return {
              ...createBlock(block.text, block.type),
              status: 'pending',
            };
          });

          onUpdateBlocks(null, newBlocks);
        }

        setMessage('');
      }
    }
  };

  if (!enabled) {
    return null;
  }

  return (
    <>
      {/* Floating Controls */}
      {rightBlocks?.some((block) => block.status === 'pending') && (
        <div className='floating-controls'>
          <button
            className='control-button accept-button'
            onClick={() => onUpdateBlocks(null, null, null, 'accept')}
          >
            Accept
          </button>
          <button
            className='control-button reject-button'
            onClick={() => onUpdateBlocks(null, null, originalBlock, 'reject')}
          >
            Reject
          </button>
        </div>
      )}

      {/* Rest of the ChatBox component */}
      <div className='chat-box'>
        {(droppedBlocks.length > 0 || editingBlock) && (
          <div className='dropped-blocks-container'>
            {editingBlock && (
              <div className='dropped-block editing'>
                <img
                  src={editingIcon}
                  alt='upload'
                  className='upload-icon'
                />
                <span>{editingBlock.id}</span>
                <button
                  className='remove-block'
                  onClick={() => {
                    onClearEditingBlock();
                  }}
                >
                  ×
                </button>
              </div>
            )}
            {droppedBlocks.map((block, index) => (
              <div
                key={block.id}
                className='dropped-block'
              >
                <img
                  src={uploadIcon}
                  alt='upload'
                  className='upload-icon'
                />
                <span>Block {block.id}</span>
                <button
                  className='remove-block'
                  onClick={() => onRemoveBlock(block.id)}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
        <Droppable
          droppableId='chat'
          type='BLOCK'
        >
          {(provided, snapshot) => (
            <div
              ref={provided.innerRef}
              {...provided.droppableProps}
              className={`chat-drop-area ${
                snapshot.isDraggingOver ? 'dragging-over' : ''
              }`}
            >
              <div className='chat-form'>
                <img
                  src={AIicon}
                  alt='AI'
                  className='chat-ai-icon'
                />
                <textarea
                  ref={textareaRef}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    adjustHeight(e.target);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder='Say something...'
                  className='chat-input'
                  rows={1}
                />
              </div>
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </div>
    </>
  );
}

export default ChatBox;
