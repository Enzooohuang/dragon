import { useState, useEffect, useRef, useCallback } from 'react';
import {
  YjsDocumentManager,
  YjsDocumentManagerOptions,
} from '../providers/YjsDocumentManager';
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
export function useYjsDocument(
  options: UseYjsDocumentOptions,
): UseYjsDocumentReturn {
  const {
    documentId,
    websocketUrl = 'ws://127.0.0.1:8000/ws/yjs/',
    enableOfflineStorage = true,
    autoConnect = true,
  } = options;

  const [blocks, setBlocks] = useState<BlockInfo[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<
    'connected' | 'connecting' | 'disconnected'
  >('disconnected');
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
          // Ensure blocks are valid
          const validatedBlocks = Array.isArray(newBlocks)
            ? newBlocks.filter((block) => block && block.type)
            : [];
          setBlocks(validatedBlocks);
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
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to initialize Yjs document',
      );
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

  const addBlocks = useCallback(
    (newBlocks: BlockInfo[], insertIndex?: number) => {
      if (yjsManagerRef.current) {
        yjsManagerRef.current.addBlocks(newBlocks, insertIndex);
      } else {
        // Fallback to local state
        setBlocks((prev) => {
          const index = insertIndex !== undefined ? insertIndex : prev.length;
          const newArray = [...prev];
          newArray.splice(index, 0, ...newBlocks);
          return newArray;
        });
      }
    },
    [],
  );

  const removeBlocks = useCallback((blockIds: string[]) => {
    if (yjsManagerRef.current) {
      yjsManagerRef.current.removeBlocks(blockIds);
    } else {
      // Fallback to local state
      setBlocks((prev) => prev.filter((block) => !blockIds.includes(block.id)));
    }
  }, []);

  const isReadyForInitialization = useCallback(() => {
    return yjsManagerRef.current
      ? yjsManagerRef.current.isReadyForInitialization()
      : blocks.length === 0;
  }, [blocks.length]);

  // Load initial state and set up periodic saves
  useEffect(() => {
    if (!autoConnect || !documentId || !yjsManagerRef.current) return;

    const initializeDocument = async () => {
      try {
        // Load initial document state
        const response = await fetch(
          `http://127.0.0.1:8000/api/documents/${documentId}/state/`,
          {
            credentials: 'include',
          },
        );

        if (response.ok) {
          const data = await response.json();

          // Apply initial state if it exists and is not corrupted
          if (data.state_vector && data.update_data && yjsManagerRef.current) {
            // Skip if we know the data is likely corrupted (empty or just whitespace base64)
            if (data.state_vector.trim() === '' || data.update_data.trim() === '' ||
                data.state_vector === 'AA==' || data.update_data === 'AA==') {
              console.log('Skipping empty/default state data');
              return;
            }
            try {
              // Validate base64 strings before decoding
              if (typeof data.state_vector !== 'string' || typeof data.update_data !== 'string') {
                throw new Error('Invalid base64 data format');
              }

              // More robust base64 decoding with error handling
              let stateVector: Uint8Array;
              let updateData: Uint8Array;

              try {
                const stateVectorStr = atob(data.state_vector);
                stateVector = new Uint8Array(stateVectorStr.length);
                for (let i = 0; i < stateVectorStr.length; i++) {
                  stateVector[i] = stateVectorStr.charCodeAt(i);
                }
              } catch (e) {
                throw new Error('Failed to decode state_vector: ' + e);
              }

              try {
                const updateDataStr = atob(data.update_data);
                updateData = new Uint8Array(updateDataStr.length);
                for (let i = 0; i < updateDataStr.length; i++) {
                  updateData[i] = updateDataStr.charCodeAt(i);
                }
              } catch (e) {
                throw new Error('Failed to decode update_data: ' + e);
              }

              // Validate array lengths are reasonable (prevent extremely large arrays)
              if (stateVector.length > 1000000 || updateData.length > 1000000) {
                throw new Error('Decoded data too large, possible corruption');
              }

              yjsManagerRef.current.loadInitialState(stateVector, updateData);
            } catch (error) {
              console.error('Failed to decode initial state:', error);
              setError(`Failed to load document state: ${error instanceof Error ? error.message : 'Unknown error'}`);
              
              // Clear corrupted state from backend to prevent future loading issues
              fetch(`http://127.0.0.1:8000/api/documents/${documentId}/clear-state/`, {
                method: 'POST',
                credentials: 'include',
              }).catch(clearError => {
                console.warn('Failed to clear corrupted state from backend:', clearError);
              });
              
              // Clear the error after a delay to allow the user to continue
              setTimeout(() => {
                setError(null);
              }, 5000);
            }
          }
        }
      } catch (error) {
        console.error('Failed to load initial document state:', error);
      }
    };

    initializeDocument();

    // Set up periodic saving
    const saveInterval = setInterval(async () => {
      if (!yjsManagerRef.current) return;

      try {
        const { stateVector, updateData } =
          yjsManagerRef.current.getDocumentState();

        console.log('stateVector', stateVector);
        console.log('updateData', updateData);

        // Convert Uint8Array to base64 using Array.from to avoid spread operator issues
        const stateVectorBase64 = btoa(
          String.fromCharCode.apply(null, Array.from(stateVector)),
        );
        const updateDataBase64 = btoa(
          String.fromCharCode.apply(null, Array.from(updateData)),
        );

        await fetch(
          `http://127.0.0.1:8000/api/documents/${documentId}/save-state/`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              state_vector: stateVectorBase64,
              update_data: updateDataBase64,
            }),
          },
        );
      } catch (error) {
        console.error('Failed to save document state:', error);
      }
    }, 10000); // Save every 30 seconds

    return () => clearInterval(saveInterval);
  }, [documentId, autoConnect]);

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
