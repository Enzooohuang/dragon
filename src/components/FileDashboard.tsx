import React from 'react';
import { useNavigate } from 'react-router-dom';

interface FileItem {
  id: string;
  name: string;
  lastModified: string;
  type: 'pdf' | 'document' | 'new';
}

const FileDashboard: React.FC = () => {
  const navigate = useNavigate();

  // Mock data - replace with actual file data from your backend
  // Each file now has a unique ID that will be used for Yjs collaboration
  const files: FileItem[] = [
    {
      id: 'research-paper-draft-2024',
      name: 'Research Paper Draft',
      lastModified: '2 hours ago',
      type: 'document',
    },
    {
      id: 'meeting-notes-january',
      name: 'Meeting Notes',
      lastModified: '1 day ago',
      type: 'document',
    },
    {
      id: 'blockinfo-documentation',
      name: 'BlockInfo Documentation',
      lastModified: 'Just now',
      type: 'document',
    },
  ];

  const handleFileClick = (fileId: string) => {
    navigate('/workspace', { state: { fileId } });
  };

  const handleCreateNew = () => {
    navigate('/workspace');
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

  return (
    <main className="flex-1 overflow-y-auto min-h-0">
      <div className="p-8 max-w-7xl mx-auto w-full">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Your Documents
          </h1>
          <p className="text-gray-600">
            Manage and organize your AI-powered documents
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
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

          {/* Existing Files */}
          {files.map((file) => (
            <div
              key={file.id}
              onClick={() => handleFileClick(file.id)}
              className="group cursor-pointer bg-white rounded-lg border border-gray-200 hover:border-gray-300 hover:shadow-md transition-all duration-200 p-6 flex flex-col min-h-[200px] relative"
            >
              {/* Delete button in top right corner */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  // Handle delete
                }}
                className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 p-1 rounded-full hover:bg-red-50 text-red-500 hover:text-red-700"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>

              <div className="flex flex-col flex-1">
                <div className="flex items-center justify-center mb-4 flex-1">
                  {getFileIcon(file.type)}
                </div>

                <div className="space-y-2">
                  <h3 className="font-medium text-gray-900 text-sm line-clamp-2 group-hover:text-black">
                    {file.name}
                  </h3>
                  <p className="text-xs text-gray-500">
                    Modified {file.lastModified}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Empty state when no files */}
        {files.length === 0 && (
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
              Get started by creating your first document
            </p>
            <button
              onClick={handleCreateNew}
              className="inline-flex items-center px-4 py-2 bg-black text-white rounded-lg hover:bg-gray-800 transition-colors duration-200"
            >
              Create New Document
            </button>
          </div>
        )}
      </div>
    </main>
  );
};

export default FileDashboard;
