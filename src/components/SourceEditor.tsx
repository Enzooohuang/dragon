import {
  Droppable,
  Draggable,
  DraggableProvided,
  DraggableStateSnapshot,
  DroppableProvided,
} from 'react-beautiful-dnd';
import { useEffect, useState, useRef, ChangeEvent, KeyboardEvent } from 'react';
import {
  ImageBlock,
  LaTeXBlock,
  BulletBlock,
  RichTextBlock,
} from './editor/TextBlocks';
import { BlockType } from '../enums/BlockType';
import AIicon from '../assets/aiicon.svg';
import axios from 'axios';
import { parseTextIntoBlocks } from '../utils/textParser';
import { DroppableId } from '../enums/DroppableId';
import { BlockInfo } from '../classes/BlockInfo';
import '../styles/SourceEditor.css';
import { Editables } from './editor/Editables';
import { CustomElement } from '../types/slate';
interface SourceEditorProps {
  blocks: BlockInfo[];
  isDragging: boolean;
  filename?: string;
  mode: 'input' | 'chat';
  setChatBlocks: (blocks: BlockInfo[]) => void;
}

interface BlockProps {
  editable: boolean;
  block: BlockInfo;
}

function SourceEditor({
  blocks,
  isDragging,
  filename,
  mode,
  setChatBlocks,
}: SourceEditorProps): JSX.Element {
  const [selectedBlocks, setSelectedBlocks] = useState<CustomElement[]>([]);

  return (
    <div className="split-screen editor source-editor">
      <Editables
        blocks={blocks}
        editable={false}
        editorId="source"
        selectedBlocks={selectedBlocks}
        onSelectionChange={setSelectedBlocks}
      />
    </div>
  );
}

// function SourceEditorOld({ blocks, isDragging, filename, mode, setChatBlocks }: SourceEditorProps): JSX.Element {
//   const [enabled, setEnabled] = useState<boolean>(false);
//   const [message, setMessage] = useState<string>('');
//   const textareaRef = useRef<HTMLTextAreaElement>(null);
//   const [isLoading, setIsLoading] = useState<boolean>(false);
//   const textBlocksRef = useRef<HTMLDivElement>(null);

//   useEffect(() => {
//     const textarea = textareaRef.current;
//     if (textarea) {
//       const handleResize = () => {
//         requestAnimationFrame(() => {
//           adjustHeight(textarea);
//         });
//       };

//       adjustHeight(textarea);
//       window.addEventListener('resize', handleResize);

//       return () => {
//         window.removeEventListener('resize', handleResize);
//       };
//     }
//   }, [textareaRef]);

//   useEffect(() => {
//     const animation = requestAnimationFrame(() => {
//       setEnabled(true);
//     });

//     return () => {
//       cancelAnimationFrame(animation);
//       setEnabled(false);
//     };
//   }, []);

//   const renderBlock = (block: BlockInfo, isClone: boolean = false): JSX.Element => {
//     console.log(block);

//     const props: BlockProps = {
//       editable: false,
//       block,
//     };

//     switch (block.type) {
//       case BlockType.IMAGE:
//         return <ImageBlock {...props} />;
//       case BlockType.FORMULA:
//         return <LaTeXBlock {...props} />;
//       case BlockType.BULLET:
//         return <BulletBlock {...props} />;
//       default:
//         return <RichTextBlock {...props} />;
//     }
//   };

//   const adjustHeight = (element: HTMLTextAreaElement): void => {
//     if (element) {
//       element.style.height = '24px';
//       const scrollHeight = element.scrollHeight - 16;
//       if (scrollHeight > 24) {
//         element.style.height = `${scrollHeight}px`;
//       }
//     }
//   };

//   const handleKeyDown = async (e: KeyboardEvent<HTMLTextAreaElement>): Promise<void> => {
//     if (e.key === 'Enter' && !e.shiftKey) {
//       e.preventDefault();
//       if (message.trim()) {
//         const messageData = {
//           message: message,
//         };

