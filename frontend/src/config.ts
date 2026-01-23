/**
 * Frontend configuration loaded from environment variables.
 */

// Always use relative URLs - Vite proxy handles the routing to backend
// This works both in development (Vite proxy) and production (nginx/reverse proxy)
const getApiUrl = (): string => {
  // Use relative URL - goes through Vite proxy to backend
  return '/api/v1';
};

const getWebsocketUrl = (): string => {
  // Use current origin for WebSocket - Vite proxy handles /socket.io
  return window.location.origin;
};

export const config = {
  /**
   * Backend API base URL
   */
  apiUrl: getApiUrl(),

  /**
   * WebSocket server URL
   */
  websocketUrl: getWebsocketUrl(),

  /**
   * Debug mode
   */
  debug: import.meta.env.DEV,

  /**
   * Game configuration
   */
  game: {
    width: 1280,
    height: 720,
    tileSize: 32,
    avatarSpeed: 200,
    pathfindingInterval: 50,
  },

  /**
   * WebSocket configuration
   */
  socket: {
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 10000,
  },

  /**
   * UI configuration
   */
  ui: {
    speechBubbleDuration: 6000,
    speechBubbleMaxChars: 60,
    toastDuration: 3000,
  },

  /**
   * Supported languages
   */
  languages: {
    default: 'en',
    supported: ['en', 'pt-BR'] as const,
  },
} as const;

export type SupportedLanguage = (typeof config.languages.supported)[number];
