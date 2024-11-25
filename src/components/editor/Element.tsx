import React from 'react';
import { RenderElementProps } from 'slate-react';
import { CustomElement } from '../../types/slate';
import { BlockType } from '../../enums/BlockType';
import { ReactEditor, useSlateStatic, useSelected, useFocused } from 'slate-react';
import { Editor } from 'slate';
import { ImageBlockInfo } from '../../classes/BlockInfo';
const Element = ({ element, attributes, children }: RenderElementProps & { element: CustomElement }): JSX.Element => {
  const editor = useSlateStatic();
  const selected = useSelected();
  const focused = useFocused();
  const customElement = element as CustomElement;
  
  const shouldShowIndex = !customElement.editable || (selected && focused);
  Editor.normalize(editor, { force: true });
  const path = ReactEditor.findPath(editor, element);
  const index = customElement.editable ? path[path.length - 1] : path[path.length - 1] + 1;

  let block = null;
  
  switch (customElement.type) {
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
          <img src={(customElement.block as ImageBlockInfo).image} className="max-w-full max-h-full" alt="document" />
        </div>
      );
      break;
    default:
      block = <p className="text-base">{children}</p>;
      break;
  }

  return (
    <div className="flex flex-row mb-2 block-container group hover:bg-gray-100 rounded-md">
      {customElement.type === BlockType.TITLE ? 
      <div className="flex-grow ml-2" {...attributes}>{block}</div> :
        <>
        <div 
          contentEditable={false}
          suppressContentEditableWarning
          className="relative mr-1 flex flex-row justify-center select-none"
          data-drag-handle
        >
          <>
            <span 
              data-slate-zero-width="z"
              className={`text-gray-300 text-sm mr-0.5 mt-1 w-5 text-right transition-opacity duration-200
                ${shouldShowIndex ? 'opacity-100' : 'opacity-0'}`}
            >
              {index}
            </span>
            <span 
              data-slate-zero-width="z"
              className={`text-gray-300 hover:text-gray-800 transition-all duration-200 cursor-grab text-xl
                ${shouldShowIndex ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
            >
              ⋮⋮
            </span>
          </>
        </div>
        <div className="flex-grow" {...attributes}>
          {block}
        </div>
      </>
      }
    </div>
  );
};

export default Element; 