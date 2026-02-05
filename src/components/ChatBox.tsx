import React, { useState, DragEvent, useEffect, useRef } from 'react';
import uploadIcon from '../assets/uploadfile.svg';
import editIcon from '../assets/editing.svg';
import { BlockType } from '../enums/BlockType';
import { StatusType } from '../enums/StatusType';
import { BlockInfo, ImageBlockInfo } from '../classes/BlockInfo';
import '../styles/Chatbox.css';
import {
  parseDataToElements,
  parseAIResponseToBlocks,
} from '../utils/blockInfoUtils';
import { CustomElement } from '../types/slate';
import axios from 'axios';
import ChatBar from './ChatBar';
import { Editor, Transforms } from 'slate';
import { ContextSourceType } from '../enums/ContextSourceType';
import { apiUrl } from '../config';
interface ChatBoxProps {
  targetEditorBlocks: BlockInfo[];
  selectedBlocks: CustomElement[];
  onRemoveSelectedBlocks: () => void;
  onAddBlocks: (blocks: BlockInfo[]) => void;
  editor: Editor;
  pendingAIComposerContext?: {
    blocks: CustomElement[];
    source: ContextSourceType;
  };
  setPendingAIComposerContext: (
    context:
      | {
          blocks: CustomElement[];
          source: ContextSourceType;
        }
      | undefined,
  ) => void;
}

interface DroppedBlock {
  block: BlockInfo;
  index: number;
  sourceName: string;
}

