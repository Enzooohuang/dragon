import React, { useState, useEffect, MouseEvent } from 'react';
import { BlockType } from '../enums/BlockType';
import { BlockFormat } from '../types/slate';
import { BlockInfo } from '../classes/BlockInfo';
import {
  RiAddCircleLine,
  RiText,
  RiImage2Line,
  RiCodeSSlashLine,
  RiListUnordered,
  RiH1,
  RiH2,
  RiH3,
  RiRobot2Line,
} from 'react-icons/ri';
import { TbMathFunction } from 'react-icons/tb';

interface BlockOptionsPanelProps {
  index: number;
  editable: boolean;
  block: BlockInfo;
  onAddBlock: (e: MouseEvent) => void;
  onStyleChange: (newFormat: BlockFormat) => void;
  onAddingBlockToAIContext?: (block: BlockInfo, index: number) => void;
}

interface Option {
  label: string;
  type?: BlockType;
  icon: React.ReactNode;
  onClick: (e: MouseEvent) => void;
}

function BlockOptionsPanel({
  index,
  editable,
  block,
  onAddBlock,
  onStyleChange,
  onAddingBlockToAIContext,
}: BlockOptionsPanelProps): JSX.Element {
  const [options, setOptions] = useState<Option[]>([]);

  const iconClasses = 'w-4 h-4 text-gray-400';

  useEffect(() => {
    let newOptions: Option[] = [];

    if (!editable) {
      newOptions.push({
        label: 'Ask AI',
        icon: <RiRobot2Line className={iconClasses} />,
        onClick: (e: MouseEvent) => {
          e.stopPropagation();
          onAddingBlockToAIContext?.(block, index);
        },
      });
    } else {
      if (block.type === BlockType.IMAGE) {
        newOptions.push({
          label: 'Change image',
          icon: <RiImage2Line className={iconClasses} />,
          onClick: (e: MouseEvent) => {
            e.stopPropagation();
            // TODO: Implement image change
          },
        });
      } else if (block.type === BlockType.FORMULA) {
        newOptions.push({
          label: 'Change equation',
          icon: <TbMathFunction className={iconClasses} />,
          onClick: (e: MouseEvent) => {
            e.stopPropagation();
            // TODO: Implement equation change
          },
        });
      } else if (block.type === BlockType.CODE) {
        newOptions.push({
          label: 'Change code',
          icon: <RiCodeSSlashLine className={iconClasses} />,
          onClick: (e: MouseEvent) => {
            e.stopPropagation();
            // TODO: Implement code change
          },
        });
      } else {
        newOptions = [
          {
            label: 'Heading 1',
            type: BlockType.H1,
            icon: <RiH1 className={iconClasses} />,
            onClick: (e: MouseEvent) => {
              e.stopPropagation();
              onStyleChange(BlockType.H1);
            },
          },
          {
            label: 'Heading 2',
            type: BlockType.H2,
            icon: <RiH2 className={iconClasses} />,
            onClick: (e: MouseEvent) => {
              e.stopPropagation();
              onStyleChange(BlockType.H2);
            },
          },
          {
            label: 'Heading 3',
            type: BlockType.H3,
            icon: <RiH3 className={iconClasses} />,
            onClick: (e: MouseEvent) => {
              e.stopPropagation();
              onStyleChange(BlockType.H3);
            },
          },
          {
            label: 'Bullet point',
            type: BlockType.BULLET,
            icon: <RiListUnordered className={iconClasses} />,
            onClick: (e: MouseEvent) => {
              e.stopPropagation();
              onStyleChange(BlockType.BULLET);
            },
          },
          {
            label: 'Paragraph',
            type: BlockType.PARAGRAPH,
            icon: <RiText className={iconClasses} />,
            onClick: (e: MouseEvent) => {
              e.stopPropagation();
              onStyleChange(BlockType.PARAGRAPH);
            },
          },
          {
            label: 'Add image',
            type: BlockType.IMAGE,
            icon: <RiImage2Line className={iconClasses} />,
            onClick: (e: MouseEvent) => {
              e.stopPropagation();
              // TODO: Implement image addition
            },
          },
          {
            label: 'Add equation',
            type: BlockType.FORMULA,
            icon: <TbMathFunction className={iconClasses} />,
            onClick: (e: MouseEvent) => {
              e.stopPropagation();
              // TODO: Implement equation addition
            },
          },
          {
            label: 'Add code',
            type: BlockType.CODE,
            icon: <RiCodeSSlashLine className={iconClasses} />,
            onClick: (e: MouseEvent) => {
              e.stopPropagation();
              // TODO: Implement code addition
            },
          },
        ];
      }
    }
    setOptions(newOptions);
  }, [
    onAddBlock,
    onStyleChange,
    onAddingBlockToAIContext,
    block.type,
    block,
    editable,
    index,
  ]);

  if (!block) return <div style={{ display: 'none' }} />;

  const panelOptionClasses =
    'flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer';
  const activeOptionClasses = 'bg-gray-100';

  return (
    <div className="absolute top-0 left-10 z-50 w-48 bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden">
      {editable && (
        <button
          className={panelOptionClasses}
          onMouseDown={(e: MouseEvent) => {
            e.stopPropagation();
            onAddBlock(e);
          }}
        >
          <RiAddCircleLine className={iconClasses} />
          Add a new block
        </button>
      )}
      <div className={`${editable ? 'border-t border-gray-200' : ''}`}>
        {options.map((option, index) => (
          <button
            key={index}
            className={`${panelOptionClasses} ${
              option.type === block.type ? activeOptionClasses : ''
            }`}
            onMouseDown={option.onClick}
          >
            {option.icon}
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default BlockOptionsPanel;
