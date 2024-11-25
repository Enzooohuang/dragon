import React, { useState, useEffect, RefObject, MouseEvent } from 'react';
import h1Icon from '../assets/h1.svg';
import h2Icon from '../assets/h2.svg';
import h3Icon from '../assets/h3.svg';
import paragraphIcon from '../assets/paragraph.svg';
import imageIcon from '../assets/image.svg';
import latexIcon from '../assets/latex.svg';
import addRowIcon from '../assets/addrow.svg';
import bulletpointIcon from '../assets/bulletpoint.svg';
import { BlockType } from '../enums/BlockType';

interface Block {
  id: string;
  type: BlockType;
  text?: string;
  block: {
    children: Array<{ text: string }>;
  };
}

interface BlockOptionsPanelProps {
  panelRef: RefObject<HTMLDivElement>;
  blocks: Block[];
  onAddBlock: (index: number, e?: MouseEvent) => void;
  onStyleChange: (blockId: string, newType: BlockType) => void;
  index: number;
  blockId: string;
  setOpenPanelId: (id: string | null) => void;
}

interface Option {
  label: string;
  type: BlockType;
  icon: string;
  onClick: (e: MouseEvent) => void;
}

function BlockOptionsPanel({
  panelRef,
  blocks,
  onAddBlock,
  onStyleChange,
  index,
  blockId,
  setOpenPanelId,
}: BlockOptionsPanelProps): JSX.Element {
  const [options, setOptions] = useState<Option[]>([]);
  const block = blocks.find(block => block.id === blockId);

  useEffect(() => {
    if (!block) return;

    let newOptions: Option[] = [];
    if (block.type === BlockType.IMAGE) {
      newOptions.push({
        label: 'Change image',
        type: BlockType.IMAGE,
        icon: imageIcon,
        onClick: (e: MouseEvent) => {
          e.stopPropagation();
          // TODO: Implement image change
          setOpenPanelId(null);
        },
      });
    } else if (block.type === BlockType.FORMULA) {
      newOptions.push({
        label: 'Change equation',
        type: BlockType.FORMULA,
        icon: latexIcon,
        onClick: (e: MouseEvent) => {
          e.stopPropagation();
          // TODO: Implement equation change
          setOpenPanelId(null);
        },
      });
    } else {
      newOptions = [
        {
          label: 'Heading 1',
          type: BlockType.H1,
          icon: h1Icon,
          onClick: (e: MouseEvent) => {
            e.stopPropagation();
            onStyleChange(blockId, BlockType.H1);
          },
        },
        {
          label: 'Heading 2',
          type: BlockType.H2,
          icon: h2Icon,
          onClick: (e: MouseEvent) => {
            e.stopPropagation();
            onStyleChange(blockId, BlockType.H2);
          },
        },
        {
          label: 'Heading 3',
          type: BlockType.H3,
          icon: h3Icon,
          onClick: (e: MouseEvent) => {
            e.stopPropagation();
            onStyleChange(blockId, BlockType.H3);
          },
        },
        {
          label: 'Bullet point',
          type: BlockType.BULLET,
          icon: bulletpointIcon,
          onClick: (e: MouseEvent) => {
            e.stopPropagation();
            onStyleChange(blockId, BlockType.BULLET);
          },
        },
        {
          label: 'Paragraph',
          type: BlockType.PARAGRAPH,
          icon: paragraphIcon,
          onClick: (e: MouseEvent) => {
            e.stopPropagation();
            onStyleChange(blockId, BlockType.PARAGRAPH);
          },
        },
        {
          label: 'Add image',
          type: BlockType.IMAGE,
          icon: imageIcon,
          onClick: (e: MouseEvent) => {
            e.stopPropagation();
            // TODO: Implement image addition
            setOpenPanelId(null);
          },
        },
        {
          label: 'Add equation',
          type: BlockType.FORMULA,
          icon: latexIcon,
          onClick: (e: MouseEvent) => {
            e.stopPropagation();
            // TODO: Implement equation addition
            setOpenPanelId(null);
          },
        },
      ];
    }
    setOptions(newOptions);
  }, [blockId, blocks, index, onAddBlock, onStyleChange, setOpenPanelId, block?.type]);

  if (!block) return <div style={{ display: 'none' }} />;

  return (
    <div ref={panelRef} className="block-options-panel">
      <button
        className="panel-option"
        onClick={(e: MouseEvent) => {
          e.stopPropagation();
          onAddBlock(index);
          setOpenPanelId(null);
        }}
      >
        <img src={addRowIcon} alt="" className="option-icon" />
        Add a new block
      </button>
      <div className="style-options">
        {options.map((option, index) => (
          <button
            key={index}
            className={`panel-option ${option.type === block.type ? 'active' : ''}`}
            onClick={option.onClick}
          >
            <img src={option.icon} alt="" className="option-icon" />
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default BlockOptionsPanel; 