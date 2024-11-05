import { useState, useEffect } from 'react';
import { DragDropContext } from 'react-beautiful-dnd';
import SourceEditor from './components/SourceEditor';
import TargetEditor from './components/TargetEditor';
import { parseTextIntoBlocks } from './utils/textParser';
import rawText from './example';
import './App.css';

function App() {
  const [leftBlocks, setLeftBlocks] = useState([]);
  const [rightBlocks, setRightBlocks] = useState([]);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    // Parse the text into blocks when component mounts
    const initialBlocks = parseTextIntoBlocks(rawText);
    setLeftBlocks(initialBlocks);
  }, []);

  const handleDragStart = () => {
    setIsDragging(true);
  };

  const handleDragEnd = (result) => {
    setIsDragging(false);
    const { source, destination } = result;
    console.log('result', result);

    if (!destination) return;

    if (source.droppableId === 'left' && destination.droppableId === 'right') {
      console.log('source', source);
      const sourceBlock = leftBlocks[source.index];
      const newBlock = {
        ...sourceBlock,
        id: `${sourceBlock.id}-${Date.now()}`,
      };

      const newRightBlocks = Array.from(rightBlocks);
      newRightBlocks.splice(destination.index, 0, newBlock);
      setRightBlocks(newRightBlocks);
    }

    if (source.droppableId === 'right' && destination.droppableId === 'right') {
      const newBlocks = Array.from(rightBlocks);
      const [removed] = newBlocks.splice(source.index, 1);
      newBlocks.splice(destination.index, 0, removed);
      setRightBlocks(newBlocks);
    }
  };

  const handleTextChange = (id, newText, side) => {
    const setBlocks = side === 'left' ? setLeftBlocks : setRightBlocks;
    const blocks = side === 'left' ? leftBlocks : rightBlocks;

    setBlocks(
      blocks.map((block) =>
        block.id === id ? { ...block, text: newText } : block
      )
    );
  };

  const addNewBlock = (newBlocks) => {
    console.log('newBlocks', newBlocks);
    setRightBlocks(newBlocks);
  };

  return (
    <div className='App'>
      <DragDropContext
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <SourceEditor
          blocks={leftBlocks}
          onTextChange={(id, text) => handleTextChange(id, text, 'left')}
          onAddBlock={addNewBlock}
          isDragging={isDragging}
        />
        <TargetEditor
          blocks={rightBlocks}
          onTextChange={(id, text) => handleTextChange(id, text, 'right')}
          onAddBlock={addNewBlock}
        />
      </DragDropContext>
    </div>
  );
}

export default App;
