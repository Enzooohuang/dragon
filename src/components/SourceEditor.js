import { Droppable, Draggable } from 'react-beautiful-dnd';
import { useEffect, useState, useRef } from 'react';
import { H1Block, H2Block, H3Block, ParagraphBlock, ImageBlock, LaTeXBlock, BulletBlock } from './TextBlocks';
import { getBlockType } from '../utils/blockUtils';
import AIicon from '../assets/aiicon.svg';
import axios from 'axios';
import { parseTextIntoBlocks } from '../utils/textParser';

function SourceEditor({ blocks, onTextChange, onAddBlock, isDragging, filename, mode, setChatBlocks }) {
  const [enabled, setEnabled] = useState(false);
  const [message, setMessage] = useState('');
  const textareaRef = useRef(null);
  const [isLoading, setIsLoading] = useState(false);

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

  const renderBlock = (block, isClone = false) => {
    const type = getBlockType(block);
    const displayText =
      isClone && block.text.length > 30
        ? block.text.substring(0, 30) + '...'
        : block.text;

    const props = {
      text: displayText,
      isEditing: false,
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
      case 'latex':
        return <LaTeXBlock {...props} />;
      case 'bullet':
        return <BulletBlock {...props} />;
      default:
        return <ParagraphBlock {...props} />;
    }
  };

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

  const handleKeyDown = async (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      // Handle send message
      if (message.trim()) {
        // TODO: Handle sending message
        const messageData = {
          message: message,
        }

        const formattedMessage = "# Q: " + message;
        const questionBlock = parseTextIntoBlocks(formattedMessage, {}, 'question');
        setChatBlocks([...blocks, ...questionBlock]);

        setIsLoading(true);
        setMessage('');
        try {
          const response = await axios.post(
            'http://127.0.0.1:8000/api/get-chat-response/',
            messageData,
            {
              headers: {
                'Content-Type': 'application/json',
              },
            }
          );

          const replyText = response.data.ai_response;
          const replyBlocks = parseTextIntoBlocks(replyText, {}, 'chat');

          setChatBlocks([...blocks, ...questionBlock, ...replyBlocks]);
          setIsLoading(false);

        } catch (error) {
          console.error('Error sending message:', error);
        }
      }
    }
  };

  if (!enabled) {
    return null;
  }

  return (
    <div className='split-screen editor source-editor'>
      <Droppable
        droppableId='left'
        isDropDisabled={true}
        type='BLOCK'
      >
        {(provided) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className='text-blocks'
          >
            {blocks.map((block, index) => (
              <Draggable
                key={block.id}
                draggableId={block.id}
                index={index}
              >
                {(provided, snapshot) => (
                  <div style={{ position: 'relative' }}>
                    <div className='block'>
                      <div className='block-controls'>
                        <p className='block-index'>{index + 1}</p>
                        <div
                          className='drag-handle'
                        >
                          ⋮⋮
                        </div>
                      </div>
                      <div className='text-content'>{renderBlock(block)}</div>
                    </div>
                    <div
                      ref={provided.innerRef}
                      {...provided.draggableProps}
                      {...provided.dragHandleProps}
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        height: '32px',
                        width: '32px',
                        cursor: 'grab',
                        opacity: 0,
                        zIndex: 2,
                      }}
                    />
                    {snapshot.isDragging && isDragging && (
                      <div
                        {...provided.draggableProps}
                        style={{
                          ...provided.draggableProps.style,
                        }}
                        className='dragging-clone'
                      >
                        <div className='block-controls'>
                          <div
                            className='drag-handle'
                          >
                            ⋮⋮
                        </div>
                      </div>
                        <div className='clone-text-content'>
                          {renderBlock(block, true)}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </Draggable>
            ))}
            <div style={{ display: 'none' }}>{provided.placeholder}</div>
          </div>
        )}
      </Droppable>
      {mode === 'chat' && (
        <div className='source-chat-box'>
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
                isLoading ? 'Waiting for response...' : 'What do you want to know?'
              }
              className='chat-input'
              rows={1}
              disabled={isLoading}
            />
            {!isLoading && (
              <select className='model-select'>
                <option value="gpt-4">ChatGPT-4o</option>
                <option value="gpt-3.5">ChatGPT-3.5</option>
                <option value="claude">Claude-3.5</option>
              </select>
            )}
            {isLoading && <div className='loading-spinner'></div>}
          </div>
        </div>
      )}
    </div>
  );
}

export default SourceEditor;
