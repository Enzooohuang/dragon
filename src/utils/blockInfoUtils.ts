import { BlockType } from '../enums/BlockType';
import { BlockInfo } from '../classes/BlockInfo';
import { Descendant } from 'slate';
import { CustomText } from '../types/slate';
import { ImageBlockInfo, SlateChildrenBlock } from '../classes/BlockInfo';
import { parseMarkdown } from './markdownParser';
import { StatusType } from '../enums/StatusType';
import { createBlock } from './blockUtils';

export const parseTextIntoMarkdownText = (text: string): CustomText[] => {
  const result: CustomText[] = [];
  let currentText = text;

  // Bold pattern: **text** or __text__
  const boldPattern = /(\*\*|__)(.*?)\1/g;
  // Italic pattern: *text* or _text_
  const italicPattern = /(\*|_)((?!\1).*?)\1/g;

  while (currentText) {
    // Check for bold text
    const boldMatch = boldPattern.exec(currentText);
    // Check for italic text
    const italicMatch = italicPattern.exec(currentText);

    if (!boldMatch && !italicMatch) {
      // No more formatting found, add remaining text
      if (currentText) {
        result.push({ text: currentText });
      }
      break;
    }

    const boldIndex = boldMatch ? boldMatch.index : Infinity;
    const italicIndex = italicMatch ? italicMatch.index : Infinity;

    if (boldIndex < italicIndex) {
      // Handle bold text
      if (boldIndex > 0) {
        result.push({ text: currentText.slice(0, boldIndex) });
      }
      result.push({ text: boldMatch![2], bold: true });
      currentText = currentText.slice(boldIndex + boldMatch![0].length);
      boldPattern.lastIndex = 0;
      italicPattern.lastIndex = 0;
    } else {
      // Handle italic text
      if (italicIndex > 0) {
        result.push({ text: currentText.slice(0, italicIndex) });
      }
      result.push({ text: italicMatch![2], italic: true });
      currentText = currentText.slice(italicIndex + italicMatch![0].length);
      boldPattern.lastIndex = 0;
      italicPattern.lastIndex = 0;
    }
  }
  return result;
};

export const getSlateBlock = (
  text: string,
  type: BlockType,
): SlateChildrenBlock => {
  const parsedText = parseTextIntoMarkdownText(text);
  return {
    children: parsedText,
  };
};

export const getSlateBlocks = (
  blocks: BlockInfo[],
  editable: boolean,
  showDropIndicatorOnElementID: string | null,
): Descendant[] => {
  return blocks.map((block, index) => {
    return {
      ...block.block,
      block: block,
      type: block.type,
      editable: editable,
      showDropIndicator: showDropIndicatorOnElementID === block.id,
      index: index,
    };
  });
};

export const parseDataToElements = (
  data: any,
  editable: boolean,
): Descendant[] => {
  console.log('data', data);
  return data.map((block: any) => {
    const blockInfo = createBlock(
      block.type,
      block.block.block,
      block.block.image || undefined,
      block.block.filename,
      block.block.level || undefined,
      block.block.language || undefined,
    );
    return {
      children: blockInfo.block.children,
      block: blockInfo,
      type: block.type,
      editable: editable,
      showDropIndicator: false,
      index: 0,
    };
  });
};

export const parseAIResponseToBlocks = (
  response: string,
  status: StatusType = StatusType.PENDING,
  shouldFilterH1: boolean = true,
): BlockInfo[] => {
  const blocks = parseMarkdown(response, {}, '', false, status);
  if (shouldFilterH1) {
    return blocks.filter((block) => block.type !== BlockType.H1);
  }
  return blocks;
};
