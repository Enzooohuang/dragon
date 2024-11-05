import React, { useEffect, useState, useRef } from 'react';
import { Droppable } from 'react-beautiful-dnd';
import AIicon from '../assets/aiicon.svg';

function ChatBox({ droppedBlockIndex }) {
  const [message, setMessage] = useState('');
  const [enabled, setEnabled] = useState(false);
  const textareaRef = useRef(null);

  useEffect(() => {
    const animation = requestAnimationFrame(() => {
      setEnabled(true);
    });

    return () => {
      cancelAnimationFrame(animation);
      setEnabled(false);
    };
  }, []);

  // Adjust textarea height as content changes
  const adjustHeight = (element) => {
    if (element) {
      element.style.height = 'auto';
      element.style.height = element.scrollHeight + 'px';
    }
  };

  useEffect(() => {
    if (textareaRef.current) {
      adjustHeight(textareaRef.current);
    }
  }, [message]);

  if (!enabled) {
    return null;
  }

  return (
    <div className='chat-box'>
      {droppedBlockIndex !== null && (
        <div className='dropped-block-info'>
          Block {droppedBlockIndex + 1} selected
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
