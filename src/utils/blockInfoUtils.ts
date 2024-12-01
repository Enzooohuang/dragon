import { BlockType } from '../enums/BlockType';
import { BlockInfo } from '../classes/BlockInfo';
import { Descendant } from 'slate';
import { CustomText } from '../types/slate';
import { ImageBlockInfo } from '../classes/BlockInfo';
import { parseTextIntoBlocks } from './textParser';
import { StatusType } from '../enums/StatusType';
import { createBlock } from './blockUtils';

interface SlateBlock {
  type: string;
  children: CustomText[];
}

export const getSlateBlock = (text: string, type: BlockType): SlateBlock => {
  return {
    type: type,
    children: [{ text }],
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
) => {
  const blocks = parseTextIntoBlocks(response, {}, '', status);
  if (shouldFilterH1) {
    return blocks.filter((block) => block.type !== BlockType.H1);
  }
  return blocks;
};
