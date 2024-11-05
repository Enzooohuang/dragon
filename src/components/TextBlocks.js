import React, { useEffect, useRef } from 'react';

const adjustHeight = (element) => {
  if (element) {
    // Reset height to get proper scrollHeight
    element.style.height = 'auto';

    // If empty, set height for one line
    if (!element.value.trim()) {
      element.style.height = '24px'; // One line height
      return;
    }

    // Get exact height needed for content
    const scrollHeight = element.scrollHeight;
    element.style.height = scrollHeight + 'px';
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
  ...props
}) => {
  const localRef = useRef(null);
  const ref = textareaRef || localRef;

  // Adjust height on mount and window resize
  useEffect(() => {
    const textarea = ref.current;
    if (textarea) {
      const handleResize = () => {
        requestAnimationFrame(() => {
          adjustHeight(textarea);
        });
      };

      // Initial adjustment
      adjustHeight(textarea);

      // Add resize listener
      window.addEventListener('resize', handleResize);

      // Cleanup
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

  return (
    <BlockWrapper>
      <textarea
        {...props}
        ref={ref}
        className={`editable-textarea ${className || ''}`}
        value={text}
        onChange={(e) => {
          onChange?.(e);
          adjustHeight(e.target);
        }}
        onKeyDown={onKeyDown}
        readOnly={!isEditing}
        rows={1}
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
