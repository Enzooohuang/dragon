import React, { useState, DragEvent, useEffect, useRef } from 'react';
import ChatBar from './ChatBar';
import axios from 'axios';
import { Editables } from './editor/Editables';
import { BlockInfo, ImageBlockInfo } from '../classes/BlockInfo';
import { StatusType } from '../enums/StatusType';
import {
  parseDataToElements,
  parseAIResponseToBlocks,
} from '../utils/blockInfoUtils';
import { CustomElement } from '../types/slate';
import '../styles/SourceEditor.css';
import uploadIcon from '../assets/uploadfile.svg';
import { AIToolType } from '../enums/AIToolType';
import { ContextSourceType } from '../enums/ContextSourceType';
import { BlockType } from '../enums/BlockType';
import { apiUrl } from '../config';

interface QAEditorProps {
  blocks: BlockInfo[];
  onUpdateBlocks: (blocks: BlockInfo[]) => void;
  mode: 'input' | 'chat';
  handleAddingBlockToAIContext: (
    blocks: CustomElement[],
    toolType: AIToolType,
    source: ContextSourceType,
  ) => void;
  setPendingAIChatbotContext: (
    blocks: { blocks: CustomElement[]; source: ContextSourceType } | undefined,
  ) => void;
  pendingAIChatbotContext?: {
    blocks: CustomElement[];
    source: ContextSourceType;
  };
}

interface DroppedBlock {
  block: BlockInfo;
  index: number;
  sourceName: string;
}

