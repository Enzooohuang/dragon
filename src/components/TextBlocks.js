import React from 'react';

const BlockWrapper = ({ children }) => (
  <div className='block-content'>{children}</div>
);

export const H1Block = ({
  text,
  isEditing,
  onChange,
  onKeyDown,
  textareaRef,
  ...props
}) => {
  if (isEditing) {
    return (
      <BlockWrapper>
        <textarea
          {...props}
          ref={textareaRef}
          className='editable-textarea h1-style'
          value={text}
          onChange={onChange}
          onKeyDown={onKeyDown}
        />
      </BlockWrapper>
    );
  }
  return (
    <BlockWrapper>
      <h1>{text}</h1>
    </BlockWrapper>
  );
};

export const H2Block = ({
  text,
  isEditing,
  onChange,
  onKeyDown,
  textareaRef,
  ...props
}) => {
  if (isEditing) {
    return (
      <BlockWrapper>
        <textarea
          {...props}
          ref={textareaRef}
          className='editable-textarea h2-style'
          value={text}
          onChange={onChange}
          onKeyDown={onKeyDown}
        />
      </BlockWrapper>
    );
  }
  return (
    <BlockWrapper>
      <h2>{text}</h2>
    </BlockWrapper>
  );
};

export const H3Block = ({
  text,
  isEditing,
  onChange,
  onKeyDown,
  textareaRef,
  ...props
}) => {
  if (isEditing) {
    return (
      <BlockWrapper>
        <textarea
          {...props}
          ref={textareaRef}
          className='editable-textarea h3-style'
          value={text}
          onChange={onChange}
          onKeyDown={onKeyDown}
        />
      </BlockWrapper>
    );
  }
  return (
    <BlockWrapper>
      <h3>{text}</h3>
    </BlockWrapper>
  );
};

export const ParagraphBlock = ({
  text,
  isEditing,
  onChange,
  onKeyDown,
  textareaRef,
  ...props
}) => {
  if (isEditing) {
    return (
      <BlockWrapper>
        <textarea
          {...props}
          ref={textareaRef}
          className='editable-textarea'
          value={text}
          onChange={onChange}
          onKeyDown={onKeyDown}
        />
      </BlockWrapper>
    );
  }
  return (
    <BlockWrapper>
      <p>{text}</p>
    </BlockWrapper>
  );
};
