import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { IndexeddbPersistence } from 'y-indexeddb';
import { Awareness } from 'y-protocols/awareness';
import { BlockInfo, BulletBlockInfo, ImageBlockInfo, CodeBlockInfo } from '../classes/BlockInfo';
import { BlockType } from '../enums/BlockType';
import { StatusType } from '../enums/StatusType';
import { ConnectionStatus } from '../enums/ConnectionStatus';
import { YJS_WS_BASE_URL, YJS_SAFE_WS_ENABLED } from '../config';

export interface YjsDocumentManagerOptions {
  documentId: string;
  onBlocksChange: (blocks: BlockInfo[]) => void;
  websocketUrl?: string;
  enableOfflineStorage?: boolean;
}

export class YjsDocumentManager {
  private ydoc: Y.Doc;
  private yBlocks: Y.Array<Y.Map<any>>;
  private yMetadata: Y.Map<any>;
  private wsProvider: WebsocketProvider | null = null;
  private indexedDbProvider: IndexeddbPersistence | null = null;
  private onBlocksChange: (blocks: BlockInfo[]) => void;
  private isUpdatingFromYjs = false;
  private isInitialized = false;

  constructor(options: YjsDocumentManagerOptions) {
    const {
      documentId,
      onBlocksChange,
      websocketUrl = `${YJS_WS_BASE_URL}/`,
      enableOfflineStorage = true,
    } = options;

    this.ydoc = new Y.Doc();
    this.yBlocks = this.ydoc.getArray('blocks');
    this.yMetadata = this.ydoc.getMap('metadata');
    this.onBlocksChange = onBlocksChange;

    // Create a safe awareness instance - we'll intercept messages at the WebSocket level
    const safeAwareness = new Awareness(this.ydoc);

    // Setup WebSocket provider for real-time collaboration
    // For Django Channels, we need to construct the full WebSocket URL
    const fullWebSocketUrl = websocketUrl.endsWith('/') 
      ? `${websocketUrl}${documentId}/`
      : `${websocketUrl}/${documentId}/`;
    
    // Create a WebSocket polyfill that intercepts messages BEFORE y-websocket processes them
    class SafeWebSocket extends WebSocket {
      constructor(url: string | URL, protocols?: string | string[]) {
        super(url, protocols);
        this.binaryType = 'arraybuffer';
        
        // Store the original onmessage setter
        let originalOnMessage: ((this: WebSocket, ev: MessageEvent) => any) | null = null;
        
        // Override the onmessage property setter to intercept
        Object.defineProperty(this, 'onmessage', {
          get: () => originalOnMessage,
          set: (handler: ((this: WebSocket, ev: MessageEvent) => any) | null) => {
            if (handler) {
              // Wrap the handler with our safety check
              originalOnMessage = (event: MessageEvent) => {
                try {
                  const handleArrayBuffer = (buffer: ArrayBuffer) => {
                    const data = new Uint8Array(buffer);
                    // Only filter awareness messages; never block sync/update messages.
                    if (data.length > 0 && data[0] === 1) { // messageAwareness = 1
                      // Validate awareness message size
                      if (data.length > 100000) { // 100KB limit
                        console.warn('YJS: Blocked large awareness message', data.length);
                        return; // Block the message
                      }
                      
                      // Check for corrupted patterns in awareness data payload
                      if (data.length > 10) {
                        // Skip message type and length encoding to get to actual data
                        let payloadStart = 1;
                        
                        // The payload might have variable-length encoding, so check more carefully
                        const sample = data.slice(payloadStart, Math.min(payloadStart + 100, data.length));
                        
                        // Look for suspicious patterns that indicate corruption
                        const suspiciousPatterns = [
                          // All zeros
                          sample.every(b => b === 0),
                          // All 255s
                          sample.every(b => b === 255),
                          // Repeating pattern
                          sample.length > 20 && sample.slice(0, 10).every((b, i) => b === sample[i % 10])
                        ];
                        
                        if (suspiciousPatterns.some(pattern => pattern)) {
                          console.warn('YJS: Blocked suspicious awareness message', data.length);
                          return; // Block the message
                        }
                      }
                    }
                    handler.call(this, new MessageEvent('message', { data: buffer }));
                  };

                  // Parse the message to check if it's an awareness update
                  if (event.data instanceof ArrayBuffer) {
                    handleArrayBuffer(event.data);
                    return;
                  }
                  if (event.data instanceof Blob) {
                    event.data.arrayBuffer().then((buffer) => {
                      handleArrayBuffer(buffer);
                    }).catch(() => {
                      // Fall back to original handler if conversion fails
                      handler.call(this, event);
                    });
                    return;
                  }
                  handler.call(this, event);
                } catch (error) {
                  console.error('YJS: Error intercepting WebSocket message:', error);
                  // Don't process the message if we can't parse it safely
                }
              };
            } else {
              originalOnMessage = null;
            }
          },
          configurable: true
        });
      }
    }

    // Create WebSocket provider with our safe WebSocket polyfill
    this.wsProvider = new WebsocketProvider(fullWebSocketUrl, documentId, this.ydoc, {
      // Use our safe WebSocket polyfill that intercepts messages (can be disabled)
      WebSocketPolyfill: (YJS_SAFE_WS_ENABLED ? SafeWebSocket : WebSocket) as any,
      // Django Channels will handle authentication via session cookies
      disableBc: false, // Enable broadcast channel for instant tab synchronization
      // Use our safe awareness wrapper that prevents crashes from corrupted data
      awareness: safeAwareness,
    });

    // Add connection event listeners
    this.wsProvider.on('status', (event: any) => {
      // Connection status updates handled silently
    });

    this.wsProvider.on('connection-error', (event: any) => {
      console.error(`YJS WebSocket connection error for ${documentId}:`, event);
    });

    this.wsProvider.on('connection-close', (event: any) => {
      console.warn(`YJS WebSocket connection closed for ${documentId}:`, event);
    });

    // Setup IndexedDB for offline persistence
    if (enableOfflineStorage) {
      this.indexedDbProvider = new IndexeddbPersistence(documentId, this.ydoc);
    }

    // Listen to Yjs changes and convert back to BlockInfo
    this.yBlocks.observe(() => {
      if (!this.isUpdatingFromYjs) {
        this.isUpdatingFromYjs = true;
        const blockInfoArray = this.convertYjsToBlockInfo();
        this.onBlocksChange(blockInfoArray);
        this.isUpdatingFromYjs = false;
      }
    });

    // Initialize with any existing data
    this.ydoc.on('load', () => {
      this.isInitialized = true;
      const blockInfoArray = this.convertYjsToBlockInfo();
      if (blockInfoArray.length > 0) {
        this.onBlocksChange(blockInfoArray);
      }
    });

    // Mark as initialized after a short delay to allow for syncing
    setTimeout(() => {
      this.isInitialized = true;
    }, 200);
  }

