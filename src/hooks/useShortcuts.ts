import { Editor, Text } from 'slate';
import { Transforms } from 'slate';
import { CustomEditor, CustomText } from '../types/slate';
import { createBlock } from '../utils/blockUtils';
import isHotkey from 'is-hotkey'
import { BlockType } from '../enums/BlockType';
import { MarkFormat } from '../types/slate';
import { Element as SlateElement } from 'slate';
import { BulletBlockInfo, SlateChildrenBlock } from '../classes/BlockInfo';
import { getSlateBlocks } from '../utils/blockInfoUtils';
import { isBulletElement } from '../types/slate';

export const useShortcuts = (editor: CustomEditor) => {

    const HOTKEYS: Record<string, MarkFormat> = {
        'mod+b': 'bold',
        'mod+i': 'italic',
        'mod+u': 'underline',
        'mod+`': 'code',
    }

    const toggleMark = (editor: CustomEditor, format: MarkFormat) => {
        const isActive = isMarkActive(editor, format)
        
        if (isActive) {
            Editor.removeMark(editor, format)
        } else {
            Editor.addMark(editor, format, true)
        }
    }
    
    const isMarkActive = (editor: CustomEditor, format: MarkFormat) => {
        const marks = Editor.marks(editor) as Record<MarkFormat, boolean> | null
        return marks ? marks[format] === true : false
    }

    const handleKeyDown = (event: React.KeyboardEvent) => {
        for (const hotkey in HOTKEYS) {
            if (isHotkey(hotkey, event as any)) {
                event.preventDefault()
                const mark = HOTKEYS[hotkey]
                toggleMark(editor, mark)
            }
        }

        const { selection } = editor;
        // bullet shortcut
        if (event.key === ' ') {
            if (selection && selection.anchor.offset === 1) {
                const [node] = Editor.node(editor, selection);
                if (Text.isText(node)) {
                    const text = node.text;
                    const firstChar = text.charAt(0);
                    
                    if (firstChar === '*' || firstChar === '-') {
                        event.preventDefault();
                        console.log('text', text);
                        
                        // Get the text after the bullet marker
                        const remainingText = text.substring(1);

                        console.log('remainingText', remainingText);
                        
                        // Convert the block to bullet type
                        const path = selection.anchor.path.slice(0, -1);
                        const children = [{ text: remainingText }];
                        const newBlock = createBlock(BlockType.BULLET, { children });

                        console.log('children', children);

                        Transforms.setNodes(editor, {
                            type: BlockType.BULLET,
                            block: newBlock,
                            children: children
                        }, {
                            at: path
                        });

                        // // Move cursor to the start of the text
                        // const point = { path: selection.anchor.path, offset: 0 };
                        // Transforms.select(editor, point);
                    }
                }
            }
        }

        //if tab, add another level of bullet
        if (event.key === 'Tab') {
            event.preventDefault();
            if (selection) {
                const [node] = Editor.node(editor, selection);

                //TODO: check if this is bullet element
                if (isBulletElement(node)) {
                    const block = node.block;
                    const path = selection.anchor.path.slice(0, -1);
                    const newBlock = createBlock(BlockType.BULLET, block.block, null, '', block.level + 1);
                    Transforms.setNodes(editor, {
                        block: newBlock,
                    }, {
                        at: path
                    });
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
                        // Insert above current block
                        Transforms.insertNodes(editor, {
                            type: block.type,
                            children: block.block.children,
                            editable: true,
                            block: block,
                            showDropIndicator: false,
                            index: path[0]
                        }, { at: path });
                        
                        // Keep cursor at start of original block
                        Transforms.select(editor, {
                            path: [...path.slice(0, -1), path[path.length - 1] + 1, 0],
                            offset: 0
                        });
                    } else if (end) {
                        const newPath = [path[0] + 1];
                        // Insert below current block
                        Transforms.insertNodes(editor, {
                            type: block.type,
                            children: block.block.children,
                            editable: true,
                            block: block,
                            showDropIndicator: false,
                            index: path[0] + 1
                        }, { at: newPath });
                        
                        // Move cursor to new block
                        Transforms.select(editor, {
                            path: [...newPath, 0],
                            offset: 0
                        });
                    } else {
                        // Split the current block
                        const beforeText = node.text.slice(0, selection.anchor.offset);
                        const afterText = node.text.slice(selection.anchor.offset);
                        const newPath = [path[0] + 1];
                        
                        // Update current block with text before cursor
                        Transforms.setNodes(editor, {
                            type: block.type,
                            children: [{ text: beforeText }],
                            editable: true,
                            block: createBlock(block.type, { children: [{ text: beforeText }] }),
                            showDropIndicator: false,
                            index: path[0]
                        }, { at: path });
                        
                        // Insert new block with text after cursor
                        Transforms.insertNodes(editor, {
                            type: block.type,
                            children: [{ text: afterText }],
                            editable: true,
                            block: createBlock(block.type, { children: [{ text: afterText }] }),
                            showDropIndicator: false,
                            index: path[0] + 1
                        }, { at: newPath });
                        
                        // Move cursor to start of second block
                        Transforms.select(editor, {
                            path: [...newPath, 0],
                            offset: 0
                        });
                    }
                }
            }
        }
    }

    return { handleKeyDown };
}