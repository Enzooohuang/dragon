import React from 'react';
import { RenderElementProps, useSlateStatic, ReactEditor } from 'slate-react';
import { CustomElement } from '../../types/slate';
import { BlockType } from '../../enums/BlockType';
import { BlockInfo, ImageBlockInfo } from '../../classes/BlockInfo';
import { BulletBlock, CodeBlock } from './TextBlocks';
import { StatusType } from '../../enums/StatusType';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { Transforms, Path } from 'slate';

const Element = ({
  element,
  attributes,
  children,
}: RenderElementProps & { element: CustomElement }): JSX.Element => {
  const editor = useSlateStatic();
  let block = null;
  const getStatusStyles = () => {
    switch (element.block.status) {
      case StatusType.PENDING:
        return 'text-[#017b01]';
      case StatusType.OLD:
        return 'text-[#bb1324] line-through';
      default:
        return '';
    }
  };

  const handleBlockClick = (e: React.MouseEvent) => {
    e.preventDefault();
    const path = ReactEditor.findPath(editor, element);
    Transforms.select(editor, path);
  };

  switch (element.type) {
    case BlockType.TITLE:
      block = (
        <h1 className={`text-3xl font-bold ${getStatusStyles()}`}>
          {children}
        </h1>
      );
      break;
    case BlockType.H1:
      block = (
        <h1 className={`text-2xl font-bold ${getStatusStyles()}`}>
          {children}
        </h1>
      );
      break;
    case BlockType.H2:
      block = (
        <h2 className={`text-xl font-bold ${getStatusStyles()}`}>{children}</h2>
      );
      break;
    case BlockType.H3:
      block = (
        <h3 className={`text-md font-bold text-gray-800 ${getStatusStyles()}`}>
          {children}
        </h3>
      );
      break;
    case BlockType.BULLET:
      block = <BulletBlock element={element}> {children} </BulletBlock>;
      break;
    case BlockType.IMAGE:
      block = (
        <div
          className="flex justify-center items-center"
          contentEditable={false}
          onClick={handleBlockClick}
          {...attributes}
        >
          <img
            src={(element.block as ImageBlockInfo).image}
            className="max-w-96 max-h-96"
            alt="document"
            contentEditable={false}
            draggable={false}
          />
          <div
            contentEditable={false}
            className="absolute opacity-0 select-none pointer-events-none"
          >
            {children}
          </div>
        </div>
      );
      break;
    case BlockType.CODE:
      block = (
        <div contentEditable={false} onClick={handleBlockClick} {...attributes}>
          <CodeBlock element={element}>{children}</CodeBlock>
        </div>
      );
      break;
    case BlockType.FORMULA:
      const latex = (element.block as BlockInfo).block.children[0].text;
      const renderedFormula = katex.renderToString(latex, {
        displayMode: true,
        throwOnError: false,
        output: 'mathml',
      });
      block = (
        <div
          contentEditable={false}
          className="formula-block"
          onClick={handleBlockClick}
          {...attributes}
        >
          <div dangerouslySetInnerHTML={{ __html: renderedFormula }} />
          <div className="absolute opacity-0 select-none pointer-events-none">
            {children}
          </div>
        </div>
      );
      break;
    default:
      block = <p className={`text-base ${getStatusStyles()}`}>{children}</p>;
      break;
  }

  return (
    <div
      className={`flex-grow justify-center items-center editor-block ${
        element.editable ? 'user-select-all' : 'select-text'
      }`}
      {...attributes}
    >
      {block}
    </div>
  );
};

export default Element;
