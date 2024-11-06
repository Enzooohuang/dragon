import React, { useEffect, useState, useRef } from 'react';
import { Droppable } from 'react-beautiful-dnd';
import AIicon from '../assets/aiicon.svg';

function ChatBox({ droppedBlocks, onRemoveBlock }) {
  const [message, setMessage] = useState('');
  const [enabled, setEnabled] = useState(false);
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
    console.log('droppedBlocks', droppedBlocks);
    if (textareaRef.current) {
      adjustHeight(textareaRef.current);
    }
  }, [message, droppedBlocks]);

  if (!enabled) {
    return null;
  }

  return (
    <div className='chat-box'>
      {droppedBlocks.length > 0 && (
        <div className='dropped-blocks-container'>
          {droppedBlocks.map((block, index) => (
            <div
              key={block.id}
              className='dropped-block'
            >
              Block {block.id}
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
  );
}

export default ChatBox;
