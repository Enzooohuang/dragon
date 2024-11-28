import { BaseEditor, Element as SlateElement } from 'slate';
import { ReactEditor } from 'slate-react';
import { HistoryEditor } from 'slate-history';
import { BlockInfo, BulletBlockInfo } from '../classes/BlockInfo';
import { BlockType } from '../enums/BlockType';

export type CustomEditor = BaseEditor & ReactEditor & HistoryEditor;

export interface CustomText {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  code?: boolean;
}

export interface CustomElement {
  type: BlockType;
  block: BlockInfo;
  children: CustomText[];
  editable: boolean;
  showDropIndicator: boolean;
  index: number;
}

declare module 'slate' {
  export interface CustomTypes {
    Editor: CustomEditor;
    Element: CustomElement;
    Text: CustomText;
  }
} 

export type MarkFormat = 'bold' | 'italic' | 'underline' | 'code';
export type BlockFormat = BlockType;

export function isBulletElement(node: any): node is {
    type: BlockType.BULLET;
    block: BulletBlockInfo;
} {
    console.log('node', node);
    return (
        SlateElement.isElement(node) &&
        'type' in node &&
        node.type === BlockType.BULLET &&
        'block' in node &&
        node.block instanceof BulletBlockInfo
    );
}