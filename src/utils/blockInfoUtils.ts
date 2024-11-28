import { BlockType } from "../enums/BlockType";
import { BlockInfo } from "../classes/BlockInfo";
import { Descendant } from "slate";
import { CustomText } from "../types/slate";
import { ImageBlockInfo } from "../classes/BlockInfo";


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

export const getSlateBlocks = (blocks: BlockInfo[], editable: boolean, showDropIndicatorOnElementID: string | null): Descendant[] => {
  return blocks.map((block, index) => {
    return {...block.block, block: block, type: block.type, editable: editable, showDropIndicator: showDropIndicatorOnElementID === block.id, index: index};
  });
};

export const parseDataToElements = (data: any, editable: boolean): Descendant[] => {
    console.log('data', data);
    return data.map((block: any) => {
        console.log('block', block);
        return {...block.block.block, block: block.block, type: block.type, editable: editable, showDropIndicator: false, index: 0};
    });
};