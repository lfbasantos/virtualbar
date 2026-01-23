/**
 * SpeechBubble Component - Ephemeral speech bubbles above avatars
 * Displays for 5-8 seconds with fade-out animation
 */
import Phaser from 'phaser';

export interface SpeechBubbleConfig {
  scene: Phaser.Scene;
  x: number;
  y: number;
  text: string;
  duration?: number; // Duration in ms before fade starts (default: 5000)
  maxWidth?: number; // Max width before text wraps (default: 200)
}

export class SpeechBubble {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container;
  private background: Phaser.GameObjects.Graphics;
  private textObject: Phaser.GameObjects.Text;
  private tailGraphics: Phaser.GameObjects.Graphics;
  private fadeTimer?: Phaser.Time.TimerEvent;
  private isDestroyed = false;

  // Default settings
  private static readonly DEFAULT_DURATION = 5000; // 5 seconds
  private static readonly FADE_DURATION = 1000; // 1 second fade
  private static readonly MAX_WIDTH = 200;
  private static readonly PADDING = 12;
  private static readonly BORDER_RADIUS = 8;
  private static readonly TAIL_HEIGHT = 10;

  constructor(config: SpeechBubbleConfig) {
    this.scene = config.scene;

    const duration = config.duration ?? SpeechBubble.DEFAULT_DURATION;
    const maxWidth = config.maxWidth ?? SpeechBubble.MAX_WIDTH;

    // Create container at position (will be above avatar)
    this.container = this.scene.add.container(config.x, config.y);
    this.container.setDepth(500); // Above most UI elements

    // Create text first to measure dimensions
    this.textObject = this.scene.add.text(0, 0, config.text, {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#000000',
      wordWrap: { width: maxWidth - SpeechBubble.PADDING * 2 },
      align: 'center',
    });
    this.textObject.setOrigin(0.5);

    // Calculate bubble dimensions based on text
    const textBounds = this.textObject.getBounds();
    const bubbleWidth = Math.min(maxWidth, textBounds.width + SpeechBubble.PADDING * 2);
    const bubbleHeight = textBounds.height + SpeechBubble.PADDING * 2;

    // Create background bubble
    this.background = this.scene.add.graphics();
    this.background.fillStyle(0xffffff, 0.95);
    this.background.lineStyle(2, 0x333333, 1);
    
    // Draw rounded rectangle
    this.background.fillRoundedRect(
      -bubbleWidth / 2,
      -bubbleHeight - SpeechBubble.TAIL_HEIGHT,
      bubbleWidth,
      bubbleHeight,
      SpeechBubble.BORDER_RADIUS
    );
    this.background.strokeRoundedRect(
      -bubbleWidth / 2,
      -bubbleHeight - SpeechBubble.TAIL_HEIGHT,
      bubbleWidth,
      bubbleHeight,
      SpeechBubble.BORDER_RADIUS
    );

    // Create tail (triangle pointing down)
    this.tailGraphics = this.scene.add.graphics();
    this.tailGraphics.fillStyle(0xffffff, 0.95);
    this.tailGraphics.lineStyle(2, 0x333333, 1);
    
    // Draw tail triangle
    this.tailGraphics.beginPath();
    this.tailGraphics.moveTo(-8, -SpeechBubble.TAIL_HEIGHT);
    this.tailGraphics.lineTo(0, 0);
    this.tailGraphics.lineTo(8, -SpeechBubble.TAIL_HEIGHT);
    this.tailGraphics.closePath();
    this.tailGraphics.fillPath();
    this.tailGraphics.strokePath();

    // Position text in center of bubble
    this.textObject.setPosition(0, -bubbleHeight / 2 - SpeechBubble.TAIL_HEIGHT);

    // Add elements to container (order matters for layering)
    this.container.add([this.background, this.tailGraphics, this.textObject]);

    // Pop-in animation
    this.container.setScale(0);
    this.scene.tweens.add({
      targets: this.container,
      scaleX: 1,
      scaleY: 1,
      duration: 150,
      ease: 'Back.easeOut',
    });

    // Start fade timer
    this.fadeTimer = this.scene.time.delayedCall(duration, () => {
      this.fadeOut();
    });
  }

  /**
   * Update bubble position (for following moving avatars)
   */
  setPosition(x: number, y: number): void {
    if (!this.isDestroyed) {
      this.container.setPosition(x, y);
    }
  }

  /**
   * Fade out and destroy the bubble
   */
  private fadeOut(): void {
    if (this.isDestroyed) return;

    this.scene.tweens.add({
      targets: this.container,
      alpha: 0,
      scaleY: 0.8,
      duration: SpeechBubble.FADE_DURATION,
      ease: 'Power2',
      onComplete: () => {
        this.destroy();
      },
    });
  }

  /**
   * Immediately destroy the bubble
   */
  destroy(): void {
    if (this.isDestroyed) return;
    this.isDestroyed = true;

    if (this.fadeTimer) {
      this.fadeTimer.destroy();
    }

    this.container.destroy();
  }

  /**
   * Check if bubble is still active
   */
  isActive(): boolean {
    return !this.isDestroyed;
  }

  /**
   * Get the container for external manipulation
   */
  getContainer(): Phaser.GameObjects.Container {
    return this.container;
  }
}
