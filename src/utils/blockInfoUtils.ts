import { BlockType } from "../enums/BlockType";
import { BlockInfo, SlateBlockWithType } from "../classes/BlockInfo";
import { Descendant } from "slate";
import { ImageBlockInfo } from "../classes/BlockInfo";


interface SlateBlock {
  type: string;
  children: Array<{ text: string }>;
}

export const getSlateBlock = (text: string, type: BlockType): SlateBlock => {
  return {
    type: type,
    children: [{ text }],
  };
}; 

export const getSlateBlocks = (blocks: BlockInfo[], editable: boolean): Descendant[] => {
  return blocks.map((block) => {
    if (block.type === BlockType.IMAGE) {
      return {...block.block, block: block, type: block.type, editable: editable, data: {image: (block as ImageBlockInfo).image}};
    }
    return {...block.block, block: block, id: block.id, type: block.type, editable: editable};
  });
};