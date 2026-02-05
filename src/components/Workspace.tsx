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
import UnauthorizedAccess from './UnauthorizedAccess';
import ShareDropdown from './ShareDropdown';
import { ConnectionStatus } from '../enums/ConnectionStatus';
import { UnauthorizedReasons } from '../enums/UnauthorizedReasons';
import { AuthStatusType } from '../enums/AuthStatusType';
import { apiUrl } from '../config';

const BREAKPOINT_WIDTH = 1350;

interface SourceBlocksMap {
  input: BlockInfo[];
  chat: BlockInfo[];
}

function Workspace(): JSX.Element {
  const { status, user, logout } = useAuth();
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
  const [showShareDropdown, setShowShareDropdown] = useState<boolean>(false);
  const shareDropdownRef = useRef<HTMLDivElement>(null);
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

  // Document state for new architecture
  const [documentInfo, setDocumentInfo] = useState<any>(null);
  const [documentId, setDocumentId] = useState<string>(''); // Yjs document ID for target editor
  const [sourceHash, setSourceHash] = useState<string>(''); // Hash reference to source content
  const [collaborationStatus, setCollaborationStatus] =
    useState<ConnectionStatus>(ConnectionStatus.DISCONNECTED);
  const [isLoadingDocument, setIsLoadingDocument] = useState<boolean>(false);
  const [accessDenied, setAccessDenied] = useState<{
    show: boolean;
    reason: UnauthorizedReasons;
    documentTitle?: string;
  }>({ show: false, reason: UnauthorizedReasons.APPROVED });

  useScrollable(workspaceRef);

  useEffect(() => {
    const loadDocument = async () => {
      setIsLoadingDocument(true);

      try {
        // Check if we have a document ID from FileDashboard, URL hash, or state
        const hashDocId = window.location.hash.slice(1); // Remove # from hash
        const docId =
          location.state?.documentId || location.state?.fileId || hashDocId;

        if (docId) {
          // If accessing document via URL hash and not authenticated, show sign-in prompt
          if (hashDocId && !user) {
            setAccessDenied({
              show: true,
              reason: UnauthorizedReasons.NOT_SIGNED_IN,
              documentTitle: 'this document',
            });
            return;
          }

          setAccessDenied({
            show: false,
            reason: UnauthorizedReasons.APPROVED,
            documentTitle: 'this document',
          });

          // Load existing document from backend
          const response = await fetch(
            apiUrl(`/api/documents/${docId}/`),
            {
              credentials: 'include',
            },
          );

          if (response.ok) {
            const docInfo = await response.json();
            setDocumentInfo(docInfo);
            setDocumentId(docInfo.document_id); // Use Yjs document ID for collaboration

            // Check document permissions
            if (docInfo.owner && user && docInfo.owner !== user.id) {
              setAccessDenied({
                show: true,
                reason: UnauthorizedReasons.NO_PERMISSION,
                documentTitle: docInfo.title || 'this document',
              });
              return;
            }

            // Update URL hash if not already present
            if (window.location.hash.slice(1) !== docInfo.document_id) {
              window.history.replaceState(
                null,
                '',
                `${window.location.pathname}#${docInfo.document_id}`,
              );
            }

            // Document loaded successfully

            // Load source content if available
            if (docInfo.source_content) {
              setSourceHash(docInfo.source_content.hash_id);
              const sourceBlocks = Array.isArray(docInfo.source_content.blocks)
                ? docInfo.source_content.blocks.filter(
                    (block: any) => block && block.type,
                  )
                : [];
              setSourceBlocksMap((prev) => ({
                ...prev,
                input: sourceBlocks,
              }));
            }
          } else if (response.status === 401 || response.status === 403) {
            // Unauthorized or forbidden - user needs to sign in or lacks permission
            const errorData = await response.json().catch(() => ({}));
            const documentTitle = errorData.title || 'this document';

            setAccessDenied({
              show: true,
              reason: !user
                ? UnauthorizedReasons.NOT_SIGNED_IN
                : UnauthorizedReasons.NO_PERMISSION,
              documentTitle,
            });
            return;
          } else {
            console.warn('Failed to load document:', response.statusText);
            // Failed to load document, fallback to legacy PDF processing
            await handleLegacyPdfProcessing();
          }
        } else {
          // Handle legacy PDF processing or create new document
          await handleLegacyPdfProcessing();
        }
      } catch (error) {
        console.error('Error loading document:', error);
        await handleLegacyPdfProcessing();
      } finally {
        setIsLoadingDocument(false);
      }
    };

    const handleLegacyPdfProcessing = async () => {
      // Legacy support for direct PDF upload
      const textToUse = location.state?.pdfResponse?.text;
      const imageMap = location.state?.pdfResponse?.images;
      const filename = location.state?.filename;

      if (textToUse) {
        // Process legacy PDF upload
        try {
          const initialBlocks = parseMarkdown(
            textToUse,
            imageMap,
            filename,
            true,
          );
          const validatedBlocks = Array.isArray(initialBlocks)
            ? initialBlocks.filter((block: any) => block && block.type)
            : [];
          setSourceBlocksMap((prev) => ({ ...prev, input: validatedBlocks }));
        } catch (error) {
          console.error('Error parsing markdown:', error);
          setSourceBlocksMap((prev) => ({ ...prev, input: [] }));
        }

        // Generate legacy document ID
        const legacyDocId = filename
          ? `pdf-${filename.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()}`
          : user?.id
          ? `user-${user.id}-default`
          : 'anonymous-default';
        setDocumentId(legacyDocId);
      } else {
        // Create new blank document via backend
        if (user) {
          try {
            const response = await fetch(
              apiUrl('/api/documents/create/'),
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ title: 'Untitled Document' }),
              },
            );

            if (response.ok) {
              const newDoc = await response.json();
              setDocumentId(newDoc.document_id); // Use backend-generated Yjs document ID
            } else {
              console.warn('Failed to create document via backend');
              // Failed to create document via backend, fallback to local ID
              const fallbackDocId = `local-${user.id}-${Date.now()}`;
              setDocumentId(fallbackDocId);
            }
          } catch (error) {
            console.error('Error creating document:', error);
            // Error creating document, fallback to local ID
            const fallbackDocId = `local-${user.id}-${Date.now()}`;
            setDocumentId(fallbackDocId);
          }
        } else {
          // Anonymous user - no collaboration
          const anonDocId = `anonymous-${Date.now()}`;
          setDocumentId(anonDocId);
        }
        setSourceBlocksMap((prev) => ({ ...prev, input: [] }));
      }
    };

    // Only load document after auth check is complete
    if (status !== AuthStatusType.CHECKING) {
      loadDocument();
    }
  }, [location.state, user, status]);

  // Handle direct navigation via hash URLs
  useEffect(() => {
    const handleHashChange = () => {
      const hashDocId = window.location.hash.slice(1);
      if (hashDocId && hashDocId !== documentId) {
        // Navigate to the document specified in hash
        navigate('/workspace', { state: { documentId: hashDocId } });
      }
    };

    // Listen for hash changes
    window.addEventListener('hashchange', handleHashChange);

    return () => {
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, [documentId, navigate]);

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
      if (
        shareDropdownRef.current &&
        !shareDropdownRef.current.contains(event.target as Node)
      ) {
        setShowShareDropdown(false);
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

  // Show loading while checking authentication
  if (status === AuthStatusType.CHECKING) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="w-8 h-8 border-4 border-gray-300 border-t-blue-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Show unauthorized access page if access is denied
  if (accessDenied.show) {
    return (
      <UnauthorizedAccess
        reason={accessDenied.reason}
        documentTitle={accessDenied.documentTitle}
      />
    );
  }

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
            {rightBlocks &&
            rightBlocks.length > 0 &&
            rightBlocks[0] &&
            rightBlocks[0].type === BlockType.TITLE &&
            rightBlocks[0].block &&
            rightBlocks[0].block.children &&
            rightBlocks[0].block.children[0] &&
            rightBlocks[0].block.children[0].text !== ''
              ? rightBlocks[0].block.children[0].text.length > 20
                ? rightBlocks[0].block.children[0].text.substring(0, 20) + '...'
                : rightBlocks[0].block.children[0].text
              : 'Untitled Document'}
          </div>
          <CollaborationStatus
            connectionStatus={collaborationStatus}
            isCollaborationEnabled={!!documentId && !!user}
          />
          <div className="ml-auto flex items-center gap-2">
            <div className="relative" ref={exportDropdownRef}>
              <button
                className="w-8 h-8 p-2 bg-transparent border-none rounded cursor-pointer flex items-center justify-center hover:bg-gray-100"
                onClick={() => setShowExportDropdown(!showExportDropdown)}
              >
                <img
                  src={exportIcon}
                  alt="Export"
                  className="w-3.5 h-3.5 opacity-70 hover:opacity-100"
                />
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
            <div className="relative" ref={shareDropdownRef}>
              <button
                className="w-8 h-8 p-2 bg-transparent border-none rounded cursor-pointer flex items-center justify-center hover:bg-gray-100"
                onClick={() => setShowShareDropdown(!showShareDropdown)}
              >
                <img
                  src={shareIcon}
                  alt="Share"
                  className="w-3.5 h-3.5 opacity-70 hover:opacity-100"
                />
              </button>
              {showShareDropdown && (
                <ShareDropdown
                  isOpen={showShareDropdown}
                  onClose={() => setShowShareDropdown(false)}
                  documentId={documentId}
                  documentTitle={
                    rightBlocks &&
                    rightBlocks.length > 0 &&
                    rightBlocks[0] &&
                    rightBlocks[0].type === BlockType.TITLE &&
                    rightBlocks[0].block &&
                    rightBlocks[0].block.children &&
                    rightBlocks[0].block.children[0] &&
                    rightBlocks[0].block.children[0].text !== ''
                      ? rightBlocks[0].block.children[0].text
                      : 'Untitled Document'
                  }
                />
              )}
            </div>
            <button className="w-8 h-8 p-2 bg-transparent border-none rounded cursor-pointer flex items-center justify-center hover:bg-gray-100">
              <img
                src={moreIcon}
                alt="More"
                className="w-3.5 h-3.5 opacity-70 hover:opacity-100"
              />
            </button>
            {user && (
              <button
                className="w-8 h-8 p-2 bg-transparent border-none rounded cursor-pointer flex items-center justify-center hover:bg-gray-100 text-sm"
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
          sourceHash={sourceHash} // Reference to source content hash
          enableCollaboration={!!documentId && !!user} // Enable if user is authenticated and we have a doc ID
          onCollaborationStatusChange={setCollaborationStatus}
        />
      </div>
    </div>
  );
}

export default Workspace;
