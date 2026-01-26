/**
 * Silas NPC sprite class with idle/busy/queue states
 */
import Phaser from 'phaser';

export type SilasState = 'idle' | 'busy' | 'queue';

export interface SilasConfig {
  x: number;
  y: number;
}

export class Silas {
  public sprite: Phaser.GameObjects.Container;
  public state: SilasState = 'idle';

  private scene: Phaser.Scene;
  private body: Phaser.GameObjects.Rectangle;
  private nameLabel: Phaser.GameObjects.Text;
  private stateIndicator: Phaser.GameObjects.Arc;
  private statusText: Phaser.GameObjects.Text;

  // Animation tweens
  private breatheTween?: Phaser.Tweens.Tween;
  private busyTween?: Phaser.Tweens.Tween;

  constructor(scene: Phaser.Scene, config: SilasConfig) {
    this.scene = scene;

    // Create container at position
    this.sprite = scene.add.container(config.x, config.y);
    this.sprite.setDepth(10);

    // Create body (placeholder - will be replaced with proper sprite)
    this.body = scene.add.rectangle(0, 0, 40, 60, 0x8b4513);
    this.body.setStrokeStyle(2, 0x654321);

    // State indicator (colored dot above head)
    this.stateIndicator = scene.add.circle(0, -45, 6, this.getStateColor());

    // Name label
    this.nameLabel = scene.add
      .text(0, -55, 'Silas', {
        fontFamily: 'Arial',
        fontSize: '14px',
        color: '#ffd700',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 2,
      })
      .setOrigin(0.5);

    // Status text (shown when busy or queue)
    this.statusText = scene.add
      .text(0, 45, '', {
        fontFamily: 'Arial',
        fontSize: '10px',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 1,
      })
      .setOrigin(0.5)
      .setAlpha(0);

    // Add all to container
    this.sprite.add([
      this.body,
      this.stateIndicator,
      this.nameLabel,
      this.statusText,
    ]);

    // Start idle animation
    this.startBreathingAnimation();
  }

  get x(): number {
    return this.sprite.x;
  }

  get y(): number {
    return this.sprite.y;
  }

  /**
   * Set Silas state and update visual appearance
   */
  setState(newState: SilasState, queueCount?: number): void {
    if (this.state === newState) return;

    this.state = newState;
    this.stateIndicator.setFillStyle(this.getStateColor());

    // Stop any existing animations
    this.stopAnimations();

    switch (newState) {
      case 'idle':
        this.statusText.setAlpha(0);
        this.startBreathingAnimation();
        break;

      case 'busy':
        this.statusText.setText('In conversation...');
        this.statusText.setAlpha(1);
        this.startBusyAnimation();
        break;

      case 'queue':
        const count = queueCount ?? 0;
        this.statusText.setText(`Queue: ${count} waiting`);
        this.statusText.setAlpha(1);
        this.startBreathingAnimation();
        break;
    }
  }

  /**
   * Update queue count display
   */
  updateQueueCount(count: number): void {
    if (this.state === 'queue' || count > 0) {
      this.statusText.setText(`Queue: ${count} waiting`);
      this.statusText.setAlpha(1);
      if (this.state !== 'busy') {
        this.state = count > 0 ? 'queue' : 'idle';
        this.stateIndicator.setFillStyle(this.getStateColor());
      }
    } else if (this.state !== 'busy') {
      this.statusText.setAlpha(0);
      this.state = 'idle';
      this.stateIndicator.setFillStyle(this.getStateColor());
    }
  }

  /**
   * Show speech bubble above Silas
   */
  say(text: string, duration: number = 3000): void {
    // Create temporary speech bubble
    const bubble = this.scene.add
      .text(this.sprite.x, this.sprite.y - 80, text, {
        fontFamily: 'Arial',
        fontSize: '11px',
        color: '#000000',
        backgroundColor: '#ffffff',
        padding: { x: 8, y: 6 },
        wordWrap: { width: 150 },
      })
      .setOrigin(0.5)
      .setDepth(100);

    // Pop-in animation
    bubble.setScale(0);
    this.scene.tweens.add({
      targets: bubble,
      scale: 1,
      duration: 150,
      ease: 'Back.easeOut',
    });

    // Fade out and destroy
    this.scene.time.delayedCall(duration, () => {
      this.scene.tweens.add({
        targets: bubble,
        alpha: 0,
        duration: 300,
        onComplete: () => bubble.destroy(),
      });
    });
  }

  /**
   * Get color based on current state
   */
  private getStateColor(): number {
    switch (this.state) {
      case 'idle':
        return 0x00ff00; // Green - available
      case 'busy':
        return 0xff0000; // Red - in conversation
      case 'queue':
        return 0xffff00; // Yellow - has queue
      default:
        return 0x00ff00;
    }
  }

  /**
   * Subtle breathing animation for idle state
   */
  private startBreathingAnimation(): void {
    this.breatheTween = this.scene.tweens.add({
      targets: this.body,
      scaleY: 1.02,
      duration: 1500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  /**
   * Busy animation - slight glow pulse
   */
  private startBusyAnimation(): void {
    this.busyTween = this.scene.tweens.add({
      targets: this.stateIndicator,
      scale: 1.3,
      duration: 500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  /**
   * Stop all animations
   */
  private stopAnimations(): void {
    if (this.breatheTween) {
      this.breatheTween.stop();
      this.body.setScale(1);
    }
    if (this.busyTween) {
      this.busyTween.stop();
      this.stateIndicator.setScale(1);
    }
  }

  /**
   * Destroy the sprite and all components
   */
  destroy(): void {
    this.stopAnimations();
    this.sprite.destroy();
  }
}
