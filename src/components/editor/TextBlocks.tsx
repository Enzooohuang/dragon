import React, {
  useEffect,
  useRef,
  useState,
  useMemo,
  useCallback,
  KeyboardEvent,
} from 'react';
import 'katex/dist/katex.min.css';
import Latex from '@matejmazur/react-katex';
import '../../styles/TextBlockStyles.css';
import { handleBulletBlockKeyDown } from '../../utils/blockUtils';
// import { Block } from './Editor';
import { BlockType } from '../../enums/BlockType';
import { BulletBlockInfo } from '../../classes/BlockInfo';
import { CustomElement } from '../../types/slate';

interface BlockWrapperProps {
  children: React.ReactNode;
}

interface BlockProps {
  block: any;
  className?: string;
  isEditing?: boolean;
  image?: string;
  onKeyDown?: (e: KeyboardEvent<HTMLDivElement>) => void;
  id?: string;
  editable: boolean;
  onStyleChange?: (blockId: string, newType: BlockType) => void;
}

const BlockWrapper = ({ children }: BlockWrapperProps): JSX.Element => (
  <div className="block-content">{children}</div>
);

export const ImageBlock = ({
  block,
  className,
  isEditing,
  image,
  onKeyDown,
  id,
}: BlockProps): JSX.Element => {
  const divRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isEditing && divRef.current) {
      divRef.current.focus();
    }
  }, [isEditing]);

  return (
    <BlockWrapper>
      <div
        ref={divRef}
        className={`image-block ${className || ''}`}
        tabIndex={isEditing ? 0 : -1}
        onKeyDown={onKeyDown}
        data-block-id={id}
        style={{ outline: 'none' }}
      >
        <img src={block.image} alt="Example" className="block-image" />
      </div>
    </BlockWrapper>
  );
};

export const LaTeXBlock = (props: BlockProps): JSX.Element => {
  const { block, isEditing, onKeyDown, id } = props;
  const divRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isEditing && divRef.current) {
      divRef.current.focus();
    }
  }, [isEditing]);

  return (
    <BlockWrapper>
      <div
        className="latex-display"
        ref={divRef}
        tabIndex={isEditing ? 0 : -1}
        onKeyDown={onKeyDown}
        data-block-id={id}
        style={{ outline: 'none' }}
      >
        <Latex math={block.block.text || ''} block errorColor={'#cc0000'} />
      </div>
    </BlockWrapper>
  );
};

interface BulletBlockProps {
  element: CustomElement;
  children: React.ReactNode;
}

export const BulletBlock: React.FC<BulletBlockProps> = ({
  element,
  children,
}) => {
  const indentLevel = (element.block as BulletBlockInfo).level || 0;
  const indentClass = `indent-${indentLevel}`;

  const getBulletSymbol = (level: number): string => {
    if (level % 4 === 0) return '●';
    if (level % 4 === 1) return '○';
    if (level % 4 === 2) return '■';
    return '□';
  };

  return (
    <div className={`flex items-start ${indentClass} w-full`}>
      <span
        contentEditable={false}
        suppressContentEditableWarning
        className="mr-2 select-none text-[10px] mt-1.5 flex-shrink-0"
      >
        {getBulletSymbol(indentLevel)}
      </span>
      {children}
    </div>
  );
};

export const RichTextBlock = ({
  block,
  onKeyDown,
  editable,
  isEditing,
}: BlockProps): JSX.Element => {
  const [statusStyle, setStatusStyle] = useState<string>('');

  const handleChange = useCallback(
    (newValue: any) => {
      block.block = newValue[0];
    },
    [block],
  );

  useEffect(() => {
    if (block.status === 'pending') {
      setStatusStyle('pending');
    } else if (block.status === 'old') {
      setStatusStyle('old');
    } else {
      setStatusStyle('');
    }
  }, [block.status]);

  return (
    <BlockWrapper>
      <div
      // block={block}
      // onKeyDown={onKeyDown}
      // editable={editable}
      // isEditing={isEditing}
      // onChange={handleChange}
      // className={`${statusStyle} ${block.type}`}
      />
    </BlockWrapper>
  );
};
