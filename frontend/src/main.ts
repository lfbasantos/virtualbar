/**
 * AI Pub Beta - Entry Point
 */
import { Game } from './game/Game';
import { I18nService } from './services/I18nService';

// Hide loading indicator when game starts
function hideLoading(): void {
  const loading = document.getElementById('loading');
  if (loading) {
    loading.style.display = 'none';
  }
}

// Initialize application
async function init(): Promise<void> {
  try {
    // Initialize i18n first
    await I18nService.init();

    // Create and start the game
    const game = new Game('game-container');
    
    // Hide loading after game is ready
    game.events.once('ready', hideLoading);
    
    // Expose game instance for debugging (development only)
    if (import.meta.env.DEV) {
      (window as unknown as { game: Game }).game = game;
    }
  } catch (error) {
    console.error('Failed to initialize game:', error);
  }
}

// Start the application
init();
