import { useState, useEffect, useCallback, useMemo, Suspense, useRef } from 'react';
import { createEditor, Editor as SlateEditor, Descendant, Transforms, Element as SlateElement, Path} from 'slate';
import Element from './Element';
import Leaf from './Leaf';
import { withHistory } from 'slate-history';
import { withReact, Editable, Slate, RenderElementProps, RenderLeafProps, ReactEditor } from 'slate-react';
import { BlockInfo } from '../../classes/BlockInfo';
import { getSlateBlocks } from '../../utils/blockInfoUtils';
import { Skeleton } from '@mui/material';
import { useShortcuts } from '../../hooks/useShortcuts';
import { CustomElement, CustomEditor, BlockFormat } from '../../types/slate';
import { createBlockFromSlateElement } from '../../utils/blockUtils';
import '../../styles/editor.css';
import { Action } from '../TargetEditor';
import { ActionType } from '../../enums/ActionType';
import BlockOptionsPanel from '../BlockOptionsPanel';
import { createCollapsedGhost, createGhostElement, createBlock} from '../../utils/blockUtils';
import { BlockType } from '../../enums/BlockType';


interface EditablesProps {
  blocks: BlockInfo[];
  editable: boolean;
  onUpdateBlocks?: (blocks: BlockInfo[]) => void;
  onSelectionChange?: (selectedBlocks: CustomElement[]) => void;
  selectedBlocks?: CustomElement[];
  editorId?: 'source' | 'target';
  showDropIndicatorOnElementID?: string | null;
  action?: Action | null;
  setAction?: (action: Action | null) => void;
}


