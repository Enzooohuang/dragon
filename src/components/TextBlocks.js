import React, { useEffect, useRef, useState } from 'react';

const adjustHeight = (element) => {
  if (element) {
    // Always maintain minimum height of 24px
    const minHeight = 24;

    // Reset height to get proper scrollHeight
    element.style.height = `${minHeight}px`;

    // Only adjust if content exceeds minimum height
    const scrollHeight = element.scrollHeight;
    if (scrollHeight > minHeight) {
      element.style.height = `${scrollHeight - 5}px`;
    }
  }
};

const BlockWrapper = ({ children }) => (
  <div className='block-content'>{children}</div>
);

const TextareaBlock = ({
  text,
  className,
  onChange,
  onKeyDown,
  textareaRef,
  isEditing,
  status = 'accepted',
  id,
  type,
  ...props
}) => {
  const localRef = useRef(null);
  const ref = textareaRef || localRef;
  const [statusStyle, setStatusStyle] = useState('');

  // Adjust height on mount and window resize
  useEffect(() => {
    const textarea = ref.current;
    if (textarea) {
      const handleResize = () => {
        requestAnimationFrame(() => {
          adjustHeight(textarea);
        });
      };

      adjustHeight(textarea);
      window.addEventListener('resize', handleResize);

      return () => {
        window.removeEventListener('resize', handleResize);
      };
    }
  }, [ref]);

  // Adjust height when text changes
  useEffect(() => {
    const textarea = ref.current;
    if (textarea) {
      adjustHeight(textarea);
    }
  }, [text, ref]);

  useEffect(() => {
    if (status === 'pending') {
      setStatusStyle('pending');
    } else if (status === 'old') {
      setStatusStyle('old');
    } else {
      setStatusStyle('');
    }
  }, [status]);

  return (
    <BlockWrapper>
      <textarea
        {...props}
        data-block-id={id}
        ref={ref}
        className={`editable-textarea ${className || ''} ${statusStyle}`}
        value={text}
        onChange={(e) => {
          onChange?.(e);
          adjustHeight(e.target);
        }}
        onKeyDown={onKeyDown}
        readOnly={!isEditing}
        rows={1}
        placeholder={isEditing ? 'Type anything...' : ''}
      />
    </BlockWrapper>
  );
};

export const H1Block = (props) => (
  <TextareaBlock
    {...props}
    className='h1-style'
  />
);

export const H2Block = (props) => (
  <TextareaBlock
    {...props}
    className='h2-style'
  />
);

export const H3Block = (props) => (
  <TextareaBlock
    {...props}
    className='h3-style'
  />
);

export const ParagraphBlock = (props) => <TextareaBlock {...props} />;

export const ImageBlock = ({ text, className, isEditing, image, onKeyDown, id, ...props }) => {
  // Create a ref for the div to focus it
  const divRef = useRef(null);

  // Focus the div when editing starts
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
        tabIndex={isEditing ? 0 : -1} // Make it focusable only when editing
        onKeyDown={onKeyDown}  // Add keyboard event handler
        data-block-id={id}     // Add block id for identification
        style={{ outline: 'none' }} // Remove focus outline
      >
        <img 
          src={image} 
          alt="Example" 
          className="block-image"
        />
      </div>
    </BlockWrapper>
  );
};
