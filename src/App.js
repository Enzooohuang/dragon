import { useState, useEffect } from 'react';
import { DragDropContext } from 'react-beautiful-dnd';
import SourceEditor from './components/SourceEditor';
import TargetEditor from './components/TargetEditor';
import { parseTextIntoBlocks } from './utils/textParser';
import { createBlock } from './utils/blockUtils';
import rawText from './example';
import './App.css';
import ChatBox from './components/ChatBox';
import Divider from './components/Divider';

function App() {
  const [leftBlocks, setLeftBlocks] = useState([]);
  const [rightBlocks, setRightBlocks] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [droppedBlocks, setDroppedBlocks] = useState([]);
  const [editingBlock, setEditingBlock] = useState(null);

  useEffect(() => {
    const initialBlocks = parseTextIntoBlocks(rawText);
    setLeftBlocks(initialBlocks);
  }, []);

  const handleDragStart = () => {
    setIsDragging(true);
  };

  const handleDragEnd = (result) => {
    setIsDragging(false);
    const { source, destination } = result;

    if (!destination) {
      return;
    }

    if (source.droppableId === 'left') {
      if (destination.droppableId === 'chat') {
        const sourceBlock = leftBlocks[source.index];
        const isDuplicate = droppedBlocks.some(
          (block) => block.id === sourceBlock.id
        );
        if (!isDuplicate) {
          setDroppedBlocks([...droppedBlocks, sourceBlock]);
        }
        return;
      }

      if (destination.droppableId === 'right') {
        const sourceBlock = leftBlocks[source.index];
        const newBlock = createBlock(sourceBlock.text, sourceBlock.type);

        const newRightBlocks = Array.from(rightBlocks);
        newRightBlocks.splice(destination.index, 0, newBlock);
        setRightBlocks(newRightBlocks);
      }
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

  const addNewBlock = (newBlocks, newEditingBlock, cursorPosition) => {
    setRightBlocks((prevBlocks) => {
      if (newEditingBlock) {
        setEditingBlock(newEditingBlock);
        // Wait for DOM update
        setTimeout(() => {
          const textarea = document.querySelector(
            `[data-block-id="${newEditingBlock.id}"]`
          );
          if (textarea) {
            textarea.focus();
            textarea.selectionStart = cursorPosition;
            textarea.selectionEnd = cursorPosition;
          }
        }, 0);
      }
      return newBlocks;
    });
  };

  const handleRemoveBlock = (blockId) => {
    setDroppedBlocks(droppedBlocks.filter((block) => block.id !== blockId));
  };

  const handleClearEditingBlock = () => {
    setEditingBlock(null);
  };

  const handleUpdateBlocks = (
    editingId,
    updatedBlocks,
    originalBlock,
    action
  ) => {
    console.log(rightBlocks);
    if (action === 'accept') {
      setRightBlocks((prevBlocks) => {
        const newBlocks = prevBlocks.map((block) =>
          block.status === 'pending' ? { ...block, status: 'accepted' } : block
        );
        return newBlocks;
      });
      return;
    }

    if (action === 'reject') {
      if (originalBlock) {
        setRightBlocks((prevBlocks) => {
          const editingIndex = prevBlocks.findIndex(
            (block) => block.id === originalBlock.id
          );
          if (editingIndex !== -1) {
            const blockToRestore = originalBlock;
            const newBlocks = [
              ...prevBlocks.slice(0, editingIndex),
              blockToRestore,
              ...prevBlocks
                .slice(editingIndex + 1)
                .filter((block) => block.status !== 'pending'),
            ];
            // Set editing block in the next tick
            setTimeout(() => setEditingBlock(blockToRestore), 0);
            return newBlocks;
          }
          return prevBlocks;
        });
      } else {
        setRightBlocks((prevBlocks) =>
          prevBlocks.filter((block) => block.status !== 'pending')
        );
      }
      return;
    }

    // Handle normal block updates
    if (editingId) {
      setRightBlocks((prevBlocks) => {
        const editingIndex = prevBlocks.findIndex(
          (block) => block.id === editingId
        );
        if (editingIndex !== -1) {
          const newBlocks = [...prevBlocks];
          newBlocks[editingIndex] = updatedBlocks[0];
          newBlocks.splice(editingIndex + 1, 0, ...updatedBlocks.slice(1));
          // Set editing block in the next tick
          const lastBlock = updatedBlocks[updatedBlocks.length - 1];
          setTimeout(() => setEditingBlock(lastBlock), 0);
          return newBlocks;
        }
        return prevBlocks;
      });
    } else {
      setRightBlocks((prevBlocks) => {
        const newBlocks = [...prevBlocks, ...updatedBlocks];
        // Set editing block in the next tick
        const lastBlock = updatedBlocks[updatedBlocks.length - 1];
        setTimeout(() => setEditingBlock(lastBlock), 0);
        return newBlocks;
      });
    }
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
        <Divider />
        <TargetEditor
          blocks={rightBlocks}
          onTextChange={(id, text) => handleTextChange(id, text, 'right')}
          onAddBlock={addNewBlock}
          onEditBlock={setEditingBlock}
          editingBlock={editingBlock}
        />
        <ChatBox
          droppedBlocks={droppedBlocks}
          onRemoveBlock={handleRemoveBlock}
          editingBlock={editingBlock}
          onClearEditingBlock={handleClearEditingBlock}
          onUpdateBlocks={handleUpdateBlocks}
          rightBlocks={rightBlocks}
        />
      </DragDropContext>
    </div>
  );
}

export default App;
