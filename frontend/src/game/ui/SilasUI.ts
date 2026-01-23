/**
 * Silas UI Component - Handles interaction prompt and queue display
 */
import Phaser from 'phaser';
import { I18nService } from '../../services/I18nService';

export interface SilasUIConfig {
  scene: Phaser.Scene;
  x: number;
  y: number;
}

export class SilasUI {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container;
  private promptText: Phaser.GameObjects.Text;
  private queueContainer: Phaser.GameObjects.Container;
  private queueText: Phaser.GameObjects.Text;
  private isVisible = false;
  private queuePosition: number | null = null;

  constructor(config: SilasUIConfig) {
    this.scene = config.scene;

    // Create main container
    this.container = this.scene.add.container(config.x, config.y);
    this.container.setDepth(100);
    this.container.setScrollFactor(0);
    this.container.setVisible(false);

    // Create "Press E" prompt
    const promptBg = this.scene.add.rectangle(0, 0, 180, 40, 0x000000, 0.7);
    promptBg.setStrokeStyle(2, 0xffd700);

    this.promptText = this.scene.add.text(0, 0, '', {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#ffd700',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.container.add([promptBg, this.promptText]);

    // Create queue display container (separate, for when in queue)
    this.queueContainer = this.scene.add.container(
      this.scene.cameras.main.width / 2,
      80
    );
    this.queueContainer.setDepth(100);
    this.queueContainer.setScrollFactor(0);
    this.queueContainer.setVisible(false);

    const queueBg = this.scene.add.rectangle(0, 0, 250, 50, 0x000000, 0.8);
    queueBg.setStrokeStyle(2, 0xffd700);

    this.queueText = this.scene.add.text(0, 0, '', {
      fontFamily: 'Arial',
      fontSize: '16px',
      color: '#ffffff',
      align: 'center',
    }).setOrigin(0.5);

    this.queueContainer.add([queueBg, this.queueText]);
  }

  /**
   * Show the "Press E to call Silas" prompt
   */
  showPrompt(): void {
    if (!this.isVisible) {
      this.promptText.setText(I18nService.t('game.callSilas') || 'Press E to call Silas');
      this.container.setVisible(true);
      this.isVisible = true;
    }
  }

  /**
   * Hide the prompt
   */
  hidePrompt(): void {
    if (this.isVisible) {
      this.container.setVisible(false);
      this.isVisible = false;
    }
  }

  /**
   * Show queue position
   */
  showQueuePosition(position: number, hasPriority: boolean): void {
    this.queuePosition = position;
    const priorityText = hasPriority ? ' ⭐' : '';
    const text = I18nService.t('silas.queuePosition', { position }) || 
                 `You are #${position} in line${priorityText}`;
    this.queueText.setText(text);
    this.queueContainer.setVisible(true);
  }

  /**
   * Update queue position
   */
  updateQueuePosition(position: number): void {
    this.queuePosition = position;
    const text = I18nService.t('silas.queuePosition', { position }) || 
                 `You are #${position} in line`;
    this.queueText.setText(text);
  }

  /**
   * Hide queue display
   */
  hideQueue(): void {
    this.queuePosition = null;
    this.queueContainer.setVisible(false);
  }

  /**
   * Show "You're being called" notification
   */
  showCalledNotification(timeoutSeconds: number): void {
    const text = I18nService.t('silas.yourTurn', { seconds: timeoutSeconds }) ||
                 `Your turn! Respond within ${timeoutSeconds}s`;
    this.queueText.setText(text);
    this.queueText.setColor('#00ff00');
    this.queueContainer.setVisible(true);
  }

  /**
   * Check if in Silas zone
   */
  isInZone(): boolean {
    return this.isVisible;
  }

  /**
   * Get current queue position
   */
  getQueuePosition(): number | null {
    return this.queuePosition;
  }

  // Conversation panel
  private conversationContainer!: Phaser.GameObjects.Container;
  private conversationText!: Phaser.GameObjects.Text;
  private conversationInput!: Phaser.GameObjects.Text;
  private isConversationOpen = false;

  /**
   * Show conversation panel
   */
  showConversation(personality: string): void {
    if (!this.conversationContainer) {
      this.createConversationPanel();
    }

    // Set personality indicator color
    let personalityColor = '#f39c12'; // neutral - yellow
    if (personality === 'friendly') {
      personalityColor = '#27ae60'; // green
    } else if (personality === 'grumpy') {
      personalityColor = '#e74c3c'; // red
    }

    this.conversationText.setText(`Silas looks at you... (${personality})`);
    this.conversationContainer.setVisible(true);
    this.isConversationOpen = true;
  }

  /**
   * Hide conversation panel
   */
  hideConversation(): void {
    if (this.conversationContainer) {
      this.conversationContainer.setVisible(false);
    }
    this.isConversationOpen = false;
  }

  /**
   * Add message to conversation
   */
  addMessage(sender: string, message: string): void {
    if (this.conversationText) {
      this.conversationText.setText(`${sender}: ${message}`);
    }
  }

  /**
   * Show typing indicator
   */
  showTyping(isTyping: boolean): void {
    if (isTyping && this.conversationText) {
      this.conversationText.setText(I18nService.t('silas.typing') || 'Silas is typing...');
    }
  }

  private createConversationPanel(): void {
    const { width, height } = this.scene.cameras.main;

    this.conversationContainer = this.scene.add.container(width - 200, height / 2);
    this.conversationContainer.setDepth(200);
    this.conversationContainer.setScrollFactor(0);

    // Background panel
    const bg = this.scene.add.rectangle(0, 0, 350, 400, 0x1a1a2e, 0.95);
    bg.setStrokeStyle(3, 0xffd700);

    // Title
    const title = this.scene.add.text(0, -170, '🍺 Silas', {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#ffd700',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Conversation text area
    this.conversationText = this.scene.add.text(0, 0, '', {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#ffffff',
      wordWrap: { width: 300 },
      align: 'center',
    }).setOrigin(0.5);

    // Close hint
    const closeHint = this.scene.add.text(0, 170, 'Press ESC to close', {
      fontFamily: 'Arial',
      fontSize: '12px',
      color: '#888888',
    }).setOrigin(0.5);

    this.conversationContainer.add([bg, title, this.conversationText, closeHint]);
    this.conversationContainer.setVisible(false);
  }

  /**
   * Check if conversation is open
   */
  isConversationVisible(): boolean {
    return this.isConversationOpen;
  }

  /**
   * Destroy UI elements
   */
  destroy(): void {
    this.container.destroy();
    this.queueContainer.destroy();
    if (this.conversationContainer) {
      this.conversationContainer.destroy();
    }
  }
}
