import React, { useState, useEffect } from 'react';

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
                onClick: (e) => {
                    e.stopPropagation();
                    onStyleChange(blockId, 'h1');
                }
            });
            newOptions.push({ 
                label: 'Heading 2', 
                type: 'h2',
                onClick: (e) => {
                    e.stopPropagation();
                    onStyleChange(blockId, 'h2');
                }
            });
            newOptions.push({ 
                label: 'Heading 3', 
                type: 'h3',
                onClick: (e) => {
                    e.stopPropagation();
                    onStyleChange(blockId, 'h3');
                }
            });
            newOptions.push({ 
                label: 'Bullet Point', 
                type: 'bullet',
                onClick: (e) => {
                    e.stopPropagation();
                    onStyleChange(blockId, 'bullet');
                }
            });
            newOptions.push({ 
                label: 'Paragraph', 
                type: 'paragraph',
                onClick: (e) => {
                    e.stopPropagation();
                    onStyleChange(blockId, 'paragraph');
                }
            });
            newOptions.push({ 
                label: 'Image', 
                type: 'image',
                onClick: (e) => {
                    e.stopPropagation();
                    // TODO: Implement image addition
                    setOpenPanelId(null);
                }
            });
            newOptions.push({ 
                label: 'Equation', 
                type: 'latex',
                onClick: (e) => {
                    e.stopPropagation();
                    // TODO: Implement equation addition
                    setOpenPanelId(null);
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
        Add new block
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
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default BlockOptionsPanel; 