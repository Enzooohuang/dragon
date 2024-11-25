import { Editor } from 'slate';
import { Transforms } from 'slate';
import { CustomEditor } from '../types/slate';
import { createBlock } from '../utils/blockUtils';

import { BlockType } from '../enums/BlockType';
export const useShortcuts = (editor: CustomEditor) => {
 const handleKeyDown = (event: React.KeyboardEvent) => {
  const { ctrlKey, metaKey, key } = event;
 
    // on Enter key, insert a new block with type paragraph
    if (key === 'Enter') {
      event.preventDefault();
      const block = createBlock();
      Transforms.insertNodes(editor, {type: block.type, children: block.block.children, editable: true, block: block});
    //   Transforms.move(editor, { distance: 1 });
    }
    // else if (event.key === 'Backspace') {
    //     // Check if the selection is collapsed (no text selected)
    //     const { selection } = editor;
    //     if (!selection || !Editor.isCollapsed(editor, selection)) {
    //       return;
    //     }
    
    //     // Get the current block
    //     const [currentNode] = Editor.nodes(editor, {
    //       match: (n) =>
    //         SlateElement.isElement(n) &&
    //         Editor.isBlock(editor, n),
    //     });
    
    //     if (currentNode) {
    //       const [node] = currentNode;
    
    //       // Check if the block is a title type
    //       if (node.type === 'title') {
    //         // Prevent default backspace behavior
    //         event.preventDefault();
    //         return;
    //       }
    //     }
    //   }

 }

 return { handleKeyDown };
}