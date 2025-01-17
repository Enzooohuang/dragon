import React from 'react';
import { RenderElementProps } from 'slate-react';
import { CustomElement } from '../../types/slate';
import { BlockType } from '../../enums/BlockType';
import { BlockInfo, ImageBlockInfo } from '../../classes/BlockInfo';
import { BulletBlock, CodeBlock } from './TextBlocks';
import { StatusType } from '../../enums/StatusType';
import katex from 'katex';
import 'katex/dist/katex.min.css';

const Element = ({
  element,
  attributes,
  children,
}: RenderElementProps & { element: CustomElement }): JSX.Element => {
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
        <h3 className={`text-lg font-bold ${getStatusStyles()}`}>{children}</h3>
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
          {...attributes}
        >
          <img
            src={(element.block as ImageBlockInfo).image}
            className="max-w-96 max-h-96"
            alt="document"
          />
          <div style={{ display: 'none' }}>{children}</div>
        </div>
      );
      break;
    case BlockType.CODE:
      block = <CodeBlock element={element}> {children} </CodeBlock>;
      break;
    case BlockType.FORMULA:
      const latex = (element.block as BlockInfo).block.children[0].text;
      const renderedFormula = katex.renderToString(latex, {
        displayMode: true,
        throwOnError: false,
        output: 'mathml',
      });
      block = (
        <div contentEditable={false} className="formula-block">
          <div dangerouslySetInnerHTML={{ __html: renderedFormula }} />
          <div style={{ display: 'none' }}>{children}</div>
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
