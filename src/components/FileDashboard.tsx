import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { PermissionType } from '../enums/PermissionType';
import { DashboardTab } from '../enums/DashboardTab';

interface DocumentItem {
  id: string;
  title: string;
  has_source: boolean;
  source_filename: string | null;
  updated_at: string;
  is_owner: boolean;
}

interface SharedDocumentItem {
  id: string;
  title: string;
  has_source: boolean;
  source_filename: string | null;
  updated_at: string;
  owner_name: string;
  owner_email: string;
  permission: PermissionType;
  shared_at: string;
}

const FileDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [sharedDocuments, setSharedDocuments] = useState<SharedDocumentItem[]>(
    [],
  );
  const [activeTab, setActiveTab] = useState<DashboardTab>(
    DashboardTab.MY_DOCUMENTS,
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoadingShared, setIsLoadingShared] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Load user's documents from backend
  useEffect(() => {
    const loadDocuments = async () => {
      try {
        const response = await fetch('http://127.0.0.1:8000/api/documents/', {
          credentials: 'include',
        });

        if (response.ok) {
          const docs = await response.json();
          setDocuments(docs);
        } else {
          setError('Failed to load documents');
        }
      } catch (err) {
        setError('Error connecting to server');
        console.error('Error loading documents:', err);
        // Fallback to mock data for development
        setDocuments([
          {
            id: 'blockinfo-documentation',
            title: 'BlockInfo Documentation',
            has_source: false,
            source_filename: null,
            updated_at: new Date().toISOString(),
            is_owner: true,
          },
        ]);
      } finally {
        setIsLoading(false);
      }
    };

    loadDocuments();
  }, []);

  // Load shared documents from backend
  const loadSharedDocuments = async () => {
    setIsLoadingShared(true);
    try {
      const response = await fetch(
        'http://127.0.0.1:8000/api/documents/shared-with-me/',
        {
          credentials: 'include',
        },
      );

      if (response.ok) {
        const sharedDocs = await response.json();
        setSharedDocuments(sharedDocs);
      } else {
        setError('Failed to load shared documents');
      }
    } catch (err) {
      setError('Error connecting to server');
      console.error('Error loading shared documents:', err);
    } finally {
      setIsLoadingShared(false);
    }
  };

  // Load shared documents when switching to shared tab
  useEffect(() => {
    if (activeTab === DashboardTab.SHARED_WITH_ME) {
      loadSharedDocuments();
    }
  }, [activeTab]);

  const handleFileClick = (documentId: string) => {
    navigate(`/workspace#${documentId}`, { state: { documentId } });
  };

  const handleDocumentDelete = async (documentId: string) => {
    if (
      !window.confirm(
        'Are you sure you want to delete this document? This action cannot be undone.',
      )
    ) {
      return;
    }

    try {
      const response = await fetch(
        `http://127.0.0.1:8000/api/documents/${documentId}/delete/`,
        {
          method: 'DELETE',
          credentials: 'include',
        },
      );

      if (response.ok) {
        setDocuments(documents.filter((doc) => doc.id !== documentId));
      } else {
        setError('Failed to delete document');
      }
    } catch (error) {
      console.error('Error deleting document:', error);
      setError('Error deleting document');
    }
  };

  const handleCreateNew = async () => {
    try {
      const response = await fetch(
        'http://127.0.0.1:8000/api/documents/create/',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ title: 'Untitled Document' }),
        },
      );

      if (response.ok) {
        const newDoc = await response.json();
        navigate(`/workspace#${newDoc.document_id}`, {
          state: { documentId: newDoc.document_id },
        });
      } else {
        // Fallback to local creation
        navigate('/workspace');
      }
    } catch (error) {
      console.error('Error creating document:', error);
      navigate('/workspace');
    }
  };

  const handlePDFUpload = async (file: File) => {
    try {
      // Step 1: Process PDF using your existing logic (you'll need to implement this)
      setError('Processing PDF...');
      const blockInfoArray = await processPDFToBlockInfo(file); // Your existing PDF processing

      // Step 2: Store processed blocks in backend
      const response = await fetch('http://127.0.0.1:8000/api/store-blocks/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          blocks: blockInfoArray,
          filename: file.name,
          title: file.name.replace('.pdf', ''),
        }),
      });

      if (response.ok) {
        const newDoc = await response.json();
        // Refresh document list and navigate to new document
        const docs = await fetch('http://127.0.0.1:8000/api/documents/', {
          credentials: 'include',
        });
        if (docs.ok) {
          setDocuments(await docs.json());
        }
        navigate(`/workspace#${newDoc.document_id}`, {
          state: { documentId: newDoc.document_id },
        });
        setError(null);
      } else {
        setError('Failed to store processed PDF');
      }
    } catch (error) {
      console.error('Error processing PDF:', error);
      setError('Error processing PDF');
    }
  };

  // TODO: Implement this function with your existing PDF processing logic
  const processPDFToBlockInfo = async (file: File): Promise<any[]> => {
    // This should be your existing PDF → Markdown → BlockInfo pipeline
    // For now, return empty array - you'll replace this with your actual processing
    console.warn('processPDFToBlockInfo not implemented - using placeholder');
    return [];
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffMinutes < 1) return 'Just now';
    if (diffMinutes < 60) return `${diffMinutes} minutes ago`;
    if (diffHours < 24) return `${diffHours} hours ago`;
    if (diffDays < 30) return `${diffDays} days ago`;
    return date.toLocaleDateString();
  };

  const renderSharedDocuments = () => {
    if (isLoadingShared) {
      return (
        <div className="text-center py-12">
          <div className="w-8 h-8 border-4 border-gray-300 border-t-blue-500 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading shared documents...</p>
        </div>
      );
    }

    if (sharedDocuments.length === 0) {
      return (
        <div className="text-center py-12">
          <div className="mx-auto w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
            <svg
              className="w-12 h-12 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1}
                d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z"
              />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No shared documents
          </h3>
          <p className="text-gray-500">
            Documents shared with you will appear here
          </p>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
        {sharedDocuments.map((doc) => (
          <div
            key={doc.id}
            onClick={() => handleFileClick(doc.id)}
            className="group cursor-pointer bg-white rounded-lg border border-gray-200 hover:border-gray-300 hover:shadow-md transition-all duration-200 p-6 flex flex-col min-h-[200px] relative"
          >
            <div className="absolute top-2 right-2 flex items-center gap-1">
              <span
                className={`text-xs px-2 py-1 rounded-full ${
                  doc.permission === PermissionType.EDIT
                    ? 'bg-green-100 text-green-800'
                    : 'bg-blue-100 text-blue-800'
                }`}
              >
                {doc.permission === PermissionType.EDIT
                  ? 'Can edit'
                  : 'Can view'}
              </span>
            </div>

            <div className="flex flex-col flex-1">
              <div className="flex items-center justify-center mb-4 flex-1">
                {getFileIcon('document')}
              </div>

              <div className="space-y-2">
                <h3
                  className="font-medium text-gray-900 text-sm group-hover:text-black overflow-hidden"
                  style={{
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                  }}
                >
                  {doc.title}
                </h3>
                <p className="text-xs text-gray-600">
                  Shared by {doc.owner_name}
                </p>
                <p className="text-xs text-gray-500">
                  Shared {formatDate(doc.shared_at)}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  const getFileIcon = (type: string) => {
    switch (type) {
      case 'document':
        return (
          <svg
            className="w-8 h-8 text-blue-500"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path d="M4 18h12V6l-4-4H4v16zm6-10V4l4 4h-4z" />
          </svg>
        );
      case 'new':
        return (
          <svg
            className="w-8 h-8 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 6v6m0 0v6m0-6h6m-6 0H6"
            />
          </svg>
        );
      default:
        return (
          <svg
            className="w-8 h-8 text-gray-500"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path d="M4 18h12V6l-4-4H4v16zm6-10V4l4 4h-4z" />
          </svg>
        );
    }
  };

  if (isLoading) {
    return (
      <main className="flex-1 overflow-y-auto min-h-0">
        <div className="p-8 max-w-7xl mx-auto w-full">
          <div className="text-center py-12">
            <div className="w-8 h-8 border-4 border-gray-300 border-t-blue-500 rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600">Loading your documents...</p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 overflow-y-auto min-h-0">
      <div className="p-8 max-w-7xl mx-auto w-full">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Documents</h1>
          <p className="text-gray-600">
            Manage and organize your AI-powered documents
          </p>
          {error && (
            <div className="mt-2 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
              <p className="text-yellow-800 text-sm">{error}</p>
            </div>
          )}

          {/* Tabs */}
          <div className="mt-6 border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => setActiveTab(DashboardTab.MY_DOCUMENTS)}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === DashboardTab.MY_DOCUMENTS
                    ? 'border-black text-black'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                My Documents
              </button>
              <button
                onClick={() => setActiveTab(DashboardTab.SHARED_WITH_ME)}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === DashboardTab.SHARED_WITH_ME
                    ? 'border-black text-black'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Shared with me
              </button>
            </nav>
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === DashboardTab.MY_DOCUMENTS ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
              {/* PDF Upload Card */}
              <div className="group cursor-pointer bg-white rounded-lg border-2 border-dashed border-blue-300 hover:border-blue-400 hover:bg-blue-50 transition-all duration-200 p-6 flex flex-col items-center justify-center min-h-[200px] relative">
                <input
                  type="file"
                  accept=".pdf"
                  onChange={(e) => {
                    if (e.target.files?.[0]) {
                      handlePDFUpload(e.target.files[0]);
                    }
                  }}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <div className="flex flex-col items-center space-y-3 pointer-events-none">
                  <svg
                    className="w-8 h-8 text-blue-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                    />
                  </svg>
                  <span className="text-sm font-medium text-blue-600 group-hover:text-blue-800">
                    Upload PDF
                  </span>
                </div>
              </div>

              {/* Create New Document Card */}
              <div
                onClick={handleCreateNew}
                className="group cursor-pointer bg-white rounded-lg border-2 border-dashed border-gray-300 hover:border-gray-400 hover:bg-gray-50 transition-all duration-200 p-6 flex flex-col items-center justify-center min-h-[200px]"
              >
                <div className="flex flex-col items-center space-y-3">
                  {getFileIcon('new')}
                  <span className="text-sm font-medium text-gray-600 group-hover:text-gray-800">
                    Create New Document
                  </span>
                </div>
              </div>

              {/* Existing Documents */}
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  onClick={() => handleFileClick(doc.id)}
                  className="group cursor-pointer bg-white rounded-lg border border-gray-200 hover:border-gray-300 hover:shadow-md transition-all duration-200 p-6 flex flex-col min-h-[200px] relative"
                >
                  {/* Delete button in top right corner */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDocumentDelete(doc.id);
                    }}
                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 p-1 rounded-full hover:bg-red-50 text-red-500 hover:text-red-700"
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                      />
                    </svg>
                  </button>

                  <div className="flex flex-col flex-1">
                    <div className="flex items-center justify-center mb-4 flex-1">
                      {getFileIcon('document')}
                    </div>

                    <div className="space-y-2">
                      <h3
                        className="font-medium text-gray-900 text-sm group-hover:text-black overflow-hidden"
                        style={{
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                        }}
                      >
                        {doc.title}
                      </h3>
                      <p className="text-xs text-gray-500">
                        Modified {formatDate(doc.updated_at)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Empty state when no documents */}
            {documents.length === 0 && !isLoading && (
              <div className="text-center py-12">
                <div className="mx-auto w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                  <svg
                    className="w-12 h-12 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1}
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No documents yet
                </h3>
                <p className="text-gray-500 mb-6">
                  Get started by uploading a PDF or creating a new document
                </p>
                <div className="flex justify-center gap-4">
                  <button
                    onClick={handleCreateNew}
                    className="inline-flex items-center px-4 py-2 bg-black text-white rounded-lg hover:bg-gray-800 transition-colors duration-200"
                  >
                    Create New Document
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          renderSharedDocuments()
        )}
      </div>
    </main>
  );
};

export default FileDashboard;
