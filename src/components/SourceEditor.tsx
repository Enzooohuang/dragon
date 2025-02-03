import { useState, useRef, useEffect } from 'react';
import { BlockInfo } from '../classes/BlockInfo';
import '../styles/SourceEditor.css';
import { Editables } from './editor/Editables';
import { CustomElement } from '../types/slate';
import axios from 'axios';
import { parseMarkdown } from '../utils/markdownParser';
import { AIToolType } from '../enums/AIToolType';
import { ContextSourceType } from '../enums/ContextSourceType';

interface PDFResponse {
  [key: string]: any;
}

interface SourceEditorProps {
  blocks: BlockInfo[];
  onUpdateBlocks: (blocks: BlockInfo[]) => void;
  mode: 'input' | 'chat';
  handleAddingBlockToAIContext: (
    block: BlockInfo,
    index: number,
    toolType: AIToolType,
    source: ContextSourceType,
  ) => void;
}

function SourceEditor({
  blocks,
  onUpdateBlocks,
  mode,
  handleAddingBlockToAIContext,
}: SourceEditorProps): JSX.Element {
  const [selectedBlocks, setSelectedBlocks] = useState<CustomElement[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const pdfFiles = Array.from(files).filter(
      (file) => file.type === 'application/pdf',
    );

    if (pdfFiles.length > 0) {
      setIsUploading(true);
      const file = pdfFiles[0];
      const formData = new FormData();
      formData.append('filename', file.name);
      formData.append('pdfFile', file);

      try {
        const response = await axios.post<PDFResponse>(
          'http://127.0.0.1:8000/pdf-converter-api/convert-pdf-to-md/',
          formData,
          {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          },
        );
        const textToUse = response.data.text;
        const imageMap = response.data.images;
        onUpdateBlocks(parseMarkdown(textToUse, imageMap, file.name, true));
      } catch (error) {
        console.error('Error uploading PDF:', error);
      } finally {
        setIsUploading(false);
      }
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileUpload(e.dataTransfer.files);
  };

  return (
    <div
      className={`${
        mode === 'chat' ? 'hidden' : 'split-screen editor source-editor'
      }`}
    >
      <div className={`${blocks.length === 0 ? 'hidden' : ''}`}>
        <Editables
          blocks={blocks}
          editable={false}
          editorId="source"
          selectedBlocks={selectedBlocks}
          onSelectionChange={setSelectedBlocks}
          handleAddingBlockToAIContext={(block, index, toolType) =>
            handleAddingBlockToAIContext(
              block,
              index,
              toolType,
              ContextSourceType.SOURCE,
            )
          }
        />
      </div>
      <div
        className={`${
          blocks.length > 0 ? 'hidden' : ''
        } w-full h-full flex items-center justify-center border-2 border-dashed 
              rounded-lg transition-all duration-300 ease-in-out mb-20 cursor-pointer
              ${
                isDragging
                  ? 'bg-blue-100 border-blue-500'
                  : 'bg-gray-50 border-gray-300 hover:bg-gray-100'
              }`}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          accept="application/pdf"
          onChange={(e) => handleFileUpload(e.target.files)}
        />
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {isUploading ? (
            <div className="text-center text-gray-500">
              <span className="text-5xl mb-4">⏳</span>
              <p className="text-base m-0">Uploading PDF...</p>
            </div>
          ) : (
            <div className="text-center text-gray-500">
              <span className="text-5xl mb-4">📄</span>
              <p className="text-base m-2">Drop PDF files here</p>
              <p className="text-sm m-2">
                or click to select files from your computer
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default SourceEditor;
