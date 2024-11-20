import React, { useEffect, useState, useRef } from 'react';
import { Droppable } from 'react-beautiful-dnd';
import axios from 'axios';
import AIicon from '../assets/aiicon.svg';
import uploadIcon from '../assets/uploadfile.svg';
import editingIcon from '../assets/editing.svg';
import { parseTextIntoBlocks } from '../utils/textParser';
import { createBlock, getBlockType } from '../utils/blockUtils';

function ChatBox({
  droppedBlocks,
  onRemoveBlock,
  editingBlock,
  onClearEditingBlock,
  onUpdateBlocks,
  leftBlocks,
  rightBlocks,
}) {
  const [message, setMessage] = useState('');
  const [enabled, setEnabled] = useState(false);
  const [originalBlock, setOriginalBlock] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const textareaRef = useRef(null);
  const [editingBlockIndex, setEditingBlockIndex] = useState(null);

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

  useEffect(() => {
    if (editingBlock !== null) {
      const updatedEditingBlockIndex = rightBlocks.findIndex(
        (block) => block.id === editingBlock?.id
      );
      setEditingBlockIndex(updatedEditingBlockIndex);
    }
  }, [editingBlock, editingBlockIndex, rightBlocks]);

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

  const handleKeyDown = async (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (isLoading) return;

      onUpdateBlocks(null, null, null, 'accept', false);
      const updatedEditingBlock = rightBlocks.find(
        (block) => block.id === editingBlock?.id
      );

      if (message.trim()) {
        const messageData = {
          message: message,
          editingBlock: updatedEditingBlock
            ? {
                id: updatedEditingBlock.id,
                content: updatedEditingBlock.text,
              }
            : null,
          droppedBlocks: droppedBlocks.map((block) => {
            if (block.type === 'image') {
              return {
                id: block.id,
                type: block.type,
                image: block.image,
              };
            } else {
              return {
                id: block.id,
                content: block.text,
                type: block.type,
              };
            }
          }),
        };

        setIsLoading(true);
        setMessage('');

        try {
          const response = await axios.post(
            'http://127.0.0.1:8000/api/get-ai-response/',
            messageData,
            {
              headers: {
                'Content-Type': 'application/json',
              },
            }
          );

          const replyText = response.data.ai_response;
          const replyBlocks = parseTextIntoBlocks(replyText);

          if (updatedEditingBlock) {
            setOriginalBlock(updatedEditingBlock);
            let updatedBlocks = replyBlocks.map((block) => {
              getBlockType(block);
              return {
                ...createBlock(block.text, block.type),
                status: 'pending',
              };
            });
            if (updatedEditingBlock.text.trim() !== '') {
              updatedBlocks = [
                { ...updatedEditingBlock, status: 'old' },
                ...updatedBlocks,
              ];
            }

            onUpdateBlocks(updatedEditingBlock.id, updatedBlocks);
          } else {
            const newBlocks = replyBlocks.map((block) => {
              getBlockType(block);
              return {
                ...createBlock(block.text, block.type),
                status: 'pending',
              };
            });

            onUpdateBlocks(null, newBlocks);
          }
        } catch (error) {
          console.error('Error:', error);
          // Handle error appropriately
        } finally {
          setIsLoading(false);
        }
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
                <span>Block {editingBlockIndex + 1}</span>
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
                <span>{block.filename} - Block {leftBlocks.findIndex((lb) => lb.id === block.id) + 1}</span>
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
              } ${isLoading ? 'loading' : ''}`}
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
                  placeholder={
                    isLoading ? 'Waiting for response...' : 'What do you want to deliver?'
                  }
                  className='chat-input'
                  rows={1}
                  disabled={isLoading}
                />
                {!isLoading && (
                  <select className='model-select'>
                    <option value="gpt-4">ChatGPT-4o</option>
                    <option value="gpt-3.5">ChatGPT-3.5</option>
                    <option value="claude-3.5">Claude-3.5</option>
                  </select>
                )}
                {isLoading && <div className='loading-spinner'></div>}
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
