import { RichTextBlockInfo, BulletBlockInfo, SlateBlock, ImageBlockInfo } from '../classes/BlockInfo';
import { BlockType } from '../enums/BlockType';
import { KeyboardEvent } from 'react';
import { BlockInfo } from '../classes/BlockInfo';
import { StatusType } from '../enums/StatusType';

export const getBlockType = (block: BlockInfo): BlockType => {
//   if (block.type) return block.type;

//   const text = block.text.trim();
//   if (text.match(/!\[.*\]\(.*\)/)) {
//     block.type = BlockType.IMAGE;
//     const match = text.match(/!\[(.*)\]\((.*)\)/);
//     if (match) block.imagePath = match[2];
//     return BlockType.IMAGE;
//   }
//   if (text.startsWith('# ')) {
//     block.text = text.substring(2);
//     block.type = BlockType.H1;
//     return BlockType.H1;
//   }
//   if (text.startsWith('## ')) {
//     block.text = text.substring(3);
//     block.type = BlockType.H2;
//     return BlockType.H2;
//   }
//   if (text.startsWith('### ')) {
//     block.text = text.substring(4);
//     block.type = BlockType.H3;
//     return BlockType.H3;
//   }
//   if (text.startsWith('$$') && text.endsWith('$$')) {
//     block.text = text.substring(2, text.length - 2);
//     block.type = BlockType.FORMULA;
//     return BlockType.FORMULA;
//   }
//   if (text.startsWith('*') || text.startsWith('-')) {
//     block.text = text;
//     block.type = BlockType.BULLET;
//     return BlockType.BULLET;
//   }
//   block.type = BlockType.PARAGRAPH;
  return BlockType.PARAGRAPH;
};

export const getBlockTextAndType = (blockText: string): {text: string, type: BlockType} => {
    const text = blockText.trim();
    if (text.startsWith('# ')) {
        return {
        text: text.substring(2),
        type: BlockType.H1,
        };
    }
    if (text.startsWith('## ')) {
        return {
        text: text.substring(3),
        type: BlockType.H2,
        };
    }
    if (text.startsWith('### ')) {
        return {
        text: text.substring(4),
        type: BlockType.H3,
        };
    }
    if (text.startsWith('$$') && text.endsWith('$$')) {
        return {
        text: text.substring(2, text.length - 2),
        type: BlockType.FORMULA,
        };
    }
    return {text, type: BlockType.PARAGRAPH};
};

export const createBlock = (type: BlockType = BlockType.PARAGRAPH, block: SlateBlock = { children: [{ text: '' }]}, image: string | null = null): BlockInfo => {
  if (type === BlockType.BULLET) {
    return new BulletBlockInfo({
      level: 0,
      filename: '',
      type,
      block,
      status: StatusType.ACCEPTED,
    });
  }

  if (type === BlockType.IMAGE && image) {
    return new ImageBlockInfo({
      filename: '',
      image,
      type: BlockType.IMAGE,
      block,
      status: StatusType.ACCEPTED,
    });
  }

  return new RichTextBlockInfo({
    type,
    filename: '',
    block,
    status: StatusType.ACCEPTED,
  });
};

export const handleBulletBlockKeyDown = (
  e: KeyboardEvent,
  block: BlockInfo,
  setLevel: (level: number) => void,
  onStyleChange?: (blockId: string, newType: BlockType) => void
): void => {
  e.preventDefault();
  const selection = window.getSelection();
  const range = selection?.getRangeAt(0);

  // Check if cursor is at start and no text is selected
  const isAtStart = range?.startOffset === 0 && range?.collapsed;

  const bulletBlock = block as BulletBlockInfo;

  // Handle tab for indentation
  if (e.key === 'Tab') {
    // Only allow indentation change when cursor is at start
    if (isAtStart) {
      if (!e.shiftKey && bulletBlock.level && bulletBlock.level < 4) {
        // Normal tab, increase level
        bulletBlock.level += 1;
        setLevel(bulletBlock.level);
      } else if (e.shiftKey && bulletBlock.level && bulletBlock.level > 0) {
        // Shift+tab, decrease level
        bulletBlock.level -= 1;
        setLevel(bulletBlock.level);
      }
      return;
    }
  }

  // Handle backspace at start
  if (e.key === 'Backspace') {
    if (isAtStart) {
      if (bulletBlock.level && bulletBlock.level > 0) {
        // Decrease bullet level
        bulletBlock.level -= 1;
        setLevel(bulletBlock.level);
      } else {
        // Convert to paragraph if at level 0
        onStyleChange?.(block.id, BlockType.PARAGRAPH);
      }
      return;
    }
  }
};

