import React, { useEffect, useState, useRef, DragEvent, KeyboardEvent } from 'react';
import AIicon from '../assets/aiicon.svg';
import uploadIcon from '../assets/uploadfile.svg';
import editIcon from '../assets/editing.svg';
import { BlockType } from '../enums/BlockType';
import { StatusType } from '../enums/StatusType';
import { BlockInfo } from '../classes/BlockInfo';
import '../styles/Chatbox.css';
import { parseDataToElements } from '../utils/blockInfoUtils';
import { CustomElement } from '../types/slate';
import { Descendant } from 'slate';

interface ChatBoxProps {
  targetEditorBlocks: BlockInfo[];
  selectedBlocks: CustomElement[];
  onRemoveSelectedBlocks: () => void;
}

interface DroppedBlock {
  block: BlockInfo;
  index: number;
  sourceName: string;
}

function ChatBox({
  targetEditorBlocks,
  selectedBlocks,
  onRemoveSelectedBlocks
}: ChatBoxProps): JSX.Element | null {
  const [droppedBlocksMap, setDroppedBlocksMap] = useState<Map<string, DroppedBlock>>(new Map());
  const [message, setMessage] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const editableRef = useRef<HTMLDivElement>(null);
  

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const target = e.currentTarget;
    target.classList.add( 'outline', 'outline-4', 'outline-blue-400', 'bg-blue-50');
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    target.classList.remove('outline', 'outline-4', 'outline-blue-400', 'bg-blue-50');
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const target = e.currentTarget;
    target.classList.remove( 'outline', 'outline-4', 'outline-blue-400', 'bg-blue-50');
    
    const blockData = JSON.parse(e.dataTransfer.getData('application/json'));
    const newElements = parseDataToElements(blockData, true);
    const blocks = newElements.map((element) => (element as CustomElement).block);
    
    setDroppedBlocksMap(prev => {
      const newMap = new Map(prev);
      (blockData as any[])?.forEach((data, index) => {
        const blockInfo = {
          block: blocks[index],
          index: data.path[0],
          sourceName: data.sourceEditor === 'source' ? blocks[index].filename : 'Target'
        };
        newMap.set(blocks[index].id, blockInfo);
      });
      return newMap;
    });
  };

  const onRemoveBlock = (blockId: string) => {
    setDroppedBlocksMap(prev => {
      const newMap = new Map(prev);
      newMap.delete(blockId);
      return newMap;
    });
  };

  const onSendMessage = () => {
    if (!message.trim() && droppedBlocksMap.size === 0) return;

    // Prepare the message data
    const messageData = {
      message: message.trim(),
      blocks: Array.from(droppedBlocksMap.values()).map(blockInfo => ({
        id: blockInfo.block.id,
        content: blockInfo.block.block.children.map(child => child.text).join(''),
        type: blockInfo.block.type,
        index: blockInfo.index,
        sourceName: blockInfo.sourceName
      }))
    };
    
    // Clear the input and dropped blocks after sending
    setMessage('');
    setDroppedBlocksMap(new Map());
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSendMessage();
      
      // Clear the contentEditable div
      if (editableRef.current) {
        editableRef.current.textContent = '';
      }
    }
  };

  return (
    <div className="bg-transparent w-full h-full" >
      {targetEditorBlocks?.some(block => block.status === StatusType.PENDING) && (
        <div className="flex justify-end gap-2 p-1">
          <button className="px-3 py-1 bg-green-500 text-white rounded-lg hover:bg-green-600 text-sm">
            Accept
          </button>
          <button className="px-3 py-1 bg-red-500 text-white rounded-lg hover:bg-red-600 text-sm">
            Reject
          </button>
        </div>
      )}

      <div className="p-2 pl-3 pr-3 pb-4"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}>
        {(selectedBlocks.length > 0 || droppedBlocksMap.size > 0) && (
          <div className="flex flex-nowrap gap-2 p-2 overflow-x-auto border-dashed border-l-2 border-r-2 border-t-2 border-gray-300 rounded-t-lg">
            {selectedBlocks.length > 0 && (
              <div className="flex items-center gap-2 px-2 py-1 bg-gray-50 rounded-lg text-sm flex-shrink-0 border-2 border-blue-400">
                <img src={editIcon} alt="edit" className="w-3 h-3" />
                <span>
                  Editing {selectedBlocks.length > 1 ? `Blocks ${selectedBlocks[0].index} - ${selectedBlocks[selectedBlocks.length - 1].index}` : `Block ${selectedBlocks[0].index}`}
                </span>
                <button 
                  className="ml-1 text-gray-400 hover:text-gray-600"
                  onClick={onRemoveSelectedBlocks}
                >
                  ×
                </button>
              </div>
            )}
            {droppedBlocksMap.size > 0 && Array.from(droppedBlocksMap.values()).map((blockInfo) => (
              <div key={blockInfo.block.id} 
                className="flex items-center gap-2 px-2 py-1 bg-gray-50 rounded-lg text-sm flex-shrink-0">
                <img src={uploadIcon} alt="upload" className="w-3 h-3" />
                <span>
                  {blockInfo.sourceName} - Block {blockInfo.index + 1}
                </span>
                <button 
                  className="ml-1 text-gray-400 hover:text-gray-600"
                  onClick={() => onRemoveBlock(blockInfo.block.id)}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-start gap-2 p-2 pt-3 pb-3 rounded-lg bg-gray-100 shadow-[0_2px_4px_-1px_rgba(0,0,0,0.1),0_2px_4px_-1px_rgba(0,0,0,0.1)]" >
          <img src={AIicon} alt="AI" className="w-5 h-5 mt-0.5 ml-1" />
          <div
            ref={editableRef}
            contentEditable
            onKeyDown={handleKeyDown}
            onInput={(e) => setMessage(e.currentTarget.textContent || '')}
            className="flex-1 min-h-[24px] outline-none overflow-y-auto text-md flex-wrap empty:before:content-[attr(data-placeholder)] empty:before:text-gray-400 empty:before:cursor-text"
            data-placeholder="Want some help? Try drag blocks here for context!"
            role="textbox"
          />
          <select className="px-2 py-1 rounded-lg text-sm bg-transparent border-none outline-none focus:outline-none focus:ring-0 cursor-pointer">
            <option value="gpt-4">ChatGPT-4</option>
            <option value="gpt-3.5">ChatGPT-3.5</option>
            <option value="claude-3.5">Claude-3.5</option>
          </select>
        </div>
      </div>
    </div>
  );
}

export default ChatBox; 