export const Editables = ({ blocks, editable, onUpdateBlocks, onSelectionChange, selectedBlocks, editorId, showDropIndicatorOnElementID, action, setAction }: EditablesProps): JSX.Element => {
  const editor = useMemo(() => withHistory(withReact(createEditor())), []);
  const [value, setValue] = useState<Descendant[]>(() => getSlateBlocks(blocks, editable, showDropIndicatorOnElementID || null));
  const lastValidValueRef = useRef<Descendant[]>(value);

  const { handleKeyDown } = useShortcuts(editor);

  const renderElement = useCallback((props: RenderElementProps) => {
    const element = props.element as CustomElement;
  
    const handleDragStart = (e: React.DragEvent) => {
      e.stopPropagation();
      
      if (e.target instanceof HTMLElement) {
        if (editor.selection) {
          const selectedText = SlateEditor.string(editor, editor.selection);
          e.dataTransfer.setData('text/plain', selectedText);
  
          const [start, end] = SlateEditor.edges(editor, editor.selection);
          const selectedElements = [];
          
          // Collect selected elements
          for (let i = start.path[0]; i <= end.path[0]; i++) {
            const [node] = SlateEditor.node(editor, [i]);
            selectedElements.push({
              type: (node as CustomElement).type,
              block: (node as CustomElement).block,
              path: [i],
              sourceEditor: element.editable ? 'target' : 'source',
            });
          }
  
          // Create and show collapsed ghost for multiple selections
          if (selectedElements.length > 1) {
            const ghost = createCollapsedGhost(selectedElements);
            document.body.appendChild(ghost);
            e.dataTransfer.setDragImage(ghost, 0, 0);
            setTimeout(() => document.body.removeChild(ghost), 0);
          } else {
            // Single element drag handling - use original ghost
            const blockElement = e.target.closest('.block-container');
            if (blockElement instanceof HTMLElement) {
              const ghost = createGhostElement(blockElement);
              document.body.appendChild(ghost);
              e.dataTransfer.setDragImage(ghost, 0, 0);
              setTimeout(() => document.body.removeChild(ghost), 0);
            }
          }
  
          e.dataTransfer.setData('application/json', JSON.stringify(selectedElements));
          return;
        }
  
        // Single element drag handling without selection
        const blockElement = e.target.closest('.block-container');
        if (blockElement instanceof HTMLElement) {
          const ghost = createGhostElement(blockElement);
          document.body.appendChild(ghost);
          e.dataTransfer.setDragImage(ghost, 0, 0);
          setTimeout(() => document.body.removeChild(ghost), 0);
  
          e.dataTransfer.setData('application/json', JSON.stringify([{
            type: element.type,
            block: element.block,
            path: [element.index],
            sourceEditor: element.editable ? 'target' : 'source',
          }]));
        }
      }
  
      e.dataTransfer.effectAllowed = 'move';
    };
  
    const handleDragHandleStart = (e: React.DragEvent) => {
      e.stopPropagation();
      
      // Check if the current block is part of the selection
      const isBlockSelected = selectedBlocks?.some(block => block.index === element.index);
      
      if (!isBlockSelected) {
        // If the dragged block is not part of the selection, deselect everything
        // and only drag the current block
        Transforms.deselect(editor);
        
        if (e.target instanceof HTMLElement) {
          const blockElement = e.target.closest('.block-container');
          if (blockElement instanceof HTMLElement) {
            const ghost = createGhostElement(blockElement);
            document.body.appendChild(ghost);
            e.dataTransfer.setDragImage(ghost, 0, 0);
            setTimeout(() => document.body.removeChild(ghost), 0);

            e.dataTransfer.setData('application/json', JSON.stringify([{
              type: element.type,
              block: element.block,
              path: [element.index],
              sourceEditor: element.editable ? 'target' : 'source',
            }]));
          }
        }
      } else {
        // If the dragged block is part of the selection, drag all selected blocks
        const selectedElements = selectedBlocks?.map(block => ({
          type: block.type,
          block: block.block,
          path: [block.index],
          sourceEditor: element.editable ? 'target' : 'source',
        }));

        if (!selectedElements) {
          return;
        }

        // Create collapsed ghost for multiple selections
        const ghost = createCollapsedGhost(selectedElements);
        document.body.appendChild(ghost);
        e.dataTransfer.setDragImage(ghost, 0, 0);
        setTimeout(() => document.body.removeChild(ghost), 0);

        e.dataTransfer.setData('application/json', JSON.stringify(selectedElements));
      }

      e.dataTransfer.effectAllowed = 'move';
    };
  
    // Add click handler for drag handle
    const handleDragHandleClick = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (element.editable) {
        Transforms.deselect(editor);
        // setShowOptionsPanel(true);
      }
    };
  
    // // Add effect to handle clicking outside
    // useEffect(() => {
    //   const handleClickOutside = (event: MouseEvent) => {
    //     // Check if the click is on the drag handle itself
    //     const isDragHandle = (event.target as HTMLElement).closest('.drag-handle');
    //     const isOptionsPanel = (event.target as HTMLElement).closest('.block-options-panel');
        
    //     // Only close if click is not on drag handle and not on options panel
    //     if (!isDragHandle && !isOptionsPanel) {
    //       setShowOptionsPanel(false);
    //     }
    //   };
  
    //   if (showOptionsPanel) {
    //     // Add listener to document instead of specific element
    //     document.addEventListener('mousedown', handleClickOutside);
    //   }
    //   return () => {
    //     document.removeEventListener('mousedown', handleClickOutside);
    //   };
    // }, [showOptionsPanel]);
  
    const isBlockActive = (editor: CustomEditor, format: BlockFormat) => {
      let { selection } = editor;
      
      // If no selection, set selection to current element's path
      if (!selection) {
        const path = ReactEditor.findPath(editor, element);
        selection = {
          anchor: { path, offset: 0 },
          focus: { path, offset: 0 }
        };
      }
  
      // Only proceed if we have a valid selection
      if (selection) {
        const [match] = Array.from(
          SlateEditor.nodes(editor, {
            at: SlateEditor.unhangRange(editor, selection),
            match: n =>
              !SlateEditor.isEditor(n) &&
              SlateElement.isElement(n) &&
              n.type === format,
          })
        );
  
        return !!match;
      }
  
      return false;
    };
    
    const toggleBlock = (editor: CustomEditor, format: BlockFormat) => {
      const isActive = isBlockActive(editor, format);
      
      if (isActive) {
        return;
      } else {
        // Get the current element's path
        const path = ReactEditor.findPath(editor, element);
        
        // Create new properties while preserving existing ones
        Transforms.setNodes<CustomElement>(
          editor,
          {
            type: format,
            editable: element.editable,
            showDropIndicator: element.showDropIndicator,
            index: element.index,
            block: createBlock(format, element.block.block)
          },
          {
            at: path
          }
        );
      }
    };
  
    const handleStyleChange = (editor: CustomEditor, format: BlockFormat) => {
      toggleBlock(editor, format);
    //   setShowOptionsPanel(false);
    };
  
    const handleAddBlock = (e: React.MouseEvent) => {
      e.stopPropagation();
      const newBlock = createBlock(BlockType.PARAGRAPH);
      const path = ReactEditor.findPath(editor, element);
      const newPath = Path.next(path);
      console.log("Inserting block at path:", newPath);
      
      // Insert the new block after the current one
      Transforms.insertNodes(editor, getSlateBlocks([newBlock], true, null), {
          at: Path.next(path),
          select: true // This will move the selection to the new block
      });
  
      setTimeout(() => {
        Transforms.select(editor, SlateEditor.start(editor, newPath));
      }, 0);
    //   setShowOptionsPanel(false);
    };

    return (
      <Suspense fallback={<Skeleton width={'100%'} height={24} />}>
            <div className="element-container pb-1" id={element.block.id}>
    <div 
      className={`flex flex-row block-container group relative ${
        selectedBlocks?.some(block => block.index === element.index) ? 'selected-block' : ''
      }`}
      onDragStart={handleDragStart}
      >
      {element.editable && element.showDropIndicator && (
        <div 
          className="absolute left-0 right-0 h-0.5 bg-blue-500 -bottom-1 z-10"
          style={{ 
            boxShadow: '0 0 0 1px #3b82f6',
          }}
        />
      )}
      {element.type === BlockType.TITLE ? 
        <Element {...props} /> :
        <>
          <div 
            contentEditable={false}
            suppressContentEditableWarning
            className="relative mr-1 flex flex-row justify-center select-none"
            data-drag-handle
            draggable={true}
            onDragStart={handleDragHandleStart}
            onClick={handleDragHandleClick}
          >
            <span 
              data-slate-zero-width="z"
              contentEditable={false}
              suppressContentEditableWarning
              className={`text-gray-300 text-sm mr-0.5 mt-1 w-5 text-right transition-opacity duration-200 opacity-100 select-none`}
            >
              {element.editable ? element.index : element.index + 1}
            </span>
            <span 
              data-slate-zero-width="z"
              contentEditable={false}
              suppressContentEditableWarning
              className={`drag-handle text-gray-300 hover:text-gray-800 transition-all duration-200 cursor-grab text-xl opacity-100 select-none`}
            >
              ⋮⋮
            </span>
            {/* Add BlockOptionsPanel */}
            {/* {showOptionsPanel && (
              <BlockOptionsPanel
                panelRef={panelRef}
                block={customElement.block}
                onAddBlock={handleAddBlock}
                onStyleChange={(format) => handleStyleChange(editor, format)}
                setOpenPanelId={() => {}}
              />
            )} */}
          </div>
        <Element {...props} />
        </>
      }
    </div>
    </div>
      </Suspense>
    );
  }, [selectedBlocks, editor]);
  
  const renderLeaf = useCallback((props: RenderLeafProps) => <Leaf {...props} />, []);

  useEffect(() => {
    if (blocks.length > 0) {
      const slateBlocks = getSlateBlocks(blocks, editable, showDropIndicatorOnElementID || null);
      console.log("slateBlocks", slateBlocks);

      // Update React state for the editor's value
      setValue(slateBlocks);
      lastValidValueRef.current = slateBlocks;
      // Update editor's children directly
      editor.children = slateBlocks;
      
      // Normalize the editor after setting children
      SlateEditor.normalize(editor, { force: true });
    }
  }, [blocks, editable, showDropIndicatorOnElementID, editor]);

  useEffect(() => {
    if (action) {
      try {
        Transforms.deselect(editor);
        
        if (action.type === ActionType.INSERT_BLOCK) {
          // Get the correct insert position
          const insertAt = Math.min(action.indexTo, editor.children.length);
          Transforms.insertNodes(editor, action.blocks, { 
            at: [insertAt],
          });
        } else if (action.type === ActionType.MOVE_BLOCK) {
          const [startIndex, endIndex] = action.indexFrom;
          const numBlocks = endIndex - startIndex + 1;
          
          // Get the nodes to move
          const nodesToMove = Array.from(
            SlateEditor.nodes(editor, {
              at: [],
              match: (_, path) => {
                const [idx] = path;
                return idx >= startIndex && idx <= endIndex;
              },
            })
          ).map(([node]) => node);

          // Calculate the correct drop index
          const maxIndex = editor.children.length - numBlocks;
          const dropIndex = Math.min(action.indexTo, maxIndex + numBlocks);

          // Remove nodes from bottom to top
          for (let i = endIndex; i >= startIndex; i--) {
            Transforms.removeNodes(editor, { at: [i] });
          }

          // Insert at the correct position
          const insertAt = Math.min(dropIndex, editor.children.length);
          Transforms.insertNodes(editor, nodesToMove, { 
            at: [insertAt],
          });
        }
      } catch (error) {
        console.error('Action error:', error);
      } finally {
        setAction?.(null);
      }
    }
  }, [action, editor, setAction]);

  const onChange = useCallback((value: Descendant[]) => {
    try {
      setValue(value);
      if (onUpdateBlocks) {
      const newBlocksInfo = value.map((block) => {
        const customElement = block as CustomElement;
        return createBlockFromSlateElement(customElement, customElement.children);
        });
        onUpdateBlocks(newBlocksInfo);
      }
    } catch (error) {
        console.error('Error in onChange:', error);
        // Restore the last valid value
        setValue(lastValidValueRef.current);
        // Optionally normalize the editor state
        editor.children = lastValidValueRef.current;
    }
  }, [editor, onUpdateBlocks]);

  // Add click handler for whitespace
  const handleEditorClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    
    // Check if click is directly on the editable-div (whitespace)
    if (target.classList.contains('editable-div')) {
      Transforms.deselect(editor);
    }
  };

  // Add this function to handle selection changes
  const handleSelectionChange = useCallback(() => {
    const { selection } = editor;
    if (!selection) {
      if (onSelectionChange) {
        onSelectionChange([]);
      }
      return;
    }

    // Get the block elements in the current selection
    // We'll look for nodes at the root level that are within the selection range
    const [start, end] = SlateEditor.edges(editor, selection);
    const startPath = start.path[0]; // Get the index of the first block
    const endPath = end.path[0];     // Get the index of the last block

    // Get all blocks between start and end
    const selectedBlocks = editor.children.slice(startPath, endPath + 1);
    
    if (onSelectionChange) {
      onSelectionChange(selectedBlocks as CustomElement[]);
    }
  }, [editor, onSelectionChange]);

  return (
    <div 
      className="editable-div"
      onClick={handleEditorClick}
    >
      <Slate 
        editor={editor} 
        initialValue={value}
        onChange={(newValue) => {
          if (editable) {
            onChange(newValue);
          }
          handleSelectionChange();
        }}
      >
        <Editable
          renderElement={renderElement}
          renderLeaf={renderLeaf}
          readOnly={!editable}
          placeholder={'Type something...'}
          spellCheck={false}
          autoFocus={false}
          suppressContentEditableWarning
          onKeyDown={handleKeyDown}
          className="select-text"
          onDrop={e => {
            e.preventDefault();
          }}
          onPaste={e => {
            if (e.clipboardData) {
              e.preventDefault();
            }
          }}
        />
      </Slate>
    </div>
  );
};