function QAEditor({
  blocks,
  onUpdateBlocks,
  mode,
  handleAddingBlockToAIContext,
  setPendingAIChatbotContext,
  pendingAIChatbotContext,
}: QAEditorProps): JSX.Element {
  const [message, setMessage] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [selectedBlocks, setSelectedBlocks] = useState<CustomElement[]>([]);
  const [droppedBlocksMap, setDroppedBlocksMap] = useState<
    Map<string, DroppedBlock>
  >(new Map());
  const editableRef = useRef<HTMLDivElement>(null);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const target = e.currentTarget;
    target.classList.add(
      'outline',
      'outline-4',
      'outline-blue-400',
      'bg-blue-50',
    );
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    target.classList.remove(
      'outline',
      'outline-4',
      'outline-blue-400',
      'bg-blue-50',
    );
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const target = e.currentTarget;
    target.classList.remove(
      'outline',
      'outline-4',
      'outline-blue-400',
      'bg-blue-50',
    );

    const blockData = JSON.parse(e.dataTransfer.getData('application/json'));
    const newElements = parseDataToElements(blockData, true);
    const blocks = newElements.map(
      (element) => (element as CustomElement).block,
    );

    setDroppedBlocksMap((prev) => {
      const newMap = new Map(prev);
      (blockData as any[])?.forEach((data, index) => {
        let sourceName = '';
        if (data.sourceEditor === 'source') {
          sourceName =
            blocks[index].filename === '' ? 'Chat' : blocks[index].filename;
        } else if (data.sourceEditor === 'target') {
          sourceName = 'Target';
        }
        const blockInfo = {
          block: blocks[index],
          index:
            data.sourceEditor === 'source' ? data.path[0] + 1 : data.path[0],
          sourceName: sourceName,
        };
        newMap.set(blocks[index].id, blockInfo);
      });
      return newMap;
    });

    setTimeout(() => {
      if (editableRef.current) {
        editableRef.current.focus();
      }
    }, 0);
  };

  const onRemoveBlock = (blockId: string) => {
    setDroppedBlocksMap((prev) => {
      const newMap = new Map(prev);
      newMap.delete(blockId);
      return newMap;
    });
    setPendingAIChatbotContext(undefined);
  };

  const handleSend = async () => {
    if (!message.trim()) return;

    let questionMessage = '# Q: ' + message;
    if (droppedBlocksMap.size === 1) {
      questionMessage += ` (with 1 context block)`;
    } else if (droppedBlocksMap.size > 1) {
      questionMessage += ` (with ${droppedBlocksMap.size} context blocks)`;
    }
    const questionBlocks = parseAIResponseToBlocks(
      questionMessage,
      StatusType.ACCEPTED,
      false,
    );
    onUpdateBlocks([...blocks, ...questionBlocks]);

    const messageData = {
      message: message,
      contextBlocks: Array.from(droppedBlocksMap.values()).map((blockInfo) => ({
        content: blockInfo.block.block.children
          .map((child) => child.text)
          .join(''),
        image:
          blockInfo.block.type === BlockType.IMAGE
            ? (blockInfo.block as ImageBlockInfo).image
            : '',
        type: blockInfo.block.type,
        index: blockInfo.index,
        source: blockInfo.sourceName,
      })),
    };

    setIsLoading(true);
    try {
      const response = await axios.post(
        apiUrl('/api/get-chat-response/'),
        {
          message: messageData,
        },
      );

      const newBlocks = parseAIResponseToBlocks(
        response.data.ai_response,
        StatusType.ACCEPTED,
        false,
      );

      onUpdateBlocks([...blocks, ...questionBlocks, ...newBlocks]);

      setMessage('');
    } catch (error) {
      console.error('Failed to get answer:', error);
    } finally {
      setIsLoading(false);
      setDroppedBlocksMap(new Map());
    }
  };

  const handleMessageChange = (newMessage: string) => {
    setMessage(newMessage);
  };

  useEffect(() => {
    if (pendingAIChatbotContext) {
      setDroppedBlocksMap((prev) => {
        const newMap = new Map(prev);
        pendingAIChatbotContext.blocks.forEach((block) => {
          let sourceName = '';
          let index = 0;
          if (pendingAIChatbotContext.source === ContextSourceType.SOURCE) {
            sourceName = block.block.filename;
            index = block.index + 1;
          } else if (
            pendingAIChatbotContext.source === ContextSourceType.TARGET
          ) {
            sourceName = 'Target';
            index = block.index;
          } else if (
            pendingAIChatbotContext.source === ContextSourceType.CHATBOT
          ) {
            sourceName = 'Chat';
            index = block.index + 1;
          }
          newMap.set(block.block.id, {
            block: block.block,
            index: index,
            sourceName: sourceName,
          });
        });
        return newMap;
      });
      setPendingAIChatbotContext(undefined);
      setTimeout(() => {
        if (editableRef.current) {
          editableRef.current.focus();
        }
      }, 0);
    }
  }, [pendingAIChatbotContext, setPendingAIChatbotContext]);

  return (
    <div
      className={`${
        mode === 'input'
          ? 'hidden'
          : 'editor flex flex-col flex-1 overflow-hidden h-full overflow-y-auto overflow-x-hidden bg-white relative min-w-0'
      }`}
    >
      <div className="flex-1 overflow-y-auto relative pl-2 pr-2">
        <Editables
          blocks={blocks}
          editable={false}
          editorId="source"
          selectedBlocks={selectedBlocks}
          onSelectionChange={setSelectedBlocks}
          handleAddingBlockToAIContext={(blocks, toolType) =>
            handleAddingBlockToAIContext(
              blocks,
              toolType,
              ContextSourceType.CHATBOT,
            )
          }
        />
      </div>
      <div className="flex-shrink-0 b-10">
        <div
          className="p-2 pl-3 pr-3 pb-4"
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {droppedBlocksMap.size > 0 && (
            <div className="flex flex-nowrap gap-2 p-2 overflow-x-auto border-dashed border-l-2 border-r-2 border-t-2 border-gray-300 rounded-t-lg">
              {droppedBlocksMap.size > 0 &&
                Array.from(droppedBlocksMap.values()).map((blockInfo) => (
                  <div
                    key={blockInfo.block.id}
                    className="flex items-center gap-2 px-2 py-1 bg-gray-50 rounded-lg text-sm flex-shrink-0"
                  >
                    <img src={uploadIcon} alt="upload" className="w-3 h-3" />
                    <span>
                      {blockInfo.sourceName} - Block {blockInfo.index}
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

          <ChatBar
            message={message}
            isLoading={isLoading}
            onMessageChange={handleMessageChange}
            onSend={handleSend}
            placeholder="Ask AI anything you want!"
            editableRef={editableRef}
          />
        </div>
      </div>
    </div>
  );
}

export default QAEditor;