function ChatBox({
  targetEditorBlocks,
  selectedBlocks,
  onRemoveSelectedBlocks,
  onAddBlocks,
  editor,
  pendingAIComposerContext,
  setPendingAIComposerContext,
}: ChatBoxProps): JSX.Element | null {
  const [droppedBlocksMap, setDroppedBlocksMap] = useState<
    Map<string, DroppedBlock>
  >(new Map());
  const [message, setMessage] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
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
      let sourceName = '';
      (blockData as any[])?.forEach((data, index) => {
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

  useEffect(() => {
    if (pendingAIComposerContext) {
      setDroppedBlocksMap((prev) => {
        const newMap = new Map(prev);
        pendingAIComposerContext.blocks.forEach((block) => {
          let sourceName = '';
          let index = 0;
          if (pendingAIComposerContext.source === ContextSourceType.SOURCE) {
            sourceName = block.block.filename;
            index = block.index + 1;
          } else if (
            pendingAIComposerContext.source === ContextSourceType.TARGET
          ) {
            sourceName = 'Target';
            index = block.index;
          } else if (
            pendingAIComposerContext.source === ContextSourceType.CHATBOT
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
      setPendingAIComposerContext(undefined);

      setTimeout(() => {
        if (editableRef.current) {
          editableRef.current.focus();
        }
      }, 0);
    }
  }, [pendingAIComposerContext, setPendingAIComposerContext]);

  const onRemoveBlock = (blockId: string) => {
    setDroppedBlocksMap((prev) => {
      const newMap = new Map(prev);
      newMap.delete(blockId);
      return newMap;
    });
  };

  const onAcceptBlocks = (shouldDeselect: boolean | undefined = true) => {
    targetEditorBlocks.forEach((block) => {
      if (block.status === StatusType.PENDING) {
        block.setStatus(StatusType.ACCEPTED);
      }
    });
    targetEditorBlocks = targetEditorBlocks.filter(
      (block) => block.status !== StatusType.OLD,
    );
    Editor.withoutNormalizing(editor, () => {
      if (shouldDeselect) {
        Transforms.deselect(editor);
      }
    });
    onAddBlocks(targetEditorBlocks);
  };

  const onRejectBlocks = () => {
    targetEditorBlocks.forEach((block) => {
      if (block.status === StatusType.OLD) {
        block.setStatus(StatusType.ACCEPTED);
      }
    });
    targetEditorBlocks = targetEditorBlocks.filter(
      (block) => block.status !== StatusType.PENDING,
    );
    Editor.withoutNormalizing(editor, () => {
      Transforms.deselect(editor);
    });
    onAddBlocks(targetEditorBlocks);
  };

  const replaceBlocks = (newBlocks: BlockInfo[]) => {
    selectedBlocks.forEach((block) => {
      targetEditorBlocks[block.index].setStatus(StatusType.OLD);
    });

    let insertIndex = 0;
    if (selectedBlocks.length === 0) {
      insertIndex = targetEditorBlocks.length;
    } else {
      insertIndex = selectedBlocks[selectedBlocks.length - 1].index + 1;
    }

    const newTargetEditorBlocks = [
      ...targetEditorBlocks.slice(0, insertIndex),
      ...newBlocks,
      ...targetEditorBlocks.slice(insertIndex),
    ];

    onAddBlocks(newTargetEditorBlocks);
  };

  const onSendMessage = async () => {
    if (!message.trim() && droppedBlocksMap.size === 0) return;

    setIsLoading(true);

    // Prepare the message data
    const messageData = {
      message: message.trim(),
      sourceBlocks: Array.from(droppedBlocksMap.values()).map((blockInfo) => ({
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
      editingBlocks: selectedBlocks.map((block) => ({
        content: block.block.block.children.map((child) => child.text).join(''),
        image:
          block.block.type === BlockType.IMAGE
            ? (block.block as ImageBlockInfo).image
            : '',
        type: block.type,
        index: block.index,
      })),
    };

    try {
      const response = await axios.post(
        apiUrl('/api/get-ai-response/'),
        {
          message: messageData,
        },
      );

      console.log('API Response:', response.data);

      const newBlocks = parseAIResponseToBlocks(response.data.ai_response);
      replaceBlocks(newBlocks);
      onRemoveSelectedBlocks();
    } catch (error) {
      console.error('API call failed:', error);
    } finally {
      setIsLoading(false);
    }

    // Clear the input and dropped blocks after sending
    setMessage('');
    setDroppedBlocksMap(new Map());
  };

  return (
    <div className="bg-transparent w-full h-full relative">
      {targetEditorBlocks?.some(
        (block) => block.status === StatusType.PENDING,
      ) && (
        <div className="absolute top-[-15px] right-5 z-10 flex justify-end gap-2 p-2 bg-transparent">
          <button
            className="px-3 py-1 bg-[#017b01] backdrop-blur-sm text-white rounded-lg hover:bg-[#009100] text-sm transition-colors shadow-sm"
            onClick={() => onAcceptBlocks()}
          >
            Accept
          </button>
          <button
            className="px-3 py-1 bg-[#bb1324] backdrop-blur-sm text-white rounded-lg hover:bg-[#d0192c] text-sm transition-colors shadow-sm"
            onClick={onRejectBlocks}
          >
            Reject
          </button>
        </div>
      )}

      <div
        className="p-2 pl-3 pr-3 pb-4"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {(selectedBlocks.length > 0 || droppedBlocksMap.size > 0) && (
          <div className="flex flex-nowrap gap-2 p-2 overflow-x-auto border-dashed border-l-2 border-r-2 border-t-2 border-gray-300 rounded-t-lg">
            {selectedBlocks.length > 0 && (
              <div className="flex items-center gap-2 px-2 py-1 bg-gray-50 rounded-lg text-sm flex-shrink-0 border-2 border-blue-400">
                <img src={editIcon} alt="edit" className="w-3 h-3" />
                <span>
                  Editing{' '}
                  {selectedBlocks.length > 1
                    ? `Blocks ${selectedBlocks[0].index} - ${
                        selectedBlocks[selectedBlocks.length - 1].index
                      }`
                    : `Block ${selectedBlocks[0].index}`}
                </span>
                <button
                  className="ml-1 text-gray-400 hover:text-gray-600"
                  onClick={onRemoveSelectedBlocks}
                >
                  ×
                </button>
              </div>
            )}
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
          onMessageChange={setMessage}
          onSend={() => {
            onAcceptBlocks(false);
            onSendMessage();
          }}
          placeholder="Want some help? Try drag blocks here for context!"
          editableRef={editableRef}
        />
      </div>
    </div>
  );
}

export default ChatBox;
