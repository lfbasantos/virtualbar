/**
 * Socket.IO service for real-time communication
 */
import { io, Socket } from 'socket.io-client';
import { config } from '../config';

export type SocketEventHandler = (data: unknown) => void;

class SocketServiceClass {
  private socket: Socket | null = null;
  private _sessionId: string | null = null;
  
  // Store pending listeners to register when socket connects
  private pendingListeners: Map<string, SocketEventHandler[]> = new Map();

  /**
   * Connect to WebSocket server
   */
  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.socket?.connected) {
        resolve();
        return;
      }

      // For Codespaces, connect directly to backend port 8000
      // For local dev, use same origin with proxy
      let socketUrl: string | undefined;
      if (window.location.hostname.includes('github.dev')) {
        // Match: laughing-waffle-5xqx7wvjxgh4v97-3000.app.github.dev
        // Capture: laughing-waffle-5xqx7wvjxgh4v97
        const match = window.location.hostname.match(/^(.+)-\d+\.app\.github\.dev$/);
        if (match) {
          socketUrl = `https://${match[1]}-8000.app.github.dev`;
        }
      }

      this.socket = io(socketUrl || '', {
        transports: ['polling', 'websocket'],
        reconnection: true,
        reconnectionAttempts: config.socket.reconnectionAttempts,
        reconnectionDelay: config.socket.reconnectionDelay,
        reconnectionDelayMax: config.socket.reconnectionDelayMax,
        timeout: config.socket.timeout,
      });

      this.socket.on('connect', () => {
        if (config.debug) {
          console.log('🔌 WebSocket connected:', this.socket?.id);
        }
        
        // Register all pending listeners now that socket is connected
        this.registerPendingListeners();
        
        resolve();
      });

      this.socket.on('connect_error', (error: Error) => {
        console.error('🔌 WebSocket connection error:', error);
        reject(error);
      });

      this.socket.on('disconnect', (reason: string) => {
        if (config.debug) {
          console.log('🔌 WebSocket disconnected:', reason);
        }
      });
    });
  }
  
  /**
   * Register all pending listeners on the socket
   */
  private registerPendingListeners(): void {
    if (!this.socket) return;
    
    for (const [event, handlers] of this.pendingListeners.entries()) {
      for (const handler of handlers) {
        this.socket.on(event, handler);
      }
    }
    
    if (config.debug && this.pendingListeners.size > 0) {
      console.log(`🔌 Registered ${this.pendingListeners.size} pending event listeners`);
    }
  }

  /**
   * Disconnect from WebSocket server
   */
  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  /**
   * Authenticate with session token
   */
  async authenticate(sessionId: string): Promise<boolean> {
    this._sessionId = sessionId;

    return new Promise((resolve) => {
      if (!this.socket) {
        resolve(false);
        return;
      }

      this.socket.emit('auth', { session_id: sessionId }, (response: { success: boolean }) => {
        resolve(response?.success ?? false);
      });
    });
  }

  /**
   * Emit an event to the server
   */
  emit(event: string, data?: unknown, callback?: (response: unknown) => void): void {
    if (this.socket?.connected) {
      if (callback) {
        this.socket.emit(event, data, callback);
      } else {
        this.socket.emit(event, data);
      }
    }
  }

  /**
   * Register an event listener
   * If socket is not connected yet, stores for later registration
   */
  on(event: string, handler: SocketEventHandler): void {
    // Always store in pending listeners for reconnection scenarios
    if (!this.pendingListeners.has(event)) {
      this.pendingListeners.set(event, []);
    }
    this.pendingListeners.get(event)!.push(handler);
    
    // If socket is already connected, register immediately
    if (this.socket?.connected) {
      this.socket.on(event, handler);
    }
  }

  /**
   * Remove an event listener
   */
  off(event: string, handler?: SocketEventHandler): void {
    // Remove from pending listeners
    if (handler && this.pendingListeners.has(event)) {
      const handlers = this.pendingListeners.get(event)!;
      const index = handlers.indexOf(handler);
      if (index > -1) {
        handlers.splice(index, 1);
      }
    } else if (!handler) {
      this.pendingListeners.delete(event);
    }
    
    // Remove from socket
    if (this.socket) {
      if (handler) {
        this.socket.off(event, handler);
      } else {
        this.socket.off(event);
      }
    }
  }

  /**
   * Check if connected
   */
  get isConnected(): boolean {
    return this.socket?.connected ?? false;
  }

  /**
   * Get socket ID
   */
  get socketId(): string | undefined {
    return this.socket?.id;
  }
}

export const SocketService = new SocketServiceClass();
