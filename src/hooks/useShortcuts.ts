import { Editor, Text } from 'slate';
import { Transforms } from 'slate';
import { CustomEditor, CustomText } from '../types/slate';
import { createBlock, changeBlockType } from '../utils/blockUtils';
import isHotkey from 'is-hotkey';
import { BlockType } from '../enums/BlockType';
import { MarkFormat, CustomElement } from '../types/slate';
import { Element as SlateElement } from 'slate';
import {
  BlockInfo,
  BulletBlockInfo,
  SlateChildrenBlock,
} from '../classes/BlockInfo';
import { getSlateBlocks } from '../utils/blockInfoUtils';
import { isBulletElement } from '../types/slate';

export const useShortcuts = (editor: CustomEditor) => {
  const HOTKEYS: Record<string, MarkFormat> = {
    'mod+b': 'bold',
    'mod+i': 'italic',
    'mod+u': 'underline',
    'mod+`': 'code',
  };

  const toggleMark = (editor: CustomEditor, format: MarkFormat) => {
    const isActive = isMarkActive(editor, format);

    if (isActive) {
      Editor.removeMark(editor, format);
    } else {
      Editor.addMark(editor, format, true);
    }
  };

  const isMarkActive = (editor: CustomEditor, format: MarkFormat) => {
    const marks = Editor.marks(editor) as Record<MarkFormat, boolean> | null;
    return marks ? marks[format] === true : false;
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    for (const hotkey in HOTKEYS) {
      if (isHotkey(hotkey, event as any)) {
        event.preventDefault();
        const mark = HOTKEYS[hotkey];
        toggleMark(editor, mark);
      }
    }

    const { selection } = editor;
    // bullet shortcut
    if (event.key === ' ') {
      if (selection && selection.anchor.offset > 0) {
        const [node] = Editor.node(editor, selection);
        if (Text.isText(node)) {
          const text = node.text;
          const beforeSpace = text.slice(0, selection.anchor.offset);
          // Handle headings
          if (['*', '-', '#', '##', '###'].includes(beforeSpace)) {
            event.preventDefault();

            let type = BlockType.PARAGRAPH;
            switch (beforeSpace) {
              case '*':
              case '-':
                type = BlockType.BULLET;
                break;
              case '#':
                type = BlockType.H1;
                break;
              case '##':
                type = BlockType.H2;
                break;
              case '###':
                type = BlockType.H3;
                break;
            }

            const remainingText = text.substring(beforeSpace.length);
            const path = selection.anchor.path.slice(0, -1);
            const children = [{ text: remainingText }];
            const originalElement = editor.children[path[0]];
            const originalBlock = (originalElement as CustomElement)
              .block as BlockInfo;

            const newBlock = changeBlockType(originalBlock, type);
            newBlock.setType(type);
            newBlock.setChildren(children);
            Editor.withoutNormalizing(editor, () => {
              // First delete the beforeSpace text
              Transforms.delete(editor, {
                at: {
                  path: [...path, 0],
                  offset: 0,
                },
                distance: beforeSpace.length,
              });

              // Then update the node type
              Transforms.setNodes(
                editor,
                {
                  type: type,
                  block: newBlock,
                  children: children,
                },
                { at: path },
              );
            });
          }
        }
      }
    }

    //if tab, add another level of bullet, not working for now
    if (event.key === 'Tab') {
      event.preventDefault();
      if (selection) {
        const path = selection.anchor.path.slice(0, -1);
        const originalElement = editor.children[path[0]] as CustomElement;
        const originalBlock = originalElement.block;

        if (originalBlock.type === BlockType.BULLET) {
          const block = originalBlock as BulletBlockInfo;
          if (block.level < 5) {
            block.setLevel(block.level + 1);

            Editor.withoutNormalizing(editor, () => {
              // Remove the old node
              Transforms.removeNodes(editor, { at: path });

              // Insert the new node with updated level
              Transforms.insertNodes(
                editor,
                {
                  type: BlockType.BULLET,
                  children: originalElement.children,
                  editable: true,
                  block: block,
                  showDropIndicator: false,
                  index: path[0],
                },
                { at: path },
              );

              // Restore selection
              Transforms.select(editor, {
                path: [...path, 0],
                offset: selection.anchor.offset,
              });
            });
          }
        }
      }
    }

    // on Enter key, insert a new block with type paragraph
    if (event.key === 'Enter') {
      event.preventDefault();

      if (selection) {
        const [node] = Editor.node(editor, selection);
        const path = selection.anchor.path.slice(0, -1);
        const block = createBlock();

        if (Text.isText(node)) {
          const isEmpty = node.text.length === 0;
          const start = selection.anchor.offset === 0 && !isEmpty;
          const end = selection.anchor.offset === node.text.length || isEmpty;

          if (start) {
            Editor.withoutNormalizing(editor, () => {
              // Insert above current block
              Transforms.insertNodes(
                editor,
                {
                  type: block.type,
                  children: block.block.children,
                  editable: true,
                  block: block,
                  showDropIndicator: false,
                  index: path[0],
                },
                { at: path },
              );

              // Keep cursor at start of original block
              Transforms.select(editor, {
                path: [...path.slice(0, -1), path[path.length - 1] + 1, 0],
                offset: 0,
              });
            });
          } else if (end) {
            const newPath = [path[0] + 1];
            Editor.withoutNormalizing(editor, () => {
              // Insert below current block
              Transforms.insertNodes(
                editor,
                {
                  type: block.type,
                  children: block.block.children,
                  editable: true,
                  block: block,
                  showDropIndicator: false,
                  index: path[0] + 1,
                },
                { at: newPath },
              );

              // Move cursor to new block
              Transforms.select(editor, {
                path: [...newPath, 0],
                offset: 0,
              });
            });
          } else {
            // Split the current block
            const beforeText = node.text.slice(0, selection.anchor.offset);
            const afterText = node.text.slice(selection.anchor.offset);
            const newPath = [path[0] + 1];
            const originalElement = editor.children[path[0]];
            const originalBlock = (originalElement as CustomElement)
              .block as BlockInfo;
            originalBlock.setChildren([{ text: beforeText }]);
            console.log(beforeText);
            console.log(afterText);

            // Combine the transforms into a single operation using Editor.withoutNormalizing
            Editor.withoutNormalizing(editor, () => {
              // Delete existing content
              Transforms.delete(editor, {
                at: {
                  path: [...path, 0],
                  offset: selection.anchor.offset,
                },
                distance: node.text.length - selection.anchor.offset,
              });

              // Insert the new block
              Transforms.insertNodes(
                editor,
                {
                  type: block.type,
                  children: [{ text: afterText }],
                  editable: true,
                  block: createBlock(block.type, {
                    children: [{ text: afterText }],
                  }),
                  showDropIndicator: false,
                  index: path[0] + 1,
                },
                { at: newPath },
              );

              // Move cursor to start of second block
              Transforms.select(editor, {
                path: [...newPath, 0],
                offset: 0,
              });
            });
          }
        }
      }
    }
  };

  return { handleKeyDown };
};