export const handleImageAndLatexBlockKeyDown = (
  e: KeyboardEvent,
  block: BlockInfo,
  index: number,
  blocks: BlockInfo[],
  handleBlockClick: (id: string) => void,
  onAddBlock: (blocks: BlockInfo[], editingBlock: BlockInfo | null, cursorPosition?: number) => void
): void => {
  if (e.key === 'ArrowUp') {
    e.preventDefault();
    if (index > 0) {
      const targetBlock = blocks[index - 1];
      handleBlockClick(targetBlock.id);
      const targetDiv = document.querySelector(`[data-block-id="${targetBlock.id}"]`);
      if (targetDiv instanceof HTMLElement) {
        targetDiv.focus();
        // Set cursor at end of previous block
        const range = document.createRange();
        const sel = window.getSelection();
        if (sel) {
          range.selectNodeContents(targetDiv);
          range.collapse(false); // false = collapse to end
          sel.removeAllRanges();
          sel.addRange(range);
        }
      }
    }
    return;
  }

  if (e.key === 'ArrowDown') {
    e.preventDefault();
    if (index < blocks.length - 1) {
      const targetBlock = blocks[index + 1];
      handleBlockClick(targetBlock.id);
      const targetDiv = document.querySelector(`[data-block-id="${targetBlock.id}"]`);
      if (targetDiv instanceof HTMLElement) {
        targetDiv.focus();
        // Set cursor at start of next block
        const range = document.createRange();
        const sel = window.getSelection();
        if (sel) {
          range.selectNodeContents(targetDiv);
          range.collapse(true); // true = collapse to start
          sel.removeAllRanges();
          sel.addRange(range);
        }
      }
    }
    return;
  }

  if (e.key === 'Backspace') {
    e.preventDefault();
    const newBlocks = [...blocks];
    newBlocks.splice(index, 1);

    // Focus on previous block if it exists, otherwise next block
    const targetBlock = index > 0 ? blocks[index - 1] : blocks[index + 1];

    if (targetBlock) {
      onAddBlock(newBlocks, targetBlock, targetBlock.block.children[0].text?.length || 0);
    } else {
      onAddBlock(newBlocks, null);
    }
    return;
  }

  if (e.key === 'Enter') {
    e.preventDefault();
    const newBlock = createBlock();
    const newBlocks = [...blocks];
    newBlocks.splice(index + 1, 0, newBlock);
    onAddBlock(newBlocks, newBlock, 0);
    return;
  }
};

export const handleEnterKeyDown = (
  e: KeyboardEvent,
  block: BlockInfo,
  index: number,
  blocks: BlockInfo[],
  onAddBlock: (blocks: BlockInfo[], editingBlock: BlockInfo | null, cursorPosition?: number) => void
): void => {
  e.preventDefault();
  const div = e.target as HTMLDivElement;
  const selection = window.getSelection();
  const range = selection?.getRangeAt(0);

  // Get text content and cursor position
  const text = div.textContent || '';
  const cursorPosition = range?.startOffset || 0;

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
    // Split text at cursor position
    const beforeText = text.substring(0, cursorPosition);
    const afterText = text.substring(cursorPosition);

    const newBlock = block.clone();
    newBlock.block.children[0].text = afterText;
    const newBlocks = [...blocks];
    if (newBlocks[index].block.children[0].text) {
      newBlocks[index].block.children[0].text = beforeText;
    }
    newBlocks.splice(index + 1, 0, newBlock);
    onAddBlock(newBlocks, newBlock, 0);
  }
};

