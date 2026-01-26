/**
 * Socket.IO service for real-time communication
 */
import { io, Socket } from 'socket.io-client';
import { config } from '../config';

export type SocketEventHandler = (data: unknown) => void;

class SocketServiceClass {
  private socket: Socket | null = null;
  private _sessionId: string | null = null;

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
   */
  on(event: string, handler: SocketEventHandler): void {
    this.socket?.on(event, handler);
  }

  /**
   * Remove an event listener
   */
  off(event: string, handler?: SocketEventHandler): void {
    if (handler) {
      this.socket?.off(event, handler);
    } else {
      this.socket?.off(event);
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
