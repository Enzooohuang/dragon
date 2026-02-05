import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  Suspense,
  useRef,
} from 'react';
import {
  createEditor,
  Editor as SlateEditor,
  Descendant,
  Transforms,
  Element as SlateElement,
  Path,
} from 'slate';
import Element from './Element';
import Leaf from './Leaf';
import { withHistory } from 'slate-history';
import {
  withReact,
  Editable,
  Slate,
  RenderElementProps,
  RenderLeafProps,
  ReactEditor,
} from 'slate-react';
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
import { createBlock, changeBlockType } from '../../utils/blockUtils';
import { BlockType } from '../../enums/BlockType';
import { useDragHandling } from '../../hooks/useDragHandling';
import { serializeToHTML } from './HTMLSerializer';
import { useEditorClick } from '../../hooks/useEditorClick';
import { usePasteHandler } from '../../hooks/usePasteHandler';
import isEqual from 'lodash/isEqual';
import { AIToolType } from '../../enums/AIToolType';
import { apiUrl } from '../../config';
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
  onUpdateHTML?: (html: string) => void;
  onEditorReady?: (editor: SlateEditor) => void;
  handleAddingBlockToAIContext: (
    blocks: CustomElement[],
    toolType: AIToolType,
  ) => void;
  documentId?: string;
}

