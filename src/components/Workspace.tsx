import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import SourceEditor from './SourceEditor';
import TargetEditor from './TargetEditor';
import { parseMarkdown } from '../utils/markdownParser';
import { BlockType } from '../enums/BlockType';
import Divider from './Divider';
import logo from '../assets/logo.svg';
import smartSearchIcon from '../assets/smartsearch.svg';
import summaryIcon from '../assets/summary.svg';
import highlightsIcon from '../assets/highlights.svg';
import exportIcon from '../assets/export.svg';
import shareIcon from '../assets/share.svg';
import moreIcon from '../assets/more.svg';
import collapseIcon from '../assets/collapse.svg';
import { BlockInfo } from '../classes/BlockInfo';
import '../styles/Workspace.css';
import { useScrollable } from '../hooks/useScrollable';
import QAEditor from './QAEditor';
import html2pdf, { Html2PdfOptions } from 'html2pdf.js';
import { AIToolType } from '../enums/AIToolType';
import { ContextSourceType } from '../enums/ContextSourceType';
import { CustomElement } from '../types/slate';
import { useAuth } from '../AuthContext';
import CollaborationStatus from './CollaborationStatus';

const BREAKPOINT_WIDTH = 1350;

interface SourceBlocksMap {
  input: BlockInfo[];
  chat: BlockInfo[];
}

