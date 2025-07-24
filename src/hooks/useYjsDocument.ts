import { useState, useEffect, useRef, useCallback } from 'react';
import { YjsDocumentManager, YjsDocumentManagerOptions } from '../providers/YjsDocumentManager';
import { BlockInfo } from '../classes/BlockInfo';

export interface UseYjsDocumentOptions {
  documentId: string;
  websocketUrl?: string;
  enableOfflineStorage?: boolean;
  autoConnect?: boolean;
}

export interface UseYjsDocumentReturn {
  blocks: BlockInfo[];
  updateBlocks: (blocks: BlockInfo[]) => void;
  addBlocks: (blocks: BlockInfo[], insertIndex?: number) => void;
  removeBlocks: (blockIds: string[]) => void;
  connectionStatus: 'connected' | 'connecting' | 'disconnected';
  isLoading: boolean;
  error: string | null;
  yjsManager: YjsDocumentManager | null;
  isReadyForInitialization: () => boolean;
}

/**
 * Custom hook for using Yjs with your existing editor
 * This hook manages the Yjs document and provides the same interface
 * as your existing block management system
 */
export function useYjsDocument(options: UseYjsDocumentOptions): UseYjsDocumentReturn {
  const {
    documentId,
    websocketUrl = 'ws://localhost:1234',
    enableOfflineStorage = true,
    autoConnect = true,
  } = options;

  const [blocks, setBlocks] = useState<BlockInfo[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'connecting' | 'disconnected'>('disconnected');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const yjsManagerRef = useRef<YjsDocumentManager | null>(null);

  // Initialize Yjs manager
  useEffect(() => {
    if (!autoConnect || !documentId) return;

    try {
      setIsLoading(true);
      setError(null);

      const managerOptions: YjsDocumentManagerOptions = {
        documentId,
        onBlocksChange: (newBlocks) => {
          setBlocks(newBlocks);
          setIsLoading(false);
        },
        websocketUrl,
        enableOfflineStorage,
      };

      yjsManagerRef.current = new YjsDocumentManager(managerOptions);

      // Monitor connection status
      const checkConnectionStatus = () => {
        if (yjsManagerRef.current) {
          setConnectionStatus(yjsManagerRef.current.getConnectionStatus());
        }
      };

      // Check connection status periodically
      const statusInterval = setInterval(checkConnectionStatus, 1000);
      checkConnectionStatus();

      return () => {
        clearInterval(statusInterval);
        if (yjsManagerRef.current) {
          yjsManagerRef.current.destroy();
          yjsManagerRef.current = null;
        }
      };
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to initialize Yjs document');
      setIsLoading(false);
    }
  }, [documentId, websocketUrl, enableOfflineStorage, autoConnect]);

  // Wrapper functions that maintain your existing API
  const updateBlocks = useCallback((newBlocks: BlockInfo[]) => {
    if (yjsManagerRef.current) {
      yjsManagerRef.current.updateBlocks(newBlocks);
    } else {
      // Fallback to local state if Yjs is not available
      setBlocks(newBlocks);
    }
  }, []);

  const addBlocks = useCallback((newBlocks: BlockInfo[], insertIndex?: number) => {
    if (yjsManagerRef.current) {
      yjsManagerRef.current.addBlocks(newBlocks, insertIndex);
    } else {
      // Fallback to local state
      setBlocks(prev => {
        const index = insertIndex !== undefined ? insertIndex : prev.length;
        const newArray = [...prev];
        newArray.splice(index, 0, ...newBlocks);
        return newArray;
      });
    }
  }, []);

  const removeBlocks = useCallback((blockIds: string[]) => {
    if (yjsManagerRef.current) {
      yjsManagerRef.current.removeBlocks(blockIds);
    } else {
      // Fallback to local state
      setBlocks(prev => prev.filter(block => !blockIds.includes(block.id)));
    }
  }, []);

  const isReadyForInitialization = useCallback(() => {
    return yjsManagerRef.current ? yjsManagerRef.current.isReadyForInitialization() : blocks.length === 0;
  }, [blocks.length]);

  return {
    blocks,
    updateBlocks,
    addBlocks,
    removeBlocks,
    connectionStatus,
    isLoading,
    error,
    yjsManager: yjsManagerRef.current,
    isReadyForInitialization,
  };
}