  /**
   * Update blocks from your existing React state
   * This replaces your onUpdateBlocks callback
   */
  updateBlocks(blocks: BlockInfo[]): void {
    if (this.isUpdatingFromYjs) return; // Prevent infinite loops

    this.ydoc.transact(() => {
      // Clear existing blocks
      this.yBlocks.delete(0, this.yBlocks.length);
      
      // Insert new blocks
      const yjsBlocks = blocks.map(this.blockInfoToYjs.bind(this));
      this.yBlocks.insert(0, yjsBlocks);
    });
  }

  /**
   * Add blocks (for your onAddBlock functionality)
   */
  addBlocks(newBlocks: BlockInfo[], insertIndex?: number): void {
    this.ydoc.transact(() => {
      const yjsBlocks = newBlocks.map(this.blockInfoToYjs.bind(this));
      const index = insertIndex !== undefined ? insertIndex : this.yBlocks.length;
      this.yBlocks.insert(index, yjsBlocks);
    });
  }

  /**
   * Remove blocks by ID
   */
  removeBlocks(blockIds: string[]): void {
    this.ydoc.transact(() => {
      const toRemove: number[] = [];
      this.yBlocks.forEach((yBlock, index) => {
        if (blockIds.includes(yBlock.get('id'))) {
          toRemove.push(index);
        }
      });
      
      // Remove in reverse order to maintain indices
      toRemove.reverse().forEach(index => {
        this.yBlocks.delete(index, 1);
      });
    });
  }

  /**
   * Update document metadata
   */
  updateMetadata(key: string, value: any): void {
    this.yMetadata.set(key, value);
  }

  /**
   * Get document metadata
   */
  getMetadata(key: string): any {
    return this.yMetadata.get(key);
  }

  /**
   * Get connection status
   */
  getConnectionStatus(): ConnectionStatus {
    if (!this.wsProvider) return ConnectionStatus.DISCONNECTED;
    
    switch (this.wsProvider.wsconnected) {
      case true:
        return ConnectionStatus.CONNECTED;
      case false:
        return this.wsProvider.wsconnecting ? ConnectionStatus.CONNECTING : ConnectionStatus.DISCONNECTED;
      default:
        return ConnectionStatus.DISCONNECTED;
    }
  }

  /**
   * Check if document is ready for initialization
   * This prevents multiple clients from initializing the same document
   */
  isReadyForInitialization(): boolean {
    return this.isInitialized && this.yBlocks.length === 0;
  }

  /**
   * Set metadata for the document
   */
  setMetadata(key: string, value: any): void {
    this.yMetadata.set(key, value);
  }

