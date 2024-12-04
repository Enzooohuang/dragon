import { useState, useEffect } from 'react';
import { BlockInfo } from '../classes/BlockInfo';
import '../styles/SourceEditor.css';
import { Editables } from './editor/Editables';
import { CustomElement } from '../types/slate';

interface SourceEditorProps {
  blocks: BlockInfo[];
}

function SourceEditor({ blocks }: SourceEditorProps): JSX.Element {
  const [selectedBlocks, setSelectedBlocks] = useState<CustomElement[]>([]);
  return (
    <div className="split-screen editor source-editor">
      <Editables
        blocks={blocks}
        editable={false}
        editorId="source"
        selectedBlocks={selectedBlocks}
        onSelectionChange={setSelectedBlocks}
      />
    </div>
  );
}

export default SourceEditor;
