import React, { useEffect, useState, useRef, ChangeEvent, KeyboardEvent } from 'react';
import { Droppable, DroppableProvided } from 'react-beautiful-dnd';
import axios from 'axios';
import AIicon from '../assets/aiicon.svg';
import uploadIcon from '../assets/uploadfile.svg';
import editingIcon from '../assets/editing.svg';
import { parseTextIntoBlocks } from '../utils/textParser';
import { createBlock, getBlockType } from '../utils/blockUtils';
import { DroppableId } from '../enums/DroppableId';
import { BlockType } from '../enums/BlockType';
import { StatusType } from '../enums/StatusType';
import { BlockInfo, ImageBlockInfo } from '../classes/BlockInfo';

interface ChatBoxProps {
  droppedBlocks: BlockInfo[];
  onRemoveBlock: (blockId: string) => void;
  editingBlock: BlockInfo | null;
  onClearEditingBlock: () => void;
  onUpdateBlocks: (
    editingId: string | null,
    updatedBlocks: BlockInfo[] | null,
    originalBlock?: BlockInfo | null,
    action?: 'accept' | 'reject',
    shouldClearEditingBlock?: boolean
  ) => void;
  leftBlocks: BlockInfo[];
  rightBlocks: BlockInfo[];
}

interface MessageData {
  message: string;
  editingBlock?: {
    id: string;
    content: string;
  } | null;
  droppedBlocks: Array<{
    id: string;
    content?: string;
    type: BlockType;
    image?: string;
  }>;
}

function ChatBox({
  droppedBlocks,
  onRemoveBlock,
  editingBlock,
  onClearEditingBlock,
  onUpdateBlocks,
  leftBlocks,
  rightBlocks,
}: ChatBoxProps): JSX.Element | null {
  const [message, setMessage] = useState<string>('');
  const [enabled, setEnabled] = useState<boolean>(false);
  const [originalBlock, setOriginalBlock] = useState<BlockInfo | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [editingBlockIndex, setEditingBlockIndex] = useState<number | null>(null);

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
        block => block.id === editingBlock?.id
      );
      setEditingBlockIndex(updatedEditingBlockIndex);
    }
  }, [editingBlock, editingBlockIndex, rightBlocks]);

  const adjustHeight = (element: HTMLTextAreaElement): void => {
    if (element) {
      element.style.height = '24px';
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

//   const handleKeyDown = async (e: KeyboardEvent<HTMLTextAreaElement>): Promise<void> => {
//     if (e.key === 'Enter' && !e.shiftKey) {
//       e.preventDefault();
//       if (isLoading) return;

//       onUpdateBlocks(null, null, null, 'accept', false);
//       const updatedEditingBlock = rightBlocks.find(block => block.id === editingBlock?.id);

//       if (message.trim()) {
//         const messageData: MessageData = {
//           message: message,
//           editingBlock: updatedEditingBlock
//             ? {
//                 id: updatedEditingBlock.id,
//                 content: updatedEditingBlock.block.children[0].text || '', // TODO: handle multiple children
//               }
//             : null,
//           droppedBlocks: droppedBlocks.map(block => {
//             if (block.type === BlockType.IMAGE) {
//               return {
//                 id: block.id,
//                 type: block.type,
//                 image: (block as ImageBlockInfo).image,
//               };
//             } else {
//               return {
//                 id: block.id,
//                 content: block.block.children[0].text, // TODO: handle multiple children
//                 type: block.type,
//               };
//             } // TODO: handle formula types
//           }),
//         };

//         setIsLoading(true);
//         setMessage('');

//         try {
//           const response = await axios.post<{ ai_response: string }>(
//             'http://127.0.0.1:8000/api/get-ai-response/',
//             messageData,
//             {
//               headers: {
//                 'Content-Type': 'application/json',
//               },
//             }
//           );

//           const replyText = response.data.ai_response;
//           const replyBlocks = parseTextIntoBlocks(replyText);

//           if (updatedEditingBlock) {
//             setOriginalBlock(updatedEditingBlock);
//             let updatedBlocks = replyBlocks.map(block => createBlock(block.block, getBlockType(block)));
            
            
//             if (updatedEditingBlock.block.children[0].text?.trim() !== '') {
//               updatedEditingBlock.status = StatusType.OLD;
//               updatedBlocks = [updatedEditingBlock, ...updatedBlocks];
//             }

//             onUpdateBlocks(updatedEditingBlock.id, updatedBlocks);
//           } else {
//             const newBlocks = replyBlocks.map(block => ({
//               ...createBlock(block.block, getBlockType(block)),
//               status: StatusType.PENDING,
//             }));

//             onUpdateBlocks(null, newBlocks);
//           }
//         } catch (error) {
//           console.error('Error:', error);
//         } finally {
//           setIsLoading(false);
//         }
//       }
//     }
//   };

  if (!enabled) {
    return null;
  }

  return (
    <>
      {rightBlocks?.some(block => block.status === 'pending') && (
        <div className="floating-controls">
          <button
            className="control-button accept-button"
            onClick={() => onUpdateBlocks(null, null, null, 'accept')}
          >
            Accept
          </button>
          <button
            className="control-button reject-button"
            onClick={() => onUpdateBlocks(null, null, originalBlock, 'reject')}
          >
            Reject
          </button>
        </div>
      )}

      <div className="chat-box">
        {(droppedBlocks.length > 0 || editingBlock) && (
          <div className="dropped-blocks-container">
            {editingBlock && (
              <div className="dropped-block editing">
                <img src={editingIcon} alt="upload" className="upload-icon" />
                <span>Block {editingBlockIndex !== null ? editingBlockIndex + 1 : ''}</span>
                <button className="remove-block" onClick={onClearEditingBlock}>
                  ×
                </button>
              </div>
            )}
            {droppedBlocks.map((block) => (
              <div key={block.id} className="dropped-block">
                <img src={uploadIcon} alt="upload" className="upload-icon" />
                <span>
                  {block.filename} - Block {leftBlocks.findIndex(lb => lb.id === block.id) + 1}
                </span>
                <button className="remove-block" onClick={() => onRemoveBlock(block.id)}>
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
        <Droppable droppableId={DroppableId.CHAT} type="BLOCK">
          {(provided: DroppableProvided, snapshot) => (
            <div
              ref={provided.innerRef}
              {...provided.droppableProps}
              className={`chat-drop-area ${
                snapshot.isDraggingOver ? 'dragging-over' : ''
              } ${isLoading ? 'loading' : ''}`}
            >
              <div className="chat-form">
                <img src={AIicon} alt="AI" className="chat-ai-icon" />
                <textarea
                  ref={textareaRef}
                  value={message}
                  onChange={(e: ChangeEvent<HTMLTextAreaElement>) => {
                    setMessage(e.target.value);
                    adjustHeight(e.target);
                  }}
                  onKeyDown={()=>{}}
                  placeholder={
                    isLoading ? 'Waiting for response...' : 'What do you want to deliver?'
                  }
                  className="chat-input"
                  rows={1}
                  disabled={isLoading}
                />
                {!isLoading && (
                  <select className="model-select">
                    <option value="gpt-4">ChatGPT-4o</option>
                    <option value="gpt-3.5">ChatGPT-3.5</option>
                    <option value="claude-3.5">Claude-3.5</option>
                  </select>
                )}
                {isLoading && <div className="loading-spinner"></div>}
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