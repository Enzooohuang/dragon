import { BlockType } from '../enums/BlockType';
import { StatusType } from '../enums/StatusType';
import { CustomText } from '../types/slate';

export interface SlateChildrenBlock {
  children: CustomText[];
}

interface BlockInfoBase {
  block: SlateChildrenBlock;
  id?: string;
  filename: string;
  type: BlockType;
  status: StatusType;
}

export interface RichTextBlockInfoProps extends BlockInfoBase {}

export interface BulletBlockInfoProps extends BlockInfoBase {
  level: number;
}

export interface ImageBlockInfoProps extends BlockInfoBase {
  image: string;
}

export interface CodeBlockInfoProps extends BlockInfoBase {
  language: string;
}

export class BlockInfo {
  block: SlateChildrenBlock;
  id: string;
  filename: string;
  type: BlockType;
  status: StatusType;

  constructor({ filename, type, block, status }: BlockInfoBase) {
    this.id = Math.random().toString(36).substr(2, 9);
    this.filename = filename;
    this.type = type;
    this.block = block;
    this.status = status;
  }

  setStatus(status: StatusType) {
    this.status = status;
  }

  setChildren(children: CustomText[]) {
    this.block.children = children;
  }

  setType(type: BlockType) {
    this.type = type;
  }

  clone(): BlockInfo {
    return new BlockInfo({
      id: Math.random().toString(36).substr(2, 9),
      filename: this.filename,
      type: this.type,
      block: { ...this.block },
      status: this.status,
    });
  }
}

export class RichTextBlockInfo extends BlockInfo {}

export class BulletBlockInfo extends BlockInfo {
  level: number;

  constructor(props: BulletBlockInfoProps) {
    super(props);
    this.level = props.level;
  }

  setLevel(level: number) {
    this.level = level;
  }

  clone(): BulletBlockInfo {
    return new BulletBlockInfo({
      id: Math.random().toString(36).substr(2, 9),
      filename: this.filename,
      type: this.type,
      block: { ...this.block },
      level: this.level,
      status: this.status,
    });
  }
}

export class ImageBlockInfo extends BlockInfo {
  image: string;

  constructor(props: ImageBlockInfoProps) {
    super(props);
    this.image = props.image;
  }

  clone(): ImageBlockInfo {
    return new ImageBlockInfo({
      id: Math.random().toString(36).substr(2, 9),
      filename: this.filename,
      type: this.type,
      image: this.image,
      block: { ...this.block },
      status: this.status,
    });
  }
}

export class CodeBlockInfo extends BlockInfo {
  language: string;

  constructor(props: CodeBlockInfoProps) {
    super(props);
    this.language = props.language;
  }

  setLanguage(language: string) {
    this.language = language;
  }

  clone(): CodeBlockInfo {
    return new CodeBlockInfo({
      id: Math.random().toString(36).substr(2, 9),
      filename: this.filename,
      type: this.type,
      language: this.language,
      block: { ...this.block },
      status: this.status,
    });
  }
}
