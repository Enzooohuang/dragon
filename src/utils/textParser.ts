import { ImageBlockInfo, BulletBlockInfo, RichTextBlockInfo } from '../classes/BlockInfo';
import { BlockType } from '../enums/BlockType';
import { getBlockTextAndType } from './blockUtils';
import { getSlateBlock } from './blockInfoUtils';
import { StatusType } from '../enums/StatusType';
interface ImageMap {
  [key: string]: string;
}

export function parseTextIntoBlocks(
  text: string, 
  imageMap: ImageMap = {}, 
  filename: string = ''
): (RichTextBlockInfo | BulletBlockInfo | ImageBlockInfo)[] {
  // Remove escaped newlines and replace with actual newlines
  const cleanText = text
    .replace(/\\n/g, '\n')
    // Remove the surrounding quotes if they exist
    .replace(/^'|'$/g, '');

  // Split into lines first
  const lines = cleanText.split('\n');
  const blocks: (RichTextBlockInfo | BulletBlockInfo)[] = [];
  let currentBlock = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trimEnd(); // Remove trailing spaces but keep leading spaces
    
    // Check if line is a bullet point
    const bulletMatch = line.match(/^(\s*)[*-]\s(.*)$/);
    if (bulletMatch) {
      // If there was a previous block, add it
      if (currentBlock.trim()) {
        const {text, type} = getBlockTextAndType(currentBlock);
        blocks.push(new RichTextBlockInfo({
          block: getSlateBlock(text, type),
          filename: filename,
          type,
          status: StatusType.ACCEPTED,
        }));
        currentBlock = '';
      }

      // Add bullet point as a new block
      const indentLevel = bulletMatch[1].length; // Count spaces before * or -
      const bulletText = bulletMatch[2];
      blocks.push(new BulletBlockInfo({
        block: getSlateBlock(bulletText, BlockType.BULLET),
        filename: filename,
        type: BlockType.BULLET,
        level: indentLevel,
        status: StatusType.ACCEPTED,
      }));
    } else if (line.trim() === '') {
      // Empty line - add current block if exists
      if (currentBlock.trim()) {
        const {text, type} = getBlockTextAndType(currentBlock);
        blocks.push(new RichTextBlockInfo({
          block: getSlateBlock(text, type),
          filename: filename,
          type,
          status: StatusType.ACCEPTED,
        }));
        currentBlock = '';
      }
    } else {
      // Regular text - append to current block
      currentBlock += (currentBlock ? '\n' : '') + line;
    }
  }

  // Add any remaining block
  if (currentBlock.trim()) {
    const {text, type} = getBlockTextAndType(currentBlock);
    blocks.push(new RichTextBlockInfo({
      block: getSlateBlock(text, type),
      filename: filename,
      type,
      status: StatusType.ACCEPTED,
    }));
  }

  // Handle images in blocks
  const result = blocks.map((block) => {
    const match = block.block.children[0].text.match(/!\[.*?\]\((.*?)\)/);
    if (match && imageMap[match[1]]) {
      return new ImageBlockInfo({
        block: getSlateBlock(match[1], BlockType.IMAGE),
        image: imageMap[match[1]],
        filename: filename,
        type: BlockType.IMAGE,
        status: StatusType.ACCEPTED,
      });
    }
    return block;
  });

  console.log(result);

  return result;
} 