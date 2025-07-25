import React from 'react';

interface CollaborationStatusProps {
  connectionStatus: 'connected' | 'connecting' | 'disconnected';
  isCollaborationEnabled: boolean;
}

const CollaborationStatus: React.FC<CollaborationStatusProps> = ({
  connectionStatus,
  isCollaborationEnabled,
}) => {
  if (!isCollaborationEnabled) {
    return null; // Don't show anything if collaboration is disabled
  }

  const getStatusColor = () => {
    switch (connectionStatus) {
      case 'connected':
        return 'bg-green-500';
      case 'connecting':
        return 'bg-yellow-500';
      case 'disconnected':
        return 'bg-gray-400';
      default:
        return 'bg-gray-400';
    }
  };

  const getStatusText = () => {
    switch (connectionStatus) {
      case 'connected':
        return 'Connected';
      case 'connecting':
        return 'Connecting...';
      case 'disconnected':
        return 'Offline';
      default:
        return 'Offline';
    }
  };

  const getStatusIcon = () => {
    switch (connectionStatus) {
      case 'connected':
        return (
          <svg
            className="w-3 h-3 text-white"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path d="M10 12L8 10l1.5-1.5L12 11l4-4L17.5 8.5 12 14z" />
          </svg>
        );
      case 'connecting':
        return (
          <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
        );
      case 'disconnected':
        return (
          <svg
            className="w-3 h-3 text-white"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path d="M10 8V6a2 2 0 10-4 0v2H4a2 2 0 00-2 2v6a2 2 0 002 2h12a2 2 0 002-2v-6a2 2 0 00-2-2h-2z" />
          </svg>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-white shadow-sm border border-gray-200 ml-2">
      <div
        className={`w-3 h-3 rounded-full flex items-center justify-center ${getStatusColor()}`}
      >
        {getStatusIcon()}
      </div>
      <span className="text-xs text-gray-600 font-medium">
        {getStatusText()}
      </span>
    </div>
  );
};

export default CollaborationStatus;