export const Editables = ({
  blocks,
  editable,
  onUpdateBlocks,
  onSelectionChange,
  selectedBlocks,
  editorId,
  showDropIndicatorOnElementID,
  action,
  setAction,
  onUpdateHTML,
  onEditorReady,
  handleAddingBlockToAIContext,
  documentId,
}: EditablesProps): JSX.Element => {
  const editor = useMemo(() => withHistory(withReact(createEditor())), []);
  const [value, setValue] = useState<Descendant[]>(() =>
    getSlateBlocks(blocks, editable, showDropIndicatorOnElementID || null),
  );
  const lastValidValueRef = useRef<Descendant[]>(value);
  const [openPanelIndex, setOpenPanelIndex] = useState<number | null>(null);
  const { handleKeyDown } = useShortcuts(editor);
  const { handleDragStart, handleDragHandleStart } = useDragHandling(
    editor,
    selectedBlocks,
  );

  const { handleEditorClick } = useEditorClick({
    editor,
    editorId,
    onUpdateBlocks,
  });

  const { handlePaste } = usePasteHandler(editor);

  // Function to update document title when TITLE block changes
  const updateDocumentTitle = useCallback(async (titleText: string) => {
    if (!documentId || !titleText.trim()) return;
    
    try {
      const response = await fetch(apiUrl(`/api/documents/${documentId}/update-title/`), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          title: titleText.trim()
        }),
      });

      if (!response.ok) {
        console.error('Failed to update document title:', response.statusText);
      } else {
        console.log('Document title updated successfully');
      }
    } catch (error) {
      console.error('Error updating document title:', error);
    }
  }, [documentId]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // Check if the click is on the drag handle itself
      const isDragHandle = (event.target as HTMLElement).closest(
        '.drag-handle',
      );
      const isOptionsPanel = (event.target as HTMLElement).closest(
        '.block-options-panel',
      );

      // Only close if click is not on drag handle and not on options panel
      if (!isDragHandle && !isOptionsPanel) {
        setOpenPanelIndex(null);
      }
    };

    if (openPanelIndex) {
      // Add listener to document instead of specific element
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [openPanelIndex]);

  const renderElement = useCallback(
    (props: RenderElementProps) => {
      try {
        const element = props.element as CustomElement;

        const isBlockActive = (editor: CustomEditor, format: BlockFormat) => {
          let { selection } = editor;

          // If no selection, set selection to current element's path
          if (!selection) {
            const path = ReactEditor.findPath(editor, element);
            selection = {
              anchor: { path, offset: 0 },
              focus: { path, offset: 0 },
            };
          }

          // Only proceed if we have a valid selection
          if (selection) {
            const [match] = Array.from(
              SlateEditor.nodes(editor, {
                at: SlateEditor.unhangRange(editor, selection),
                match: (n) =>
                  !SlateEditor.isEditor(n) &&
                  SlateElement.isElement(n) &&
                  n.type === format,
              }),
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

            const block = changeBlockType(element.block, format);

            // Create new properties while preserving existing ones
            Transforms.setNodes<CustomElement>(
              editor,
              {
                type: format,
                block: block,
              },
              {
                at: path,
              },
            );
          }
        };

        const handleStyleChange = (
          editor: CustomEditor,
          format: BlockFormat,
        ) => {
          toggleBlock(editor, format);
          setOpenPanelIndex(null);
        };

        const handleAddBlock = (e: React.MouseEvent) => {
          e.stopPropagation();
          const newBlock = createBlock(BlockType.PARAGRAPH);
          const path = ReactEditor.findPath(editor, element);
          const newPath = Path.next(path);

          SlateEditor.withoutNormalizing(editor, () => {
            // Insert the new block after the current one
            Transforms.insertNodes(
              editor,
              getSlateBlocks([newBlock], true, null),
              {
                at: Path.next(path),
              },
            );

            Transforms.select(editor, {
              path: [...newPath, 0],
              offset: 0,
            });
          });

          setOpenPanelIndex(null);
        };

        const handleAddingToAIContext = (
          index: number,
          toolType: AIToolType,
        ) => {
          if (!editor.selection) {
            handleAddingBlockToAIContext(
              [editor.children[index]] as CustomElement[],
              toolType,
            );
            setOpenPanelIndex(null);
            return;
          }

          const [start, end] = SlateEditor.edges(editor, editor.selection);
          const startPath = start.path[0];
          const endPath = end.path[0];

          // Check if clicked index is within the selected range
          if (index >= startPath && index <= endPath) {
            // Pass all selected blocks with their indices
            const selectedBlocks = editor.children.slice(
              start.path[0],
              end.path[0] + 1,
            );
            handleAddingBlockToAIContext(
              selectedBlocks as CustomElement[],
              toolType,
            );
          } else {
            handleAddingBlockToAIContext(
              [editor.children[index]] as CustomElement[],
              toolType,
            );
            Transforms.deselect(editor);
          }
          setOpenPanelIndex(null);
        };

        return (
          <Suspense fallback={<Skeleton width={'100%'} height={24} />}>
            <div className="element-container pb-1" id={element.block.id}>
              <div
                className={`flex flex-row block-container group relative ${
                  selectedBlocks?.some((block) => block.index === element.index)
                    ? 'selected-block'
                    : ''
                }`}
                onDragStart={(e) => handleDragStart(e, element)}
              >
                {element.editable && element.showDropIndicator && (
                  <div
                    className="absolute left-0 right-0 h-0.5 bg-blue-500 -bottom-1 z-10"
                    style={{
                      boxShadow: '0 0 0 1px #3b82f6',
                    }}
                  />
                )}
                {element.type === BlockType.TITLE ? (
                  <Element {...props} />
                ) : (
                  <>
                    <div
                      contentEditable={false}
                      suppressContentEditableWarning
                      className="relative mr-1 flex flex-row justify-center select-none"
                      data-drag-handle
                      draggable={true}
                      onDragStart={(e) => handleDragHandleStart(e, element)}
                    >
                      <span
                        data-slate-zero-width="z"
                        contentEditable={false}
                        suppressContentEditableWarning
                        className={`text-gray-300 text-sm mr-0.5 mt-1 w-7 inline-block text-right transition-opacity duration-200 opacity-100 select-none`}
                      >
                        {element.editable ? element.index : element.index + 1}
                      </span>
                      <span
                        data-slate-zero-width="z"
                        contentEditable={false}
                        suppressContentEditableWarning
                        onClick={() => {
                          setOpenPanelIndex((prev) =>
                            prev === element.index ? null : element.index,
                          );
                        }}
                        className={`drag-handle text-gray-300 hover:text-gray-800 transition-all duration-200 cursor-grab text-xl opacity-100 select-none`}
                      >
                        ⋮⋮
                      </span>
                      {/* Add BlockOptionsPanel */}
                      {openPanelIndex === element.index && (
                        <BlockOptionsPanel
                          editable={editable}
                          block={element.block}
                          onAddBlock={handleAddBlock}
                          onStyleChange={(format) =>
                            handleStyleChange(editor, format)
                          }
                          onAddingBlockToAIContext={(toolType) =>
                            handleAddingToAIContext(element.index, toolType)
                          }
                        />
                      )}
                    </div>
                    <Element {...props} />
                  </>
                )}
              </div>
            </div>
          </Suspense>
        );
      } catch (error) {
        console.error('Error in renderElement:', error);
        return <div>Error rendering element</div>;
      }
    },
    [
      editable,
      selectedBlocks,
      openPanelIndex,
      editor,
      handleDragStart,
      handleDragHandleStart,
      handleAddingBlockToAIContext,
    ],
  );

  const renderLeaf = useCallback((props: RenderLeafProps) => {
    try {
      return <Leaf {...props} />;
    } catch (error) {
      console.error('Error in renderLeaf:', error);
      return <div>Error rendering element</div>;
    }
  }, []);

  // Add this function to handle selection changes
  const handleSelectionChange = useCallback(() => {
    try {
      const { selection } = editor;

      if (!selection) {
        if (onSelectionChange) {
          onSelectionChange([]);
        }
        return;
      }

      // Get the block elements in the current selection
      const [start, end] = SlateEditor.edges(editor, selection);
      const startPath = start.path[0];
      const endPath = end.path[0];

      let selectedBlocks = editor.children.slice(startPath, endPath + 1);
      selectedBlocks = selectedBlocks.filter(
        (block) => !editable || (block as CustomElement).index !== 0,
      );

      if (onSelectionChange) {
        onSelectionChange(selectedBlocks as CustomElement[]);
      }
    } catch (error) {
      console.error('Error in handleSelectionChange:', error);
    }
  }, [editable, editor, onSelectionChange]);

  useEffect(() => {
    if (blocks.length > 0) {
      try {
        const slateBlocks = getSlateBlocks(
          blocks,
          editable,
          showDropIndicatorOnElementID || null,
        );

        // Update React state for the editor's value
        setValue(slateBlocks);
        lastValidValueRef.current = slateBlocks;
        // Update editor's children directly
        editor.children = slateBlocks;

        if (onUpdateHTML) {
          const html = serializeToHTML(editor);
          onUpdateHTML(html);
        }

        // Normalize the editor after setting children
        SlateEditor.normalize(editor, { force: true });

        handleSelectionChange();
      } catch (error) {
        console.error('Error in blocks update effect:', error);
        // Restore last valid state
        editor.children = lastValidValueRef.current;
        setValue(lastValidValueRef.current);
      }
    }
  }, [
    blocks,
    editable,
    showDropIndicatorOnElementID,
    editor,
    onUpdateHTML,
    handleSelectionChange,
  ]);

  const onChange = useCallback(
    (newValue: Descendant[]) => {
      try {
        if (!isEqual(value, newValue)) {
          setValue(newValue);
          setOpenPanelIndex(null);
          if (onUpdateBlocks) {
            const newBlocksInfo = newValue.map((block) => {
              const customElement = block as CustomElement;
              return createBlockFromSlateElement(
                customElement,
                customElement.children,
              );
            });
            
            // Check if the first block is a TITLE block and update document title
            if (newBlocksInfo.length > 0 && newBlocksInfo[0].type === BlockType.TITLE) {
              const titleBlock = newBlocksInfo[0];
              // Extract text content from the title block
              const titleText = titleBlock.block.children
                .map((child: any) => child.text || '')
                .join('')
                .trim();
              
              if (titleText) {
                updateDocumentTitle(titleText);
              }
            }
            
            onUpdateBlocks(newBlocksInfo);
          }
        }
      } catch (error) {
        console.error('Error in onChange:', error);
      }
    },
    [onUpdateBlocks, value, updateDocumentTitle],
  );

  useEffect(() => {
    if (action) {
      console.log('action', action);
      try {
        Transforms.deselect(editor);

        if (action.type === ActionType.INSERT_BLOCK) {
          const insertAt = Math.min(action.indexTo, editor.children.length);
          SlateEditor.withoutNormalizing(editor, () => {
            Transforms.insertNodes(editor, action.blocks, {
              at: [insertAt],
            });
          });
        } else if (action.type === ActionType.MOVE_BLOCK) {
          const [startIndex, endIndex] = action.indexFrom;
          const numBlocks = endIndex - startIndex + 1;

          const nodesToMove = Array.from(
            SlateEditor.nodes(editor, {
              at: [],
              match: (_, path) => {
                const [idx] = path;
                return idx >= startIndex && idx <= endIndex;
              },
            }),
          ).map(([node]) => node);

          const maxIndex = editor.children.length - numBlocks;
          const dropIndex = Math.min(action.indexTo, maxIndex + numBlocks);

          SlateEditor.withoutNormalizing(editor, () => {
            for (let i = endIndex; i >= startIndex; i--) {
              Transforms.removeNodes(editor, { at: [i] });
            }

            const insertAt = Math.min(dropIndex, editor.children.length);
            Transforms.insertNodes(editor, nodesToMove, {
              at: [insertAt],
            });
          });
        }
      } catch (error) {
        console.error('Error in action effect:', error, {
          action,
          editorChildren: editor.children,
        });
      } finally {
        setAction?.(null);
      }
    }
  }, [action, editor, setAction]);

  useEffect(() => {
    if (onEditorReady) {
      onEditorReady(editor);
    }
  }, [editor, onEditorReady]);

  return (
    <div className="editable-div" onMouseDown={handleEditorClick}>
      <Slate
        editor={editor}
        initialValue={value}
        onChange={(newValue) => {
          const ops = editor.operations.filter((o) => {
            if (o) {
              return o.type !== 'set_selection';
            }
            return false;
          });

          if (editable && ops && Array.isArray(ops) && ops.length > 0) {
            onChange(newValue);
          }
        }}
        onSelectionChange={handleSelectionChange}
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
          className="select-text focus:outline-none"
          onDrop={(e) => {
            e.preventDefault();
          }}
          onPaste={(e: React.ClipboardEvent) => {
            handlePaste(e as unknown as ClipboardEvent);
          }}
        />
      </Slate>
    </div>
  );
};