function Workspace(): JSX.Element {
  const { status, user, checkAuth, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sourceBlocksMap, setSourceBlocksMap] = useState<SourceBlocksMap>({
    input: [],
    chat: [],
  });
  const [rightBlocks, setRightBlocks] = useState<BlockInfo[]>([]);
  const [mode, setMode] = useState<'input' | 'chat'>('input');
  const [html, setHtml] = useState<string>('');
  const [showActionsDropdown, setShowActionsDropdown] =
    useState<boolean>(false);
  const [isNarrowScreen, setIsNarrowScreen] = useState<boolean>(
    window.innerWidth < BREAKPOINT_WIDTH,
  );
  const actionsRef = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const [showExportDropdown, setShowExportDropdown] = useState<boolean>(false);
  const exportDropdownRef = useRef<HTMLDivElement>(null);
  const [isLeftSideHidden, setIsLeftSideHidden] = useState<boolean>(false);
  const [pendingAIChatbotContext, setPendingAIChatbotContext] = useState<
    | {
        blocks: CustomElement[];
        source: ContextSourceType;
      }
    | undefined
  >();
  const [pendingAIComposerContext, setPendingAIComposerContext] = useState<
    | {
        blocks: CustomElement[];
        source: ContextSourceType;
      }
    | undefined
  >();

  // Generate document ID for collaboration
  const [documentId, setDocumentId] = useState<string>('');

  useScrollable(workspaceRef);

  useEffect(() => {
    const textToUse = location.state?.pdfResponse?.text;
    const imageMap = location.state?.pdfResponse?.images;
    const filename = location.state?.filename;
    const fileId = location.state?.fileId; // From FileDashboard
    
    // Generate document ID for collaboration
    let docId = '';
    if (fileId) {
      // From FileDashboard - use existing file ID
      docId = `file-${fileId}`;
    } else if (filename) {
      // From PDF upload - use filename-based ID
      docId = `pdf-${filename.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()}`;
    } else {
      // Default document - use user-based ID
      docId = user?.id ? `user-${user.id}-default` : 'anonymous-default';
    }
    setDocumentId(docId);
    
    const initialBlocks = location.state?.pdfResponse
      ? parseMarkdown(textToUse, imageMap, filename, true)
      : [];
    setSourceBlocksMap((prev) => ({ ...prev, input: initialBlocks }));
  }, [location.state, user?.id]);

  useEffect(() => {
    const checkWidth = () => {
      setIsNarrowScreen(window.innerWidth < BREAKPOINT_WIDTH);
    };

    window.addEventListener('resize', checkWidth);
    checkWidth();

    return () => window.removeEventListener('resize', checkWidth);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        exportDropdownRef.current &&
        !exportDropdownRef.current.contains(event.target as Node)
      ) {
        setShowExportDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const addNewBlock = (newBlocks: BlockInfo[]): void => {
    setRightBlocks(newBlocks);
  };

  const onUpdateBlocks = (blocks: BlockInfo[]): void => {
    setRightBlocks(blocks);
  };

  const toggleMode = (): void => {
    setMode(mode === 'input' ? 'chat' : 'input');
  };

  const handleUpdateSourceBlocks = (blocks: BlockInfo[]): void => {
    setSourceBlocksMap((prev) => ({ ...prev, input: blocks }));
  };

  const handleUpdateQABlocks = (blocks: BlockInfo[]): void => {
    setSourceBlocksMap((prev) => ({ ...prev, chat: blocks }));
  };

  const handleExportHTML = (): void => {
    if (rightBlocks.length === 0) {
      setShowExportDropdown(false);
      return;
    }
    const blob = new Blob([html], { type: 'text/html' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${rightBlocks[0].block.children[0].text}.html`;

    document.body.appendChild(link);
    link.click();

    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
    setShowExportDropdown(false);
  };

  const handleExportPDF = async (): Promise<void> => {
    console.log(status);
    // if (rightBlocks.length === 0) {
    //   setShowExportDropdown(false);
    //   return;
    // }
    // const tempDiv = document.createElement('div');
    // tempDiv.innerHTML = html;
    // tempDiv.style.padding = '20px';
    // document.body.appendChild(tempDiv);

    // const opt: Html2PdfOptions = {
    //   margin: 0.5,
    //   filename: `${rightBlocks[0].block.children[0].text}.pdf`,
    //   image: {
    //     type: 'jpeg',
    //     quality: 1.0,
    //   },
    //   html2canvas: {
    //     scale: 4,
    //     useCORS: true,
    //     letterRendering: true,
    //     scrollY: -window.scrollY,
    //   },
    //   jsPDF: {
    //     unit: 'in',
    //     format: 'letter',
    //     orientation: 'portrait' as 'portrait' | 'landscape',
    //   },
    // };

    // try {
    //   await html2pdf().set(opt).from(tempDiv).save();
    // } catch (error) {
    //   console.error('Failed to generate PDF:', error);
    // } finally {
    //   document.body.removeChild(tempDiv);
    //   setShowExportDropdown(false);
    // }
  };

  const toggleLeftSide = () => {
    setIsLeftSideHidden(!isLeftSideHidden);
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const handleAddingBlockToAIContext = (
    blocks: CustomElement[],
    toolType: AIToolType,
    source: ContextSourceType,
  ) => {
    if (toolType === AIToolType.CHATBOT) {
      setPendingAIChatbotContext({ blocks, source });
      setMode('chat');
    } else if (toolType === AIToolType.COMPOSER) {
      setPendingAIComposerContext({ blocks, source });
    }
  };

  return (
    <div className="App" ref={workspaceRef}>
      <div className={`editor-container ${isLeftSideHidden ? 'hidden' : ''}`}>
        <div className="logo-container">
          <img
            src={logo}
            alt="Logo"
            className="editor-logo"
            onClick={() => navigate('/')}
            style={{ cursor: 'pointer' }}
          />
          <div className="mode-toggle">
            <div
              className={`mode-toggle-button ${
                mode === 'input' ? 'active' : ''
              }`}
              onClick={() => toggleMode()}
            >
              Input
            </div>
            <div
              className={`mode-toggle-button ${
                mode === 'chat' ? 'active' : ''
              }`}
              onClick={() => toggleMode()}
            >
              Chat
            </div>
          </div>
          {isNarrowScreen ? (
            <div className="actions-dropdown" ref={actionsRef}>
              <button
                className="dropdown-trigger"
                onClick={() => setShowActionsDropdown(!showActionsDropdown)}
              >
                Actions ▼
              </button>
              {showActionsDropdown && (
                <div className="dropdown-menu">
                  <button className="dropdown-item">
                    <img
                      src={smartSearchIcon}
                      alt="Smart Search"
                      className="action-icon"
                    />
                    <span>Smart Search</span>
                  </button>
                  <button className="dropdown-item">
                    <img
                      src={summaryIcon}
                      alt="Summary"
                      className="action-icon"
                    />
                    <span>Summary</span>
                  </button>
                  <button className="dropdown-item">
                    <img
                      src={highlightsIcon}
                      alt="Highlight"
                      className="action-icon"
                    />
                    <span>Highlight</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="editor-actions">
              <button className="action-button">
                <img
                  src={smartSearchIcon}
                  alt="Smart Search"
                  className="action-icon"
                />
                <span>Smart Search</span>
              </button>
              <button className="action-button">
                <img src={summaryIcon} alt="Summary" className="action-icon" />
                <span>Summary</span>
              </button>
              <button className="action-button">
                <img
                  src={highlightsIcon}
                  alt="Highlight"
                  className="action-icon highlight-icon"
                />
                <span>Highlight</span>
              </button>
            </div>
          )}
        </div>
        <SourceEditor
          blocks={sourceBlocksMap.input}
          onUpdateBlocks={handleUpdateSourceBlocks}
          mode={mode}
          handleAddingBlockToAIContext={handleAddingBlockToAIContext}
        />
        <QAEditor
          blocks={sourceBlocksMap.chat}
          onUpdateBlocks={handleUpdateQABlocks}
          mode={mode}
          handleAddingBlockToAIContext={handleAddingBlockToAIContext}
          pendingAIChatbotContext={pendingAIChatbotContext}
          setPendingAIChatbotContext={setPendingAIChatbotContext}
        />
      </div>
      {!isLeftSideHidden && <Divider />}
      <div
        className={`editor-container ${isLeftSideHidden ? 'full-width' : ''}`}
      >
        <div className="target-header mt-1">
          {isLeftSideHidden && (
            <img
              src={logo}
              alt="Logo"
              className="w-[120px] h-auto mr-4"
              onClick={() => navigate('/')}
              style={{ cursor: 'pointer' }}
            />
          )}
          <img
            src={collapseIcon}
            alt="Collapse"
            className={`collapse-icon ${isLeftSideHidden ? '' : 'rotate-180'}`}
            onClick={toggleLeftSide}
            style={{ cursor: 'pointer' }}
          />
          <div className="file-name">
            COMP445 /{' '}
            {rightBlocks &&
            rightBlocks.length > 0 &&
            rightBlocks[0] &&
            rightBlocks[0].type === BlockType.TITLE &&
            rightBlocks[0].block &&
            rightBlocks[0].block.children &&
            rightBlocks[0].block.children[0] &&
            rightBlocks[0].block.children[0].text !== ''
              ? rightBlocks[0].block.children[0].text.substring(0, 20)
              : 'Untitled Document'}
          </div>
          <CollaborationStatus
            connectionStatus={'connected'}
            isCollaborationEnabled={!!documentId && !!user}
          />
          <div className="header-actions">
            <div className="relative" ref={exportDropdownRef}>
              <button
                className="header-action-button"
                onClick={() => setShowExportDropdown(!showExportDropdown)}
              >
                <img src={exportIcon} alt="Export" className="header-icon" />
              </button>
              {showExportDropdown && (
                <div className="absolute right-0 mt-2 w-48 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-50">
                  <div className="py-1" role="menu">
                    <button
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={handleExportHTML}
                    >
                      Export as HTML
                    </button>
                    <button
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={handleExportPDF}
                    >
                      Export as PDF
                    </button>
                  </div>
                </div>
              )}
            </div>
            <button className="header-action-button">
              <img src={shareIcon} alt="Share" className="header-icon" />
            </button>
            <button className="header-action-button">
              <img src={moreIcon} alt="More" className="header-icon" />
            </button>
            {user && (
              <button
                className="header-action-button"
                onClick={handleLogout}
                title={`Logout ${user.username || user.email}`}
              >
                👤
              </button>
            )}
          </div>
        </div>
        <TargetEditor
          blocks={rightBlocks}
          onAddBlock={addNewBlock}
          onUpdateBlocks={onUpdateBlocks}
          onUpdateHTML={setHtml}
          isLeftSideHidden={isLeftSideHidden}
          handleAddingBlockToAIContext={handleAddingBlockToAIContext}
          pendingAIComposerContext={pendingAIComposerContext}
          setPendingAIComposerContext={setPendingAIComposerContext}
          // Enable Yjs collaboration in production
          documentId={documentId}
          enableCollaboration={!!documentId && !!user} // Enable if user is authenticated and we have a doc ID
        />
      </div>
    </div>
  );
}

export default Workspace;
