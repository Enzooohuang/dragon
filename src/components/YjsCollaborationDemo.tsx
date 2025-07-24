import React from 'react';
import TargetEditor from './TargetEditor';
import { BlockInfo } from '../classes/BlockInfo';
import { CustomElement } from '../types/slate';
import { AIToolType } from '../enums/AIToolType';
import { ContextSourceType } from '../enums/ContextSourceType';

/**
 * Demo component showing how to use TargetEditor with Yjs collaboration
 * This is just for testing - you can remove this file after testing
 */
const YjsCollaborationDemo: React.FC = () => {
  // These are fallback props that won't be used when collaboration is enabled
  const [blocks, setBlocks] = React.useState<BlockInfo[]>([]);

  const handleAddBlock = (newBlocks: BlockInfo[]) => {
    setBlocks(prev => [...prev, ...newBlocks]);
  };

  const handleUpdateBlocks = (newBlocks: BlockInfo[]) => {
    setBlocks(newBlocks);
  };

  const handleAddingBlockToAIContext = (
    blocks: CustomElement[],
    toolType: AIToolType,
    source: ContextSourceType,
  ) => {
    console.log('Adding to AI context:', { blocks, toolType, source });
  };

  return (
    <div className="h-screen flex flex-col">
      <div className="bg-blue-50 p-4 border-b">
        <h2 className="text-lg font-semibold">🚀 Yjs Collaboration Demo</h2>
        <p className="text-sm text-gray-600">
          This editor now supports real-time collaboration!
          Open this page in multiple tabs to see changes sync in real-time.
        </p>
      </div>
      
      <TargetEditor
        // Legacy props (used when collaboration is disabled)
        blocks={blocks}
        onAddBlock={handleAddBlock}
        onUpdateBlocks={handleUpdateBlocks}
        
        // New Yjs collaboration props
        documentId="test-document-1" // Unique ID for this document
        enableCollaboration={true}   // Enable Yjs collaboration
        
        // Existing props
        isLeftSideHidden={false}
        handleAddingBlockToAIContext={handleAddingBlockToAIContext}
        setPendingAIComposerContext={() => {}}
      />
    </div>
  );
};

export default YjsCollaborationDemo;