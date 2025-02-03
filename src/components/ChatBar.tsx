import React, { useRef } from 'react';
import AIicon from '../assets/aiicon.svg';
import { CircularProgress } from '@mui/material';

interface ChatBarProps {
  message: string;
  isLoading: boolean;
  onMessageChange: (message: string) => void;
  onSend: () => void;
  placeholder: string;
  showModelSelector?: boolean;
  editableRef?: React.RefObject<HTMLDivElement>;
}

function ChatBar({
  message,
  isLoading,
  onMessageChange,
  onSend,
  placeholder,
  showModelSelector = true,
  editableRef: externalRef,
}: ChatBarProps): JSX.Element {
  const internalRef = useRef<HTMLDivElement>(null);
  const editableRef = externalRef || internalRef;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (message.trim() === '') return;
      onSend();

      // Clear the contentEditable div
      if (editableRef.current) {
        editableRef.current.textContent = '';
      }
    }
  };

  return (
    <div className="flex items-start gap-2 p-2 pt-3 pb-3 rounded-lg bg-gray-100 shadow-[0_2px_4px_-1px_rgba(0,0,0,0.1),0_2px_4px_-1px_rgba(0,0,0,0.1)]">
      <img src={AIicon} alt="AI" className="w-5 h-5 mt-0.5 ml-1" />
      <div
        ref={editableRef}
        contentEditable={!isLoading}
        onKeyDown={handleKeyDown}
        onInput={(e) => onMessageChange(e.currentTarget.textContent || '')}
        className="flex-1 min-h-[24px] outline-none overflow-y-auto text-md flex-wrap empty:before:content-[attr(data-placeholder)] empty:before:text-gray-400 empty:before:cursor-text"
        data-placeholder={isLoading ? 'Waiting for response...' : placeholder}
        role="textbox"
      />
      {showModelSelector && !isLoading && (
        <select className="px-2 py-1 rounded-lg text-sm bg-transparent border-none outline-none focus:outline-none focus:ring-0 cursor-pointer">
          <option value="gpt-4">ChatGPT-4o</option>
          <option value="gpt-3.5">ChatGPT-3.5</option>
          <option value="claude-3.5">Claude-3.5</option>
        </select>
      )}
      {isLoading && (
        <CircularProgress
          size={18}
          thickness={5}
          sx={{
            margin: '4px 8px',
            color: '#3498db',
          }}
        />
      )}
    </div>
  );
}

export default ChatBar;
