import React, { useEffect, useRef, useState } from 'react';
import 'katex/dist/katex.min.css';
import Latex from '@matejmazur/react-katex';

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

  const isBullet = (text) => {
    // Match one or more * or - followed by a space
    const bulletRegex = /^[*-]+\s/;
    return bulletRegex.test(text);
  };

  const handleChange = (e) => {
    const newText = e.target.value;
    
    // Check for markdown-style shortcuts at the start of text
    if (newText.startsWith('# ')) {
      onChange({ 
        target: { 
          value: newText.substring(2),
          dataset: { convertToType: 'h1' }
        } 
      });
      return;
    }
    if (newText.startsWith('## ')) {
      onChange({ 
        target: { 
          value: newText.substring(3),
          dataset: { convertToType: 'h2' }
        } 
      });
      return;
    }
    if (newText.startsWith('### ')) {
      onChange({ 
        target: { 
          value: newText.substring(4),
          dataset: { convertToType: 'h3' }
        } 
      });
      return;
    }
    if (isBullet(newText)) {
      onChange({ 
        target: { 
          value: newText,
          dataset: { convertToType: 'bullet' }
        } 
      });
      return;
    }

    onChange(e);
  };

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
        onChange={handleChange}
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

export const LaTeXBlock = (props) => {
  const { text, isEditing, onKeyDown, id } = props;

  const divRef = useRef(null);

  // Focus the div when editing starts
  useEffect(() => {
    if (isEditing && divRef.current) {
      divRef.current.focus();
    }
  }, [isEditing]);

  return (
    <BlockWrapper>
      <div className='latex-display'
        ref={divRef}
        tabIndex={isEditing ? 0 : -1} // Make it focusable only when editing
        onKeyDown={onKeyDown}  // Add keyboard event handler
        data-block-id={id}
        style={{ outline: 'none' }}
      >
        <Latex math={text} block errorColor={'#cc0000'} />
      </div>
    </BlockWrapper>
  );
};

// Update the BulletBlock component
export const BulletBlock = (props) => {
  const { text, isEditing, onChange, onKeyDown, textareaRef, ...otherProps } = props;

  useEffect(() => {
    if (textareaRef && textareaRef.current) {
      adjustHeight(textareaRef.current);
    }
  }, [text, textareaRef]);
  
  const getBulletLevel = (text) => {
    const match = text.match(/^[*-]+\s/);
    return match ? match[0].trim().length : 1;
  };

  const getBulletSymbol = (level) => {
    switch(level) {
      case 1:
        return '●'; // Solid circle
      case 2:
        return '○'; // Hollow circle
      case 3:
        return '■'; // Solid square
      case 4:
        return '□'; // Hollow square
      case 5:
        return '●'; // Back to solid circle
      default:
        return '●';
    }
  };

  const level = getBulletLevel(text);
  const formattedText = text ? text.replace(/^[*-]+\s/, '') : '';

  const handleKeyDown = (e) => {
    // Handle tab for indentation
    if (e.key === 'Tab') {
      e.preventDefault();
      const cursorPosition = e.target.selectionStart;
      
      // Only allow indentation change when cursor is at start
      if (cursorPosition <= 1) {
        if (!e.shiftKey && level < 5) {  // Normal tab, increase level
          const newText = `${'*'.repeat(level + 1)} ${formattedText}`;
          onChange({ target: { value: newText } });
        } else if (e.shiftKey && level > 1) {  // Shift+tab, decrease level
          const newText = `${'*'.repeat(level - 1)} ${formattedText}`;
          onChange({ target: { value: newText } });
        }
        return;
      }
    }
    
    // Handle backspace at start
    if (e.key === 'Backspace') {
      const cursorPosition = e.target.selectionStart;
      const cursorEnd = e.target.selectionEnd;
      if (cursorPosition === 0 && cursorEnd === 0) {
        if (level > 1) {
          // Decrease bullet level
          e.preventDefault();
          const newText = `${'*'.repeat(level - 1)} ${formattedText}`;
          onChange({ target: { value: newText } });
        } else {
          // Convert to paragraph if at level 1
          e.preventDefault();
          onChange({ 
            target: { 
              value: formattedText,
              dataset: { convertToType: 'paragraph' } // Add flag to indicate conversion
            } 
          });
        }
        return;
      }
    }

    // Call the original onKeyDown handler for other keys
    onKeyDown?.(e);
  };

  const handleChange = (e) => {
    let newText = e.target.value;
    
    // Ensure text always starts with a bullet point
    if (!newText.match(/^[*-]+\s/)) {
      newText = `${'*'.repeat(level)} ${newText}`;
    }
    
    onChange({ target: { value: newText } });
  };

  return (
    <BlockWrapper>
      <div className={`bullet-wrapper level-${level}`}>
        <span className="bullet-point">{getBulletSymbol(level)}</span>
        <TextareaBlock
          {...otherProps}
          textareaRef={textareaRef}
          text={formattedText}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          className={`bullet-style indent-${level}`}
          isEditing={isEditing}
        />
      </div>
    </BlockWrapper>
  );
};

export const EditableDivBlock = ({ text, className, onChange, onKeyDown, isEditing, status = 'accepted', id, ...props }) => {
  const divRef = useRef(null);
  const [statusStyle, setStatusStyle] = useState('');

  // Handle status styling
  useEffect(() => {
    if (status === 'pending') {
      setStatusStyle('pending');
    } else if (status === 'old') {
      setStatusStyle('old');
    } else {
      setStatusStyle('');
    }
  }, [status]);

  const handleInput = (e) => {
    // Get the content from the div
    const newText = e.currentTarget.innerText;
    onChange({ target: { value: newText } });
  };

  return (
    <BlockWrapper>
      <div
        {...props}
        ref={divRef}
        data-block-id={id}
        className={`editable-div ${className || ''} ${statusStyle}`}
        contentEditable={isEditing}
        onInput={handleInput}
        onKeyDown={onKeyDown}
        suppressContentEditableWarning={true}
      >
        {text}
      </div>
    </BlockWrapper>
  );
};