export const handleBackspaceKeyDown = (
  e: KeyboardEvent,
  block: BlockInfo,
  index: number,
  blocks: BlockInfo[],
  onAddBlock: (blocks: BlockInfo[], editingBlock: BlockInfo | null, cursorPosition?: number) => void
): void => {
  const div = e.target as HTMLDivElement;
  const selection = window.getSelection();
  const range = selection?.getRangeAt(0);

  // Check if cursor is at start and no text is selected
  const isAtStart = range?.startOffset === 0 && range?.collapsed;

  if (isAtStart) {
    e.preventDefault();
    const newBlocks = [...blocks];

    // Handle empty block deletion
    if (div.textContent?.trim() === '') {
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
        onAddBlock(newBlocks, prevBlock, prevBlock.block.children[0].text?.length || 0);
        return;
      }
    }

    // Merge with previous block
    if (index > 0) {
      const previousBlock = newBlocks[index - 1];
      const currentBlock = newBlocks[index];

      // Get text content from the divs
      const previousContent = previousBlock.block.children[0].text || '';
      const currentContent = currentBlock.block.children[0].text || '';

      // Create merged content
      const newText = previousContent + currentContent;
      const newBlock = previousBlock.clone();
      newBlock.block.children[0].text = newText;
      // Update previous block with merged content
      newBlocks[index - 1] = newBlock;

      // Remove current block
      newBlocks.splice(index, 1);

      // Update blocks and focus previous block
      onAddBlock(newBlocks, previousBlock, previousBlock.block.children[0].text?.length || 0);
    }
  }
};

export const handleArrowKeyDown = (
  e: KeyboardEvent,
  block: BlockInfo,
  index: number,
  blocks: BlockInfo[],
  handleBlockClick: (id: string) => void
): void => {
  const div = e.target as HTMLDivElement;
  const selection = window.getSelection();
  const range = selection?.getRangeAt(0);

  if (!range) return;

  // Get actual cursor position by counting all text content before cursor
  const getCursorPosition = () => {
    const preCaretRange = range.cloneRange();
    preCaretRange.selectNodeContents(div);
    preCaretRange.setEnd(range.endContainer, range.endOffset);
    return preCaretRange.toString().length;
  };

  // Get total text length considering all text nodes
  const getTotalLength = () => div.textContent?.length || 0;

  // Check if cursor is at the start (Arrow Up) or end (Arrow Down)
  const cursorPosition = getCursorPosition();
  const totalLength = getTotalLength();
  const isAtStart = cursorPosition === 0;
  const isAtEnd = cursorPosition === totalLength;

  if (e.key === 'ArrowUp' && isAtStart) {
    if (index > 0) {
      e.preventDefault();
      const targetBlock = blocks[index - 1];
      const targetDiv = document.querySelector(`[data-block-id="${targetBlock.id}"]`);
      if (targetDiv instanceof HTMLElement) {
        targetDiv.focus();
        // Set cursor at end of previous block
        const range = document.createRange();
        const sel = window.getSelection();
        if (sel) {
          range.selectNodeContents(targetDiv);
          range.collapse(false); // false = collapse to end
          sel.removeAllRanges();
          sel.addRange(range);
        }
      }

      handleBlockClick(targetBlock.id);
    }
    return;
  }

  if (e.key === 'ArrowDown' && isAtEnd) {
    if (index < blocks.length - 1) {
      e.preventDefault();
      const targetBlock = blocks[index + 1];
      const targetDiv = document.querySelector(`[data-block-id="${targetBlock.id}"]`);
      if (targetDiv instanceof HTMLElement) {
        targetDiv.focus();
        // Set cursor at start of next block
        const range = document.createRange();
        const sel = window.getSelection();
        if (sel) {
          range.selectNodeContents(targetDiv);
          range.collapse(true); // true = collapse to start
          sel.removeAllRanges();
          sel.addRange(range);
        }
      }

      handleBlockClick(targetBlock.id);
    }
    return;
  }
}; 