import React, { useState } from 'react';
import ChatBar from './ChatBar';
import axios from 'axios';
import { Editables } from './editor/Editables';
import { BlockInfo } from '../classes/BlockInfo';
import { StatusType } from '../enums/StatusType';
import { parseAIResponseToBlocks } from '../utils/blockInfoUtils';
import { CustomElement } from '../types/slate';
import '../styles/SourceEditor.css';

interface QAEditorProps {
  blocks: BlockInfo[];
  onUpdateBlocks: (blocks: BlockInfo[]) => void;
  mode: 'input' | 'chat';
}

function QAEditor({
  blocks,
  onUpdateBlocks,
  mode,
}: QAEditorProps): JSX.Element {
  const [message, setMessage] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [selectedBlocks, setSelectedBlocks] = useState<CustomElement[]>([]);
  const handleSend = async () => {
    if (!message.trim()) return;

    const questionBlocks = parseAIResponseToBlocks(
      '# Q: ' + message,
      StatusType.ACCEPTED,
      false,
    );
    onUpdateBlocks([...blocks, ...questionBlocks]);

    setIsLoading(true);
    try {
      const response = await axios.post(
        'http://127.0.0.1:8000/api/get-chat-response/',
        {
          message: message,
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
    }
  };

  const handleMessageChange = (newMessage: string) => {
    setMessage(newMessage);
  };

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
        />
      </div>
      <div className="flex-shrink-0 p-2 pl-3 pr-3 pb-4 b-10">
        <ChatBar
          message={message}
          isLoading={isLoading}
          onMessageChange={handleMessageChange}
          onSend={handleSend}
          placeholder="Ask AI anything you want!"
        />
      </div>
    </div>
  );
}

export default QAEditor;