  /**
   * Load initial state from backend
   */
  loadInitialState(stateVector: Uint8Array, updateData: Uint8Array): boolean {
    try {
      // Validate input data
      if (!updateData || updateData.length === 0) {
        return true;
      }

      // Additional validation for reasonable data size
      if (updateData.length > 1000000) {
        throw new Error(`Update data too large: ${updateData.length} bytes, possible corruption`);
      }

      // Validate that the data looks like valid Yjs update data
      // Yjs updates need to be at least 20-30 bytes for meaningful content
      if (updateData.length < 20) {
        return true;
      }

      // Check if the data contains only zeros or repeated bytes (likely corrupted)
      const firstByte = updateData[0];
      const isAllSame = updateData.every(byte => byte === firstByte);
      if (isAllSame) {
        return true;
      }

      // Try to apply the update
      try {
        Y.applyUpdate(this.ydoc, updateData);
      } catch (yjsError) {
        throw yjsError; // Re-throw to be caught by outer catch
      }
      return true;
    } catch (error) {
      console.error('YJS: Failed to apply initial Yjs state:', error);
      
      // Clear any corrupted state and start fresh
      this.ydoc.destroy();
      this.ydoc = new Y.Doc();
      this.yBlocks = this.ydoc.getArray('blocks');
      this.yMetadata = this.ydoc.getMap('metadata');
      
      console.warn('YJS: Document reset due to corrupted state, starting with empty document');
      
      // Don't rethrow the error to prevent breaking the entire document loading
      // Instead, the document will start with empty state
      return false;
    }
  }

  /**
   * Get current document state for saving
   */
  getDocumentState(): { stateVector: Uint8Array; updateData: Uint8Array } {
    const stateVector = Y.encodeStateVector(this.ydoc);
    const updateData = Y.encodeStateAsUpdate(this.ydoc);
    
    return {
      stateVector,
      updateData
    };
  }

  /**
   * Cleanup resources
   */
  destroy(): void {
    if (this.wsProvider) {
      this.wsProvider.destroy();
    }
    if (this.indexedDbProvider) {
      this.indexedDbProvider.destroy();
    }
    this.ydoc.destroy();
  }

  /**
   * Convert your BlockInfo to Yjs format
   */
  private blockInfoToYjs(block: BlockInfo): Y.Map<any> {
    const yBlock = new Y.Map();
    
    yBlock.set('id', block.id);
    yBlock.set('type', block.type);
    yBlock.set('filename', block.filename);
    yBlock.set('status', block.status);
    yBlock.set('block', {
      children: block.block.children,
    });

    // Handle specialized block types
    if (block instanceof BulletBlockInfo) {
      yBlock.set('level', block.level);
    } else if (block instanceof ImageBlockInfo) {
      yBlock.set('image', block.image);
    } else if (block instanceof CodeBlockInfo) {
      yBlock.set('language', block.language);
    }

    return yBlock;
  }

  /**
   * Convert Yjs format back to your BlockInfo classes
   */
  private convertYjsToBlockInfo(): BlockInfo[] {
    return this.yBlocks.toArray()
      .filter(yBlock => yBlock && yBlock.get('type')) // Filter out invalid blocks
      .map(yBlock => {
        const blockData = {
          id: yBlock.get('id'),
          type: yBlock.get('type'),
          filename: yBlock.get('filename') || '',
          status: yBlock.get('status') || StatusType.ACCEPTED,
          block: yBlock.get('block') || { children: [{ text: '' }] },
        };

        // Validate required fields
        if (!blockData.type || !blockData.id) {
          // Return a default block instead of null
          return new BlockInfo({
            filename: '',
            type: BlockType.PARAGRAPH,
            block: { children: [{ text: '' }] },
            status: StatusType.ACCEPTED
          });
        }

      // Create the appropriate BlockInfo subclass
      switch (blockData.type) {
        case BlockType.BULLET:
          const bulletBlock = new BulletBlockInfo({
            ...blockData,
            level: yBlock.get('level') || 0,
          });
          bulletBlock.id = blockData.id; // Preserve the ID from Yjs
          return bulletBlock;

        case BlockType.IMAGE:
          const imageBlock = new ImageBlockInfo({
            ...blockData,
            image: yBlock.get('image') || '',
          });
          imageBlock.id = blockData.id;
          return imageBlock;

        case BlockType.CODE:
          const codeBlock = new CodeBlockInfo({
            ...blockData,
            language: yBlock.get('language') || 'javascript',
          });
          codeBlock.id = blockData.id;
          return codeBlock;

        default:
          const regularBlock = new BlockInfo(blockData);
          regularBlock.id = blockData.id;
          return regularBlock;
      }
    }); // No longer need to filter null blocks
  }
}
