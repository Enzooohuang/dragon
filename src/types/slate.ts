import { BaseEditor } from 'slate';
import { ReactEditor } from 'slate-react';
import { HistoryEditor } from 'slate-history';
import { BlockInfo } from '../classes/BlockInfo';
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
}

declare module 'slate' {
  export interface CustomTypes {
    Editor: CustomEditor;
    Element: CustomElement;
    Text: CustomText;
  }
} 