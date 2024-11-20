import React, { useState, useEffect } from 'react';
import h1Icon from '../assets/h1.svg';
import h2Icon from '../assets/h2.svg';
import h3Icon from '../assets/h3.svg';
import paragraphIcon from '../assets/paragraph.svg';
import imageIcon from '../assets/image.svg';
import latexIcon from '../assets/latex.svg';
import addRowIcon from '../assets/addrow.svg';
import bulletpointIcon from '../assets/bulletpoint.svg';

function BlockOptionsPanel({ 
  panelRef, 
  blocks,
  onAddBlock, 
  onStyleChange, 
  index, 
  blockId, 
  setOpenPanelId 
}) {
    const [options, setOptions] = useState([]);
    const block = blocks.find(block => block.id === blockId);

    useEffect(() => {
        let newOptions = [];
        if (block.type === 'image') {
            newOptions.push({ 
                label: 'Change image', 
                type: 'image',
                icon: imageIcon,
                onClick: (e) => {
                    e.stopPropagation();
                    // TODO: Implement image change
                    setOpenPanelId(null);
                }
            });
        }
        else if (block.type === 'latex') {
            newOptions.push({ 
                label: 'Change equation', 
                type: 'latex',
                icon: latexIcon,
                onClick: (e) => {
                    e.stopPropagation();
                    // TODO: Implement equation change
                    setOpenPanelId(null);
                }
            });
        }
        else {
            newOptions.push({ 
                label: 'Heading 1', 
                type: 'h1',
                icon: h1Icon,
                onClick: (e) => {
                    e.stopPropagation();
                    onStyleChange(blockId, 'h1');
                }
            });
            newOptions.push({ 
                label: 'Heading 2', 
                type: 'h2',
                icon: h2Icon,
                onClick: (e) => {
                    e.stopPropagation();
                    onStyleChange(blockId, 'h2');
                }
            });
            newOptions.push({ 
                label: 'Heading 3', 
                type: 'h3',
                icon: h3Icon,
                onClick: (e) => {
                    e.stopPropagation();
                    onStyleChange(blockId, 'h3');
                }
            });
            newOptions.push({ 
                label: 'Bullet point', 
                type: 'bullet',
                icon: bulletpointIcon,
                onClick: (e) => {
                    e.stopPropagation();
                    onStyleChange(blockId, 'bullet');
                }
            });
            newOptions.push({ 
                label: 'Paragraph', 
                type: 'paragraph',
                icon: paragraphIcon,
                onClick: (e) => {
                    e.stopPropagation();
                    onStyleChange(blockId, 'paragraph');
                }
            });
            newOptions.push({ 
                label: 'Add image', 
                type: 'image',
                icon: imageIcon,
                onClick: (e) => {
                    e.stopPropagation();
                    // TODO: Implement image addition
                    setOpenPanelId(null);
                }
            });
            newOptions.push({ 
                label: 'Add equation', 
                type: 'latex',
                icon: latexIcon,
                onClick: (e) => {
                    e.stopPropagation();
                    // TODO: Implement equation addition
                    setOpenPanelId(null);
                }
            });
            newOptions.push({ 
                label: 'Add editable div', 
                type: 'div',
                icon: latexIcon,
                onClick: (e) => {
                    e.stopPropagation();
                    onStyleChange(blockId, 'div');
                }
            });
        }
        setOptions(newOptions);
    }, [blockId, blocks, index, onAddBlock, onStyleChange, setOpenPanelId, block.type]);

  return (
    <div 
      ref={panelRef}
      className='block-options-panel'
    >
      <button 
        className='panel-option'
        onClick={(e) => {
          e.stopPropagation();
          onAddBlock(index);
          setOpenPanelId(null);
        }}
      >
        <img src={addRowIcon} alt="" className="option-icon" />
        Add a new block
      </button>
      <div className='style-options'>
        {options.map((option, index) => (
          <button 
            key={index}
            className={`panel-option ${option.type === block.type ? 'active' : ''}`}
            onClick={(e) => { 
              option.onClick(e);
            }}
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