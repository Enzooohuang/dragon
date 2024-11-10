let blockCounter = 0;

export const getBlockType = (block) => {
  if (block.type) return block.type;

  const text = block.text.trim();
  if (text.match(/!\[.*\]\(.*\)/)) {
    block.type = 'image';
    const match = text.match(/!\[(.*)\]\((.*)\)/);
    block.imagePath = match[2];
    return 'image';
  }
  if (text.startsWith('# ')) {
    block.text = text.substring(2);
    block.type = 'h1';
    return 'h1';
  }
  if (text.startsWith('## ')) {
    block.text = text.substring(3);
    block.type = 'h2';
    return 'h2';
  }
  if (text.startsWith('### ')) {
    block.text = text.substring(4);
    block.type = 'h3';
    return 'h3';
  }
  if (text.startsWith('$$') && text.endsWith('$$')) {
    block.text = text.substring(2, text.length - 2);
    block.type = 'latex';
    return 'latex';
  }
  if (text.startsWith('*') || text.startsWith('-')) {
    block.text = text;
    block.type = 'bullet';
    return 'bullet';
  }
  block.type = 'paragraph';
  return 'paragraph';
};

export const createBlock = (text = '', type = 'paragraph', image = null) => {
  blockCounter++;
  return {
    id: `block-${Date.now()}-${blockCounter}`,
    text,
    type,
    image,
  };
};

export const handleImageAndLatexBlockKeyDown = (e, block, index, blocks, handleBlockClick, onAddBlock) => {
  if (e.key === 'ArrowUp') {
    e.preventDefault();
    if (index > 0) {
      const targetBlock = blocks[index - 1];
      handleBlockClick(targetBlock.id);
      const textarea = document.querySelector(
        `[data-block-id="${targetBlock.id}"]`
      );
      if (textarea) {
        textarea.focus();
        textarea.selectionStart = targetBlock.text.length;
        textarea.selectionEnd = targetBlock.text.length;
      }
    }
    return;
  }

  if (e.key === 'ArrowDown') {
    e.preventDefault();
    if (index < blocks.length - 1) {
      const targetBlock = blocks[index + 1];
      handleBlockClick(targetBlock.id);
      const textarea = document.querySelector(
        `[data-block-id="${targetBlock.id}"]`
      );
      if (textarea) {
        textarea.focus();
        textarea.selectionStart = 0;
        textarea.selectionEnd = 0;
      }
    }
    return;
  }

  if (e.key === 'Backspace') {
    e.preventDefault();
    const newBlocks = [...blocks];
    newBlocks.splice(index, 1);
    
    // Focus on previous block if it exists, otherwise next block
    const targetBlock = index > 0 
      ? blocks[index - 1] 
      : blocks[index + 1];
      
    if (targetBlock) {
      onAddBlock(newBlocks, targetBlock, 0);
    } else {
      onAddBlock(newBlocks);
    }
    return;
  }

  if (e.key === 'Enter') {
    e.preventDefault();
    const newBlock = createBlock('', 'paragraph');
    const newBlocks = [...blocks];
    newBlocks.splice(index + 1, 0, newBlock);
    onAddBlock(newBlocks, newBlock, 0);
    return;
  }
};

export const handleEnterKeyDown = (e, block, index, blocks, onAddBlock) => {
  e.preventDefault();
  const cursorPosition = e.target.selectionStart;
  const text = block.text;

  if (text.trim() === '') {
    const newBlock = createBlock();
    const newBlocks = [...blocks];
    newBlocks.splice(index + 1, 0, newBlock);
    onAddBlock(newBlocks, newBlock, 0);
    return;
  }

  if (cursorPosition === 0) {
    const newBlock = createBlock();
    const newBlocks = [...blocks];
    newBlocks.splice(index, 0, newBlock);
    onAddBlock(newBlocks, newBlock, 0);
  } else if (cursorPosition === text.length) {
    const newBlock = createBlock();
    const newBlocks = [...blocks];
    newBlocks.splice(index + 1, 0, newBlock);
    onAddBlock(newBlocks, newBlock, 0);
  } else {
    const beforeText = text.substring(0, cursorPosition);
    const afterText = text.substring(cursorPosition);

    const newBlock = createBlock(afterText, 'paragraph');
    const newBlocks = [...blocks];
    newBlocks[index] = { ...block, text: beforeText };
    newBlocks.splice(index + 1, 0, newBlock);
    onAddBlock(newBlocks, newBlock, 0);
  }
};

export const handleBackspaceKeyDown = (e, block, index, blocks, onAddBlock) => {
  const cursorPosition = e.target.selectionStart;
  const selectionEnd = e.target.selectionEnd;

  if (cursorPosition === selectionEnd && cursorPosition === 0) {
    e.preventDefault();
    const newBlocks = [...blocks];

    if (block.text.trim() === '') {
      if (index === 0) {
        if (blocks.length === 1) {
          return;
        } else if (blocks.length > 1) {
          const nextBlock = blocks[index + 1];
          newBlocks.splice(index, 1);
          onAddBlock(newBlocks, nextBlock, 0);
          return;
        }
      } else if (index < blocks.length - 1) {
        const prevBlock = blocks[index - 1];
        newBlocks.splice(index, 1);
        onAddBlock(newBlocks, prevBlock, prevBlock.text.length);
        return;
      }
    }

    if (index > 0) {
      const previousBlock = newBlocks[index - 1];
      const currentBlock = newBlocks[index];

      if (currentBlock.text.trim() === '') {
        newBlocks.splice(index, 1);
        const endPosition = previousBlock.text.length;
        onAddBlock(newBlocks, previousBlock, endPosition);
        return;
      }

      const newText = previousBlock.text + currentBlock.text;
      newBlocks[index - 1] = { ...previousBlock, text: newText };
      newBlocks.splice(index, 1);
      const cursorPos = previousBlock.text.length;
      onAddBlock(newBlocks, previousBlock, cursorPos);
    }
  }
};

export const handleArrowKeyDown = (e, block, index, blocks, handleBlockClick) => {
  const textarea = e.target;
  const cursorPosition = textarea.selectionStart;

  if (e.key === 'ArrowUp' && cursorPosition === 0) {
    if (index > 0) {
      e.preventDefault();
      const targetBlock = blocks[index - 1];
      handleBlockClick(targetBlock.id);

      const textarea = document.querySelector(
        `[data-block-id="${targetBlock.id}"]`
      );
      if (textarea) {
        textarea.focus();
        textarea.selectionStart = targetBlock.text.length;
        textarea.selectionEnd = targetBlock.text.length;
      }
    }
    return;
  } 
  
  if (e.key === 'ArrowDown' && cursorPosition === textarea.value.length) {
    if (index < blocks.length - 1) {
      e.preventDefault();
      const targetBlock = blocks[index + 1];
      handleBlockClick(targetBlock.id);

      const textarea = document.querySelector(
        `[data-block-id="${targetBlock.id}"]`
      );
      if (textarea) {
        textarea.focus();
        textarea.selectionStart = 0;
        textarea.selectionEnd = 0;
      }
    }
    return;
  }
};
