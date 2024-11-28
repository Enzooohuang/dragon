import React, { useState, useRef, useEffect } from 'react';
import { RenderElementProps } from 'slate-react';
import { CustomElement, CustomEditor, BlockFormat} from '../../types/slate';
import { BlockType } from '../../enums/BlockType';
import { ReactEditor, useSlate, useSelected, useFocused } from 'slate-react';
import { Editor, Transforms, Node } from 'slate';
import { ImageBlockInfo } from '../../classes/BlockInfo';
import BlockOptionsPanel from '../../components/BlockOptionsPanel';
import { Element as SlateElement, Selection, Path } from 'slate';
import { createBlock, createCollapsedGhost, createGhostElement } from '../../utils/blockUtils';
import { getSlateBlocks } from '../../utils/blockInfoUtils';
import { BulletBlock } from './TextBlocks';
// const TEXT_ALIGN_TYPES = ['left', 'center', 'right', 'justify'] as const;
// const LIST_TYPES = ['numbered-list', 'bullet'] as const;


const Element = ({ element, attributes, children }: RenderElementProps & { element: CustomElement }): JSX.Element => {

  let block = null;
  
  switch (element.type) {
    case BlockType.TITLE:
      block = <h1 className="text-3xl font-bold">{children}</h1>;
      break;
    case BlockType.H1:
      block = <h1 className="text-2xl font-bold">{children}</h1>;
      break;
    case BlockType.H2:
      block = <h2 className="text-xl font-bold">{children}</h2>;
      break;
    case BlockType.H3:
      block = <h3 className="text-lg font-bold">{children}</h3>;
      break;
    case BlockType.IMAGE:
      block = (
        <div className="flex justify-center items-center">
          <img src={(element.block as ImageBlockInfo).image} className="max-w-full max-h-full" alt="document" />
        </div>
      );
      break;
    case BlockType.BULLET:
        block = (
          <BulletBlock element={element}> {children} </BulletBlock>
        );
        break;
    default:
      block = <p className="text-base">{children}</p>;
      break;
  }

  return (

          <div className=" flex-grow select-text justify-center items-center" {...attributes}>
            {block}
          </div>
        
  );
};

export default Element; 