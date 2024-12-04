import {
  ImageBlockInfo,
  BulletBlockInfo,
  RichTextBlockInfo,
} from '../classes/BlockInfo';
import { BlockType } from '../enums/BlockType';
import { getBlockTextAndType } from './blockUtils';
import { getSlateBlock } from './blockInfoUtils';
import { StatusType } from '../enums/StatusType';
interface ImageMap {
  [key: string]: string;
}

// deprecated

export function parseTextIntoBlocks(
  text: string,
  imageMap: ImageMap = {},
  filename: string = '',
  status: StatusType = StatusType.ACCEPTED,
): (RichTextBlockInfo | BulletBlockInfo | ImageBlockInfo)[] {
  console.log('imageMap', imageMap);
  // First, normalize line endings
  const lines = text
    .replace(/\r\n/g, '\n') // Normalize line endings
    .split('\n');

  const paragraphs: string[] = [];
  let currentParagraph: string[] = [];

  // console.log('lines', lines);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmedLine = line.trimEnd();

    // If it's a header or empty line, end current paragraph and start new one
    if (trimmedLine.startsWith('#') || trimmedLine === '') {
      // Save current paragraph if it exists
      if (currentParagraph.length > 0) {
        paragraphs.push(currentParagraph.join('\n'));
        currentParagraph = [];
      }

      // If it's a header, add it as its own paragraph
      if (trimmedLine.startsWith('#')) {
        paragraphs.push(trimmedLine);
      }
    } else {
      // Add line to current paragraph
      currentParagraph.push(line);
    }
  }

  // Add any remaining paragraph
  if (currentParagraph.length > 0) {
    paragraphs.push(currentParagraph.join('\n'));
  }

  // Filter out empty paragraphs and process each paragraph
  return paragraphs
    .filter((para) => para !== '')
    .map((paragraph) => {
      // Rest of your existing parsing logic...
      if (paragraph.startsWith('![') && paragraph.includes('](')) {
        // Handle image blocks
        const imageMatch = paragraph.match(/!\[(.*?)\]\((.*?)\)/);
        if (imageMatch && imageMatch[2] in imageMap) {
          return new ImageBlockInfo({
            block: getSlateBlock('', BlockType.IMAGE),
            image: imageMap ? imageMap[imageMatch[2]] : imageMatch[2],
            filename: filename,
            type: BlockType.IMAGE,
            status,
          });
        }
      }

      const bulletMatch = paragraph.match(/^(\s*)[*-]\s(.*)$/);
      // Handle bullet points
      if (bulletMatch) {
        return new BulletBlockInfo({
          block: getSlateBlock(bulletMatch[2], BlockType.BULLET),
          filename: filename,
          type: BlockType.BULLET,
          level: bulletMatch[1]?.length || 0,
          status,
        });
      }

      // Default to rich text block
      const { text, type } = getBlockTextAndType(paragraph);
      return new RichTextBlockInfo({
        block: getSlateBlock(text, type),
        filename: filename,
        type,
        status,
      });
    });
}
