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
                 `Your turn! Press E within ${timeoutSeconds}s!`;
    this.queueText.setText(text);
    this.queueText.setColor('#00ff00');
    this.queueContainer.setVisible(true);
    
    // Pulse animation to draw attention
    this.scene.tweens.add({
      targets: this.queueContainer,
      scaleX: 1.1,
      scaleY: 1.1,
      duration: 200,
      yoyo: true,
      repeat: 3,
    });
  }

  /**
   * Show timeout message when user doesn't respond in time
   */
  showTimeoutMessage(): void {
    const text = I18nService.t('silas.timeout') || 'Too slow! Back to the end of the line.';
    this.queueText.setText(text);
    this.queueText.setColor('#ff4444');
    this.queueContainer.setVisible(true);

    // Auto-hide after 3 seconds
    this.scene.time.delayedCall(3000, () => {
      this.hideQueue();
      this.queueText.setColor('#ffffff');
    });
  }

  // Shout container
  private shoutContainer!: Phaser.GameObjects.Container;
  private shoutText!: Phaser.GameObjects.Text;

  /**
   * Show Silas shout when queue is too long
   */
  showSilasShout(message: string): void {
    if (!this.shoutContainer) {
      this.createShoutBubble();
    }

    this.shoutText.setText(message);
    this.shoutContainer.setVisible(true);

    // Shake animation
    this.scene.tweens.add({
      targets: this.shoutContainer,
      x: this.shoutContainer.x - 5,
      duration: 50,
      yoyo: true,
      repeat: 5,
    });

    // Auto-hide after 5 seconds
    this.scene.time.delayedCall(5000, () => {
      this.shoutContainer.setVisible(false);
    });
  }

  private createShoutBubble(): void {
    // Position near Silas zone (top center of screen)
    this.shoutContainer = this.scene.add.container(
      this.scene.cameras.main.width / 2,
      120
    );
    this.shoutContainer.setDepth(150);
    this.shoutContainer.setScrollFactor(0);

    // Speech bubble background
    const bubbleBg = this.scene.add.rectangle(0, 0, 300, 60, 0xff4444, 0.9);
    bubbleBg.setStrokeStyle(3, 0xff0000);

    // Shout text
    this.shoutText = this.scene.add.text(0, 0, '', {
      fontFamily: 'Arial',
      fontSize: '16px',
      color: '#ffffff',
      fontStyle: 'bold',
      wordWrap: { width: 280 },
      align: 'center',
    }).setOrigin(0.5);

    // Angry emoji
    const emoji = this.scene.add.text(-130, 0, '😤', {
      fontSize: '24px',
    }).setOrigin(0.5);

    this.shoutContainer.add([bubbleBg, this.shoutText, emoji]);
    this.shoutContainer.setVisible(false);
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
  private messageHistory: string[] = [];
  private maxMessages = 8;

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

    // Clear message history for new conversation
    this.messageHistory = [];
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
    this.messageHistory = [];
  }

  /**
   * Add message to conversation
   */
  addMessage(sender: string, message: string): void {
    if (this.conversationText) {
      // Add to history
      this.messageHistory.push(`${sender}: ${message}`);
      
      // Keep only last N messages
      if (this.messageHistory.length > this.maxMessages) {
        this.messageHistory.shift();
      }
      
      // Display all messages
      this.conversationText.setText(this.messageHistory.join('\n\n'));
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

    // Conversation text area - positioned at top left of content area
    this.conversationText = this.scene.add.text(-150, -130, '', {
      fontFamily: 'Arial',
      fontSize: '13px',
      color: '#ffffff',
      wordWrap: { width: 300 },
      align: 'left',
      lineSpacing: 4,
    }).setOrigin(0, 0);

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
    if (this.shoutContainer) {
      this.shoutContainer.destroy();
    }
  }
}
