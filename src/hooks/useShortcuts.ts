import { Editor, Text } from 'slate';
import { Transforms } from 'slate';
import { CustomEditor } from '../types/slate';
import {
  createBlock,
  changeBlockType,
  updateElementBlockInfoWithNewElement,
  updateElementBlockInfoWithTitle,
} from '../utils/blockUtils';
import isHotkey from 'is-hotkey';
import { BlockType } from '../enums/BlockType';
import { MarkFormat, CustomElement } from '../types/slate';
import { Element as SlateElement, Range, Path } from 'slate';
import { BlockInfo, BulletBlockInfo } from '../classes/BlockInfo';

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
      console.log(selection);
      if (
        selection &&
        selection.anchor.path[1] === 0 && // this makes sure the cursor is at the start of a block, no other markers before this
        selection.anchor.offset > 0
      ) {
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
        const path = selection.anchor.path;
        const originalElement = editor.children[path[0]] as CustomElement;
        const originalBlock = originalElement.block;

        if (originalBlock.type === BlockType.BULLET) {
          const block = originalBlock as BulletBlockInfo;
          // Check if shift is being held
          if (event.shiftKey) {
            // Reduce level if above 0
            if (block.level > 0) {
              block.setLevel(block.level - 1);
            }
          } else {
            // Original increase level logic
            if (block.level < 5) {
              block.setLevel(block.level + 1);
            }
          }

          Editor.withoutNormalizing(editor, () => {
            // Remove the old node
            Transforms.removeNodes(editor, { at: [path[0]] });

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
              { at: [path[0]] },
            );

            Transforms.select(editor, {
              path: path,
              offset: selection.anchor.offset,
            });
          });
        }
      }
    }

    // on Enter key, insert a new block with type paragraph
    if (event.key === 'Enter') {
      if (selection) {
        // check if the selection include multiple blocks
        const selectedBlocks = Array.from(
          Editor.nodes(editor, {
            at: selection,
            match: (n) => SlateElement.isElement(n),
          }),
        );

        // If multiple blocks are selected or selection is not collapsed
        if (selectedBlocks.length > 1 || !Range.isCollapsed(selection)) {
          event.preventDefault();

          const start = Range.start(selection);
          const end = Range.end(selection);
          const [_, firstPath] = selectedBlocks[0];
          const firstBlockPath = firstPath[0];
          const lastBlock = selectedBlocks[selectedBlocks.length - 1];

          // Get fragments instead of just text
          const beforeFragment = Editor.fragment(editor, {
            anchor: { path: [...firstPath, 0], offset: 0 },
            focus: start,
          });

          const afterFragment = Editor.fragment(editor, {
            anchor: end,
            focus: {
              // Get the path to the last text node in the last block
              path: [
                ...lastBlock[1],
                (lastBlock[0] as CustomElement).children.length - 1,
              ],
              // Get the length of the last text node
              offset: (
                (lastBlock[0] as CustomElement).children[
                  (lastBlock[0] as CustomElement).children.length - 1
                ] as Text
              ).text.length,
            },
          });

          const updatedBeforeFragment =
            updateElementBlockInfoWithNewElement(beforeFragment);
          const updatedAfterFragment = updateElementBlockInfoWithNewElement(
            afterFragment,
            true,
          );

          Editor.withoutNormalizing(editor, () => {
            // Remove all selected blocks
            for (let i = selectedBlocks.length - 1; i >= 0; i--) {
              const [, path] = selectedBlocks[i];
              Transforms.removeNodes(editor, { at: path });
            }

            let addedFirstBlock = false;

            const updatedBeforeFragmentElements =
              updatedBeforeFragment as CustomElement[];

            // Insert first block with formatted text if needed
            if (
              updatedBeforeFragmentElements.length > 0 &&
              updatedBeforeFragmentElements[0].children.length === 1 &&
              updatedBeforeFragmentElements[0].children[0].text === '' &&
              updatedBeforeFragmentElements[0].type === BlockType.TITLE
            ) {
              Transforms.insertNodes(editor, updatedBeforeFragment, {
                at: [firstBlockPath],
              });
              addedFirstBlock = true;
            } else if (
              updatedBeforeFragmentElements.length > 0 &&
              updatedBeforeFragmentElements[0].children.length >= 1 &&
              updatedBeforeFragmentElements[0].children[0].text !== ''
            ) {
              Transforms.insertNodes(editor, updatedBeforeFragment, {
                at: [firstBlockPath],
              });
              addedFirstBlock = true;
            }

            // Insert second block with formatted text
            Transforms.insertNodes(editor, updatedAfterFragment, {
              at: [
                addedFirstBlock
                  ? Path.next([firstBlockPath])[0]
                  : firstBlockPath,
              ],
            });

            // Move cursor to start of second block
            Transforms.select(editor, {
              path: [
                addedFirstBlock
                  ? Path.next([firstBlockPath])[0]
                  : firstBlockPath,
                0,
              ],
              offset: 0,
            });
          });
          return;
        }

        const [node] = Editor.node(editor, selection);
        const path = selection.anchor.path.slice(0, -1);
        const block = createBlock();
        const originalElement = editor.children[path[0]] as CustomElement;
        const originalBlock = originalElement.block;

        if (
          originalBlock.type !== BlockType.IMAGE &&
          originalBlock.type !== BlockType.FORMULA &&
          Text.isText(node)
        ) {
          event.preventDefault();
          const isEmpty = node.text.length === 0;
          const start =
            selection.anchor.path[1] === 0 &&
            selection.anchor.offset === 0 &&
            !isEmpty;

          const end =
            (selection.anchor.path[1] === originalElement.children.length - 1 &&
              selection.anchor.offset === node.text.length) ||
            isEmpty;

          if (start) {
            if (originalBlock.type === BlockType.TITLE) {
              Editor.withoutNormalizing(editor, () => {
                // Create a new paragraph block with the same text content
                const newBlock = changeBlockType(
                  originalBlock,
                  BlockType.PARAGRAPH,
                );

                // Remove the title block
                Transforms.removeNodes(editor, { at: path });

                // Insert the new paragraph block
                Transforms.insertNodes(
                  editor,
                  {
                    type: BlockType.PARAGRAPH,
                    children: originalElement.children,
                    editable: true,
                    block: newBlock,
                    showDropIndicator: false,
                    index: path[0],
                  },
                  { at: path },
                );

                // Keep cursor at the start of the new block
                Transforms.select(editor, {
                  path: [Path.next([path[0]])[0], 0],
                  offset: 0,
                });
              });
            } else {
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
            }
          } else if (end) {
            const newPath = [Path.next([path[0]])[0]];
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
            const newPath = [Path.next([path[0]])[0]];
            const originalElement = editor.children[path[0]];

            // Get all the children with their formatting
            const children = (originalElement as CustomElement).children;
            const splitPoint = Editor.point(editor, selection);
            const [, firstNodePath] = Editor.node(editor, path);

            const beforeFragment = Editor.fragment(editor, {
              anchor: { path: [...firstNodePath, 0], offset: 0 },
              focus: splitPoint,
            });

            const updatedBeforeFragment =
              updateElementBlockInfoWithNewElement(beforeFragment);

            const afterFragment = Editor.fragment(editor, {
              anchor: splitPoint,
              focus: {
                path: [...firstNodePath, children.length - 1],
                offset: (children[children.length - 1] as Text).text.length,
              },
            });

            const updatedAfterFragment = updateElementBlockInfoWithNewElement(
              afterFragment,
              true,
            );

            Editor.withoutNormalizing(editor, () => {
              // Remove the original node
              Transforms.removeNodes(editor, { at: path });

              // Insert first block with before fragment
              Transforms.insertNodes(editor, updatedBeforeFragment, {
                at: path,
              });

              // Insert second block with after fragment
              Transforms.insertNodes(editor, updatedAfterFragment, {
                at: newPath,
              });

              // Move cursor to start of second block
              Transforms.select(editor, {
                path: [...newPath, 0],
                offset: 0,
              });
            });
          }
          return;
        }

        if (
          originalBlock.type === BlockType.IMAGE ||
          originalBlock.type === BlockType.FORMULA
        ) {
          event.preventDefault();
          const newPath = [Path.next([path[0]])[0]];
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
        }
      }
    }

    if (event.key === 'Backspace') {
      if (selection) {
        const path = selection.anchor.path.slice(0, -1);
        const currentElement = editor.children[path[0]] as CustomElement;
        const selectedBlocks = Array.from(
          Editor.nodes(editor, {
            at: selection,
            match: (n) => SlateElement.isElement(n),
          }),
        );

        // if selection is a image or formula, delete the image or formula and deselect everything
        if (
          currentElement.block.type === BlockType.IMAGE ||
          currentElement.block.type === BlockType.FORMULA ||
          currentElement.block.type === BlockType.CODE
        ) {
          event.preventDefault();
          Transforms.removeNodes(editor, { at: path });
          Transforms.deselect(editor);
          return;
        }

        // If multiple blocks are selected and all texts in title are selected, create a new empty title block with remaining text
        if (selectedBlocks.length > 1 || !Range.isCollapsed(selection)) {
          if (
            (selectedBlocks[0][0] as CustomElement).block.type ===
            BlockType.TITLE
          ) {
            const start = Range.start(selection);
            const end = Range.end(selection);
            const [_, firstPath] = selectedBlocks[0];
            const firstBlockPath = firstPath[0];
            const lastBlock = selectedBlocks[selectedBlocks.length - 1];

            // Get fragments instead of just text
            const beforeFragment = Editor.fragment(editor, {
              anchor: { path: [...firstPath, 0], offset: 0 },
              focus: start,
            });

            const afterFragment = Editor.fragment(editor, {
              anchor: end,
              focus: {
                // Get the path to the last text node in the last block
                path: [
                  ...lastBlock[1],
                  (lastBlock[0] as CustomElement).children.length - 1,
                ],
                // Get the length of the last text node
                offset: (
                  (lastBlock[0] as CustomElement).children[
                    (lastBlock[0] as CustomElement).children.length - 1
                  ] as Text
                ).text.length,
              },
            });

            const updatedBeforeFragment =
              updateElementBlockInfoWithNewElement(beforeFragment);
            const updatedTitleFragment =
              updateElementBlockInfoWithTitle(afterFragment);

            const updatedBeforeFragmentElements =
              updatedBeforeFragment as CustomElement[];

            if (
              updatedBeforeFragmentElements.length > 0 &&
              updatedBeforeFragmentElements[0].children.length === 1 &&
              updatedBeforeFragmentElements[0].children[0].text === ''
            ) {
              // If at start of title with no selection, prevent deletion
              event.preventDefault();
              Editor.withoutNormalizing(editor, () => {
                for (let i = selectedBlocks.length - 1; i >= 0; i--) {
                  const [, path] = selectedBlocks[i];
                  Transforms.removeNodes(editor, { at: path });
                }
                Transforms.insertNodes(editor, updatedTitleFragment, {
                  at: [firstBlockPath],
                });
                Transforms.select(editor, {
                  path: [0, 0],
                  offset: 0,
                });
              });
              return;
            }
          }
        }

        if (
          selection.anchor.path[1] === 0 &&
          selection.anchor.offset === 0 &&
          Range.isCollapsed(selection)
        ) {
          // If current block is a bullet, try to decrease level
          if (currentElement.block.type === BlockType.BULLET) {
            // Only handle when cursor is at start
            event.preventDefault();
            const bulletBlock = currentElement.block as BulletBlockInfo;
            if (bulletBlock.level > 0) {
              bulletBlock.setLevel(bulletBlock.level - 1);

              Editor.withoutNormalizing(editor, () => {
                // Remove the old node
                Transforms.removeNodes(editor, { at: path });

                // Insert the new node with updated level
                Transforms.insertNodes(
                  editor,
                  {
                    type: BlockType.BULLET,
                    children: currentElement.children,
                    editable: true,
                    block: bulletBlock,
                    showDropIndicator: false,
                    index: path[0],
                  },
                  { at: path },
                );

                // Restore selection
                Transforms.select(editor, {
                  path: [...path, 0],
                  offset: 0,
                });
              });
              return;
            } else if (bulletBlock.level === 0) {
              const newBlock = changeBlockType(
                bulletBlock,
                BlockType.PARAGRAPH,
              );
              Editor.withoutNormalizing(editor, () => {
                Transforms.removeNodes(editor, { at: path });
                Transforms.insertNodes(
                  editor,
                  {
                    type: BlockType.PARAGRAPH,
                    children: currentElement.children,
                    editable: true,
                    block: newBlock,
                    showDropIndicator: false,
                    index: path[0],
                  },
                  { at: path },
                );
                Transforms.select(editor, {
                  path: [...path, 0],
                  offset: 0,
                });
              });
              return;
            }
          }

          // Check if there's a previous block
          if (path[0] > 0) {
            const previousElement = editor.children[
              path[0] - 1
            ] as CustomElement;

            // If previous block is image or formula, remove current block
            if (
              previousElement.block.type === BlockType.IMAGE ||
              previousElement.block.type === BlockType.FORMULA ||
              previousElement.block.type === BlockType.CODE
            ) {
              // Only handle when cursor is at start
              event.preventDefault();
              Editor.withoutNormalizing(editor, () => {
                // Only remove the current block if it's empty
                if (
                  currentElement.children.length === 1 &&
                  currentElement.children[0].text === ''
                ) {
                  Transforms.removeNodes(editor, { at: [path[0]] });
                  Transforms.deselect(editor);
                }
              });
              return;
            } else if (previousElement.block.type === BlockType.TITLE) {
              // If current block has content and previous title is empty, merge them
              if (
                previousElement.children.length === 1 &&
                previousElement.children[0].text === '' &&
                currentElement.children.length > 0
              ) {
                event.preventDefault();
                Editor.withoutNormalizing(editor, () => {
                  // Remove the empty title block
                  Transforms.removeNodes(editor, { at: [path[0] - 1] });

                  // Convert current block to title
                  const newTitleBlock = changeBlockType(
                    currentElement.block,
                    BlockType.TITLE,
                  );

                  // Update current block to be a title
                  Transforms.setNodes(
                    editor,
                    {
                      type: BlockType.TITLE,
                      block: newTitleBlock,
                    },
                    { at: [path[0] - 1] },
                  );
                });
                return;
              }
            }
          }
        }
        return;
      }
    }
  };

  return { handleKeyDown };
};