//         const formattedMessage = '# Q: ' + message;
//         const questionBlock = parseTextIntoBlocks(formattedMessage, {}, 'question');
//         setChatBlocks([...blocks, ...questionBlock]);

//         setIsLoading(true);
//         setMessage('');
//         try {
//           const response = await axios.post<{ ai_response: string }>(
//             'http://127.0.0.1:8000/api/get-chat-response/',
//             messageData,
//             {
//               headers: {
//                 'Content-Type': 'application/json',
//               },
//             }
//           );

//           const replyText = response.data.ai_response;
//           const replyBlocks = parseTextIntoBlocks(replyText, {}, 'chat');

//           setChatBlocks([...blocks, ...questionBlock, ...replyBlocks]);
//           setIsLoading(false);
//         } catch (error) {
//           console.error('Error sending message:', error);
//         }
//       }
//     }
//   };

//   if (!enabled) {
//     return <div></div>;
//   }

//   return (
//     <div className="split-screen editor source-editor">
//       <Droppable droppableId={DroppableId.LEFT} isDropDisabled={true} type="BLOCK">
//         {(provided: DroppableProvided) => (
//           <div ref={provided.innerRef} {...provided.droppableProps} className="text-blocks">
//             {blocks.map((block, index) => (
//               <Draggable key={block.id} draggableId={block.id} index={index}>
//                 {(provided: DraggableProvided, snapshot: DraggableStateSnapshot) => (
//                   <div style={{ position: 'relative' }}>
//                     <div className="block">
//                       <div className="block-controls">
//                         <p className="block-index">{index + 1}</p>
//                         <div className="drag-handle">⋮⋮</div>
//                       </div>
//                       <div className="text-content">{renderBlock(block)}</div>
//                     </div>
//                     <div
//                       ref={provided.innerRef}
//                       {...provided.draggableProps}
//                       {...provided.dragHandleProps}
//                       style={{
//                         position: 'absolute',
//                         top: 0,
//                         left: 0,
//                         right: 0,
//                         bottom: 0,
//                         height: '32px',
//                         width: '32px',
//                         cursor: 'grab',
//                         opacity: 0,
//                         zIndex: 2,
//                       }}
//                     />
//                     {snapshot.isDragging && isDragging && (
//                       <div
//                         {...provided.draggableProps}
//                         style={{
//                           ...provided.draggableProps.style,
//                         }}
//                         className="dragging-clone"
//                       >
//                         <div className="block-controls">
//                           <div className="drag-handle">⋮⋮</div>
//                         </div>
//                         <div className="clone-text-content">{renderBlock(block, true)}</div>
//                       </div>
//                     )}
//                   </div>
//                 )}
//               </Draggable>
//             ))}
//             <div style={{ display: 'none' }}>{provided.placeholder}</div>
//           </div>
//         )}
//       </Droppable>
//       {mode === 'chat' && (
//         <div className="source-chat-box">
//           <div className="chat-form">
//             <img src={AIicon} alt="AI" className="chat-ai-icon" />
//             <textarea
//               ref={textareaRef}
//               value={message}
//               onChange={(e: ChangeEvent<HTMLTextAreaElement>) => {
//                 setMessage(e.target.value);
//                 adjustHeight(e.target);
//               }}
//               onKeyDown={handleKeyDown}
//               placeholder={isLoading ? 'Waiting for response...' : 'What do you want to know?'}
//               className="chat-input"
//               rows={1}
//               disabled={isLoading}
//             />
//             {!isLoading && (
//               <select className="model-select">
//                 <option value="gpt-4">ChatGPT-4o</option>
//                 <option value="gpt-3.5">ChatGPT-3.5</option>
//                 <option value="claude">Claude-3.5</option>
//               </select>
//             )}
//             {isLoading && <div className="loading-spinner"></div>}
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }

export default SourceEditor;
