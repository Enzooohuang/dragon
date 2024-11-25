import { useState, useEffect, useCallback, useMemo, Suspense } from 'react';
import { createEditor, Editor as SlateEditor, Descendant, Element as SlateElement} from 'slate';
import Element from './Element';
import Leaf from './Leaf';
import { withHistory } from 'slate-history';
import { withReact, Editable, Slate, RenderElementProps, RenderLeafProps } from 'slate-react';
import isHotkey from 'is-hotkey';
import { BlockInfo } from '../../classes/BlockInfo';
import { getSlateBlocks } from '../../utils/blockInfoUtils';
import { CustomEditor } from '../../types/slate';
import { Skeleton } from '@mui/material';
import { useShortcuts } from '../../hooks/useShortcuts';
import { CustomElement } from '../../types/slate';

interface EditablesProps {
  blocks: BlockInfo[];
  editable: boolean;
  onUpdateBlocks?: (blocks: BlockInfo[]) => void;
}

// Add a type for the format strings
type MarkFormat = 'bold' | 'italic' | 'underline' | 'code';

const HOTKEYS: Record<string, MarkFormat> = {
  'mod+b': 'bold',
  'mod+i': 'italic',
  'mod+u': 'underline',
  'mod+`': 'code',
};

export const Editables = ({ blocks, editable, onUpdateBlocks }: EditablesProps): JSX.Element => {
  const editor = useMemo(() => withHistory(withReact(createEditor())), []);
  const [value, setValue] = useState<Descendant[]>(getSlateBlocks(blocks, editable));

  const { handleKeyDown } = useShortcuts(editor);

  const renderElement = useCallback((props: RenderElementProps) => {
    return (
      <Suspense fallback={<Skeleton width={'100%'} height={24} />}>
        <Element {...props} />
      </Suspense>
    );
  }, []);
  
  const renderLeaf = useCallback((props: RenderLeafProps) => <Leaf {...props} />, []);

  useEffect(() => {
    const slateBlocks = getSlateBlocks(blocks, editable);
    setValue(slateBlocks);
    editor.children = slateBlocks;
    SlateEditor.normalize(editor, { force: true });
  }, [blocks, editable, editor]);

  const onChange = useCallback((value: Descendant[]) => {
    setValue(value);
    let newBlocksInfo = value.map((block) => {
        const customElement = block as CustomElement;
        customElement.block.block.children = customElement.children;
        return customElement.block;
    });
    newBlocksInfo = newBlocksInfo.filter((block) => block !== null);
    onUpdateBlocks?.(newBlocksInfo);
  }, [onUpdateBlocks]);

  return (
    <div className={'editable-div'} >
      <Slate 
        editor={editor} 
        initialValue={value}
        onChange={editable ? onChange : undefined}
      >
        <Editable
          renderElement={renderElement}
          renderLeaf={renderLeaf}
          readOnly={!editable}
          placeholder={'Type something...'}
          spellCheck={false}
          autoFocus={false}
          onKeyDown={handleKeyDown}
          className="select-text" // Add this class to ensure text is selectable
        />
      </Slate>
    </div>
  );
};

// const toggleMark = (editor: CustomEditor, format: MarkFormat): void => {
//   const isActive = isMarkActive(editor, format);
//   if (isActive) {
//     SlateEditor.removeMark(editor, format);
//   } else {
//     SlateEditor.addMark(editor, format, true);
//   }
// };

// const isMarkActive = (editor: CustomEditor, format: MarkFormat): boolean => {
//   const marks = SlateEditor.marks(editor) as Partial<Record<MarkFormat, boolean>> | null;
//   return marks ? marks[format] === true : false;
// }; 