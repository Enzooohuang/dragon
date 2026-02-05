import { useState, useEffect, useRef, useCallback } from 'react';
import {
  YjsDocumentManager,
  YjsDocumentManagerOptions,
} from '../providers/YjsDocumentManager';
import { BlockInfo } from '../classes/BlockInfo';
import { ConnectionStatus } from '../enums/ConnectionStatus';
import { apiUrl, YJS_WS_BASE_URL } from '../config';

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
  connectionStatus: ConnectionStatus;
  isLoading: boolean;
  error: string | null;
  yjsManager: YjsDocumentManager | null;
  isReadyForInitialization: () => boolean;
  saveDocumentState: () => Promise<void>;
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
    websocketUrl = `${YJS_WS_BASE_URL}/`,
    enableOfflineStorage = true,
    autoConnect = true,
  } = options;

  const [blocks, setBlocks] = useState<BlockInfo[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>(
    ConnectionStatus.DISCONNECTED
  );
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

  // Function to save document state immediately
  const saveDocumentState = useCallback(async () => {
    if (!yjsManagerRef.current || !documentId) return;

    try {
      const { stateVector, updateData } =
        yjsManagerRef.current.getDocumentState();

      // Validate data before encoding
      if (stateVector.length > 1000000 || updateData.length > 1000000) {
        throw new Error('Document state too large to save');
      }

      const stateVectorBase64 = uint8ToBase64(stateVector);
      const updateDataBase64 = uint8ToBase64(updateData);

      await fetch(apiUrl(`/api/documents/${documentId}/save-state/`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          state_vector: stateVectorBase64,
          update_data: updateDataBase64,
        }),
      });
    } catch (error) {
      console.error('YJS: Failed to save document state:', error);
      throw error; // Re-throw for caller to handle
    }
  }, [documentId]);

  // Load initial state and set up periodic saves
  useEffect(() => {
    if (!autoConnect || !documentId || !yjsManagerRef.current) return;

    const initializeDocument = async () => {
      try {
        // Load initial document state
        const response = await fetch(apiUrl(`/api/documents/${documentId}/state/`), {
          credentials: 'include',
        });

        if (response.ok) {
          const data = await response.json();

          // Apply initial state if it exists and is not corrupted
          if (data.state_vector && data.update_data && yjsManagerRef.current) {
            // Skip if we know the data is likely corrupted (empty or just whitespace base64)
            if (
              data.state_vector.trim() === '' ||
              data.update_data.trim() === '' ||
              data.state_vector === 'AA==' ||
              data.update_data === 'AA==' ||
              !isValidBase64(data.state_vector) ||
              !isValidBase64(data.update_data)
            ) {
              // Clear corrupted state from backend to prevent future loading issues
              fetch(apiUrl(`/api/documents/${documentId}/clear-state/`), {
                method: 'POST',
                credentials: 'include',
              }).catch((clearError) => {
                console.warn('YJS: Failed to clear corrupted state from backend:', clearError);
              });
              return;
            }
            try {
              // More robust base64 decoding with error handling
              let stateVector: Uint8Array;
              let updateData: Uint8Array;

              try {
                const stateVectorStr = atob(data.state_vector);
                
                // Check for suspicious length before creating Uint8Array
                if (stateVectorStr.length > 1000000) {
                  throw new Error(`State vector decoded length too large: ${stateVectorStr.length}`);
                }
                
                stateVector = new Uint8Array(stateVectorStr.length);
                for (let i = 0; i < stateVectorStr.length; i++) {
                  stateVector[i] = stateVectorStr.charCodeAt(i);
                }
              } catch (e) {
                throw new Error('Failed to decode state_vector: ' + e);
              }

              try {
                const updateDataStr = atob(data.update_data);
                
                // Check for suspicious length before creating Uint8Array
                if (updateDataStr.length > 10000000) { // 10MB limit
                  throw new Error(`Update data decoded length too large: ${updateDataStr.length} - likely corrupted base64`);
                }
                
                updateData = new Uint8Array(updateDataStr.length);
                for (let i = 0; i < updateDataStr.length; i++) {
                  updateData[i] = updateDataStr.charCodeAt(i);
                }
              } catch (e) {
                throw new Error('Failed to decode update_data: ' + e);
              }

              // Validate array lengths are reasonable (prevent extremely large arrays)
              if (
                stateVector.length > 1000000 ||
                updateData.length > 1000000
              ) {
                throw new Error(
                  'Decoded data too large, possible corruption',
                );
              }
              
              // Basic minimum size validation (but not too strict)
              if (stateVector.length < 4) {
                throw new Error(
                  `State vector too small (${stateVector.length} bytes), likely corrupted`,
                );
              }
              
              if (updateData.length < 10) {
                throw new Error(
                  `Update data too small (${updateData.length} bytes), likely corrupted`,
                );
              }
              // Check for all identical bytes (likely corruption)
              const allSameState = stateVector.every(
                (b) => b === stateVector[0],
              );
              const allSameUpdate = updateData.every(
                (b) => b === updateData[0],
              );
              if (allSameState || allSameUpdate) {
                throw new Error(
                  'Decoded data is all identical bytes, likely corruption',
                );
              }

              const ok = yjsManagerRef.current.loadInitialState(stateVector, updateData);
              if (!ok) {
                // Clear corrupted state from backend to prevent future loading issues
                fetch(apiUrl(`/api/documents/${documentId}/clear-state/`), {
                  method: 'POST',
                  credentials: 'include',
                }).catch((clearError) => {
                  console.warn('YJS: Failed to clear corrupted state from backend:', clearError);
                });
              }
            } catch (error) {
              console.error('YJS: Failed to decode initial state:', error);
              setError(
                `Failed to load document state: ${
                  error instanceof Error ? error.message : 'Unknown error'
                }`,
              );
              // Clear corrupted state from backend to prevent future loading issues
              fetch(apiUrl(`/api/documents/${documentId}/clear-state/`), {
                method: 'POST',
                credentials: 'include',
              }).catch((clearError) => {
                console.warn('YJS: Failed to clear corrupted state from backend:', clearError);
              });
              // Clear the error after a delay to allow the user to continue
              setTimeout(() => {
                setError(null);
              }, 5000);
            }
          }
        }
      } catch (error) {
        console.error('YJS: Failed to load initial document state:', error);
      }
    };

    initializeDocument();

    // Set up periodic saving
    const saveInterval = setInterval(async () => {
      try {
        await saveDocumentState();
      } catch (error) {
        // Error already logged in saveDocumentState
      }
    }, 5000); // Save every 5 seconds

    return () => clearInterval(saveInterval);
  }, [documentId, autoConnect, saveDocumentState]);

  // Save state on beforeunload and component unmount
  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      // Use sendBeacon for reliable saving during navigation/close
      if (yjsManagerRef.current && documentId) {
        try {
          const { stateVector, updateData } =
            yjsManagerRef.current.getDocumentState();

          const stateVectorBase64 = uint8ToBase64(stateVector);
          const updateDataBase64 = uint8ToBase64(updateData);

          const data = JSON.stringify({
            state_vector: stateVectorBase64,
            update_data: updateDataBase64,
          });

          // Use sendBeacon for reliable delivery during page unload
          if (navigator.sendBeacon) {
            const blob = new Blob([data], { type: 'application/json' });
            navigator.sendBeacon(
              apiUrl(`/api/documents/${documentId}/save-state/`),
              blob,
            );
          } else {
            // Fallback to synchronous save
            saveDocumentState();
          }
        } catch (error) {
          console.error('YJS: Failed to save on beforeunload:', error);
        }
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden && yjsManagerRef.current && documentId) {
        // Save when page becomes hidden (user switches tabs/minimizes)
        saveDocumentState().catch((error) => {
          console.error('YJS: Failed to save on visibility change:', error);
        });
      }
    };

    // Add event listeners
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      // Save on component unmount
      if (yjsManagerRef.current && documentId) {
        saveDocumentState().catch((error) => {
          console.error('YJS: Failed to save on unmount:', error);
        });
      }

      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [saveDocumentState, documentId]);

  // Utility: Validate base64 string
  function isValidBase64(str: string): boolean {
    if (typeof str !== 'string') return false;
    // Remove whitespace and check length
    const cleaned = str.replace(/\s/g, '');
    if (cleaned.length === 0 || cleaned.length % 4 !== 0) return false;
    // Only valid base64 chars
    if (!/^([A-Za-z0-9+/=]+)$/.test(cleaned)) return false;
    try {
      // Try decoding, catch errors
      atob(cleaned);
      return true;
    } catch {
      return false;
    }
  }

  function uint8ToBase64(data: Uint8Array): string {
    const chunkSize = 0x8000; // 32KB to avoid call stack limits
    let binary = '';
    for (let i = 0; i < data.length; i += chunkSize) {
      const chunk = data.subarray(i, i + chunkSize);
      binary += String.fromCharCode.apply(null, Array.from(chunk));
    }
    return btoa(binary);
  }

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
    saveDocumentState,
  };
}
