import { Droppable, Draggable } from 'react-beautiful-dnd';
import { useEffect, useState } from 'react';
import { H1Block, H2Block, H3Block, ParagraphBlock, ImageBlock, LaTeXBlock, BulletBlock } from './TextBlocks';
import { getBlockType } from '../utils/blockUtils';
import logo from '../assets/logo.svg';

function SourceEditor({ blocks, onTextChange, onAddBlock, isDragging, filename }) {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const animation = requestAnimationFrame(() => {
      setEnabled(true);
    });

    return () => {
      cancelAnimationFrame(animation);
      setEnabled(false);
    };
  }, []);

  const renderBlock = (block, isClone = false) => {
    const type = getBlockType(block);
    const displayText =
      isClone && block.text.length > 30
        ? block.text.substring(0, 30) + '...'
        : block.text;

    const props = {
      text: displayText,
      isEditing: false,
      type: block.type,
    };

    switch (type) {
      case 'h1':
        return <H1Block {...props} />;
      case 'h2':
        return <H2Block {...props} />;
      case 'h3':
        return <H3Block {...props} />;
      case 'image':
        return <ImageBlock {...props} image={block.image} />;
      case 'latex':
        return <LaTeXBlock {...props} />;
      case 'bullet':
        return <BulletBlock {...props} />;
      default:
        return <ParagraphBlock {...props} />;
    }
  };

  if (!enabled) {
    return null;
  }

  return (
    <div className='split-screen editor source-editor'>
      <div className='logo-container'>
        <img
          src={logo}
          alt='Logo'
          className='editor-logo'
        />
      </div>
      <Droppable
        droppableId='left'
        isDropDisabled={true}
        type='BLOCK'
      >
        {(provided) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className='text-blocks'
          >
            {blocks.map((block, index) => (
              <Draggable
                key={block.id}
                draggableId={block.id}
                index={index}
              >
                {(provided, snapshot) => (
                  <div style={{ position: 'relative' }}>
                    <div className='block'>
                      <div className='block-controls'>
                        <p className='block-index'>{index + 1}</p>
                        <div
                          className='drag-handle'
                        >
                          ⋮⋮
                        </div>
                      </div>
                      <div className='text-content'>{renderBlock(block)}</div>
                    </div>
                    <div
                      ref={provided.innerRef}
                      {...provided.draggableProps}
                      {...provided.dragHandleProps}
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        height: '32px',
                        width: '32px',
                        cursor: 'grab',
                        opacity: 0,
                        zIndex: 2,
                      }}
                    />
                    {snapshot.isDragging && isDragging && (
                      <div
                        {...provided.draggableProps}
                        style={{
                          ...provided.draggableProps.style,
                        }}
                        className='dragging-clone'
                      >
                        <div className='block-controls'>
                          <div
                            className='drag-handle'
                          >
                            ⋮⋮
                        </div>
                      </div>
                        <div className='clone-text-content'>
                          {renderBlock(block, true)}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </Draggable>
            ))}
            <div style={{ display: 'none' }}>{provided.placeholder}</div>
          </div>
        )}
      </Droppable>
    </div>
  );
}

export default SourceEditor;
