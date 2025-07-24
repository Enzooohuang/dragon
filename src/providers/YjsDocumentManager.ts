import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { IndexeddbPersistence } from 'y-indexeddb';
import { BlockInfo, BulletBlockInfo, ImageBlockInfo, CodeBlockInfo } from '../classes/BlockInfo';
import { BlockType } from '../enums/BlockType';
import { StatusType } from '../enums/StatusType';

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
      websocketUrl = 'ws://127.0.0.1:8000/ws/yjs/',
      enableOfflineStorage = true,
    } = options;

    this.ydoc = new Y.Doc();
    this.yBlocks = this.ydoc.getArray('blocks');
    this.yMetadata = this.ydoc.getMap('metadata');
    this.onBlocksChange = onBlocksChange;

    // Setup WebSocket provider for real-time collaboration
    // For Django Channels, we need to construct the full WebSocket URL
    const fullWebSocketUrl = websocketUrl.endsWith('/') 
      ? `${websocketUrl}${documentId}/`
      : `${websocketUrl}/${documentId}/`;
    
    // Create WebSocket provider with authentication
    this.wsProvider = new WebsocketProvider(fullWebSocketUrl, documentId, this.ydoc, {
      // Add any WebSocket options here
      WebSocketPolyfill: WebSocket,
      // Django Channels will handle authentication via session cookies
    });

    // Add connection event listeners for better debugging
    this.wsProvider.on('status', (event: any) => {
      console.log(`Yjs WebSocket status for ${documentId}:`, event.status);
    });

    this.wsProvider.on('connection-error', (event: any) => {
      console.error(`Yjs WebSocket connection error for ${documentId}:`, event);
    });

    this.wsProvider.on('connection-close', (event: any) => {
      console.warn(`Yjs WebSocket connection closed for ${documentId}:`, event);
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
  getConnectionStatus(): 'connected' | 'connecting' | 'disconnected' {
    if (!this.wsProvider) return 'disconnected';
    
    switch (this.wsProvider.wsconnected) {
      case true:
        return 'connected';
      case false:
        return this.wsProvider.wsconnecting ? 'connecting' : 'disconnected';
      default:
        return 'disconnected';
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
  loadInitialState(stateVector: Uint8Array, updateData: Uint8Array): void {
    try {
      Y.applyUpdate(this.ydoc, updateData);
      console.log('Applied initial Yjs state');
    } catch (error) {
      console.error('Failed to apply initial Yjs state:', error);
    }
  }

  /**
   * Get current document state for saving
   */
  getDocumentState(): { stateVector: Uint8Array; updateData: Uint8Array } {
    return {
      stateVector: Y.encodeStateVector(this.ydoc),
      updateData: Y.encodeStateAsUpdate(this.ydoc)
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
          console.warn('Invalid block data:', blockData);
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