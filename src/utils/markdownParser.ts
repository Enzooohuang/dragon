import { BlockType } from '../enums/BlockType';
import { StatusType } from '../enums/StatusType';
import { LanguageType } from '../enums/LanguageType';
import {
  ImageBlockInfo,
  BulletBlockInfo,
  RichTextBlockInfo,
  CodeBlockInfo,
} from '../classes/BlockInfo';
import { getSlateBlock } from './blockInfoUtils';

interface ImageMap {
  [key: string]: string;
}

interface MarkdownBlock {
  type: BlockType;
  content: string | { alt: string; url: string };
}

export function parseMarkdown(
  markdown: string,
  imageMap: ImageMap = {},
  filename: string = '',
  isSource: boolean = false,
  status: StatusType = StatusType.ACCEPTED,
): (RichTextBlockInfo | BulletBlockInfo | ImageBlockInfo)[] {
  const lines = markdown.split('\n');
  const blocks: MarkdownBlock[] = [];
  let isCodeBlock = false;
  let codeContent: string[] = [];
  let hasTitle = false;

  for (let line of lines) {
    line = line.trimEnd();

    if (!line && !isCodeBlock) continue;

    if (line.startsWith('```')) {
      if (isCodeBlock) {
        blocks.push({
          type: BlockType.CODE,
          content: codeContent.join('\n'),
        });
        codeContent = [];
        isCodeBlock = false;
      } else {
        isCodeBlock = true;
      }
      continue;
    }

    if (isCodeBlock) {
      codeContent.push(line);
      continue;
    }

    // Handle headers
    if (line.startsWith('# ')) {
      if (isSource && hasTitle) {
        blocks.push({ type: BlockType.H2, content: line.slice(2).trim() });
      } else {
        blocks.push({ type: BlockType.H1, content: line.slice(2).trim() });
        hasTitle = true;
      }
    } else if (line.startsWith('## ')) {
      blocks.push({ type: BlockType.H2, content: line.slice(3).trim() });
    } else if (line.startsWith('### ')) {
      if (isSource) {
        blocks.push({ type: BlockType.H2, content: line.slice(4).trim() });
      } else {
        blocks.push({ type: BlockType.H3, content: line.slice(4).trim() });
      }
    } else if (line.startsWith('#### ')) {
      blocks.push({ type: BlockType.H2, content: line.slice(5).trim() });
    }
    // Handle bullet points
    else if (/^[*-]\s/.test(line)) {
      blocks.push({ type: BlockType.BULLET, content: line.slice(2).trim() });
    } else if (line.startsWith('$$') && line.endsWith('$$')) {
      blocks.push({
        type: BlockType.FORMULA,
        content: line.slice(2, -2).trim(),
      });
    }
    // Handle images
    else if (line.startsWith('![')) {
      const match = line.match(/!\[(.*?)\]\((.*?)\)/);
      if (match) {
        blocks.push({
          type: BlockType.IMAGE,
          content: {
            alt: match[1],
            url: match[2],
          },
        });
      }
    }
    // Default to paragraph
    else {
      blocks.push({ type: BlockType.PARAGRAPH, content: line });
    }
  }

  // Convert blocks to BlockInfo instances
  return blocks.map((block) => {
    switch (block.type) {
      case BlockType.IMAGE:
        const imgContent = block.content as { alt: string; url: string };
        return new ImageBlockInfo({
          block: getSlateBlock('', BlockType.IMAGE),
          image: imageMap[imgContent.url] || imgContent.url,
          filename,
          type: BlockType.IMAGE,
          status,
        });

      case BlockType.BULLET:
        return new BulletBlockInfo({
          block: getSlateBlock(block.content as string, BlockType.BULLET),
          filename,
          type: BlockType.BULLET,
          level: 0,
          status,
        });
      case BlockType.CODE:
        return new CodeBlockInfo({
          block: getSlateBlock(block.content as string, BlockType.CODE),
          filename,
          language: LanguageType.C,
          type: BlockType.CODE,
          status,
        });
      default:
        return new RichTextBlockInfo({
          block: getSlateBlock(block.content as string, block.type),
          filename,
          type: block.type,
          status,
        });
    }
  });
}
