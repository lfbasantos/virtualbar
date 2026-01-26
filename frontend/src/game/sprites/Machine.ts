/**
 * Machine sprite class for self-service machines
 */
import Phaser from 'phaser';
import { I18nService } from '../../services/I18nService';

export type MachineType = 'coffee' | 'beer' | 'tea';
export type MachineState = 'idle' | 'in-use';

export interface MachineConfig {
  id: string;
  machineType: MachineType;
  x: number;
  y: number;
}

export class Machine {
  public sprite: Phaser.GameObjects.Container;
  public id: string;
  public machineType: MachineType;
  public state: MachineState = 'idle';

  private scene: Phaser.Scene;
  private body: Phaser.GameObjects.Rectangle;
  private icon: Phaser.GameObjects.Text;
  private label: Phaser.GameObjects.Text;
  private useTween?: Phaser.Tweens.Tween;

  // Machine colors by type
  private static readonly COLORS: Record<MachineType, number> = {
    coffee: 0x6b4423, // Brown
    beer: 0xf4a460,   // Sandy brown (golden)
    tea: 0x228b22,    // Forest green
  };

  // Machine icons
  private static readonly ICONS: Record<MachineType, string> = {
    coffee: '☕',
    beer: '🍺',
    tea: '🍵',
  };

  constructor(scene: Phaser.Scene, config: MachineConfig) {
    this.scene = scene;
    this.id = config.id;
    this.machineType = config.machineType;

    // Create container at position
    this.sprite = scene.add.container(config.x, config.y);
    this.sprite.setDepth(5);

    // Create body
    const color = Machine.COLORS[this.machineType];
    this.body = scene.add.rectangle(0, 0, 48, 64, color);
    this.body.setStrokeStyle(2, 0x333333);

    // Create icon
    this.icon = scene.add
      .text(0, -8, Machine.ICONS[this.machineType], {
        fontSize: '24px',
      })
      .setOrigin(0.5);

    // Create label
    const labelKey = `machine.${this.machineType}`;
    const labelText = I18nService.t(labelKey) || this.machineType;
    this.label = scene.add
      .text(0, 40, labelText, {
        fontFamily: 'Arial',
        fontSize: '10px',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 2,
      })
      .setOrigin(0.5);

    // Add all to container
    this.sprite.add([this.body, this.icon, this.label]);

    // Make interactive for click detection
    this.body.setInteractive({ useHandCursor: true });
  }

  get x(): number {
    return this.sprite.x;
  }

  get y(): number {
    return this.sprite.y;
  }

  /**
   * Play use animation when machine is activated
   */
  playUseAnimation(onComplete?: () => void): void {
    if (this.state === 'in-use') return;

    this.state = 'in-use';

    // Stop any existing animation
    if (this.useTween) {
      this.useTween.stop();
    }

    // Shake animation
    this.useTween = this.scene.tweens.add({
      targets: this.sprite,
      x: this.sprite.x + 3,
      duration: 50,
      yoyo: true,
      repeat: 5,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        // Flash the icon
        this.scene.tweens.add({
          targets: this.icon,
          scale: 1.5,
          duration: 200,
          yoyo: true,
          ease: 'Back.easeOut',
          onComplete: () => {
            this.state = 'idle';
            onComplete?.();
          },
        });
      },
    });
  }

  /**
   * Show dispensing effect
   */
  showDispenseEffect(): void {
    // Create temporary dispensing text
    const dispenseText = this.scene.add
      .text(this.sprite.x, this.sprite.y - 50, '+1', {
        fontFamily: 'Arial',
        fontSize: '16px',
        color: '#00ff00',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 2,
      })
      .setOrigin(0.5)
      .setDepth(100);

    // Animate upward and fade
    this.scene.tweens.add({
      targets: dispenseText,
      y: dispenseText.y - 30,
      alpha: 0,
      duration: 800,
      ease: 'Cubic.easeOut',
      onComplete: () => dispenseText.destroy(),
    });
  }

  /**
   * Check if a point is within interaction range
   */
  isInRange(x: number, y: number, threshold: number = 50): boolean {
    const distance = Phaser.Math.Distance.Between(x, y, this.sprite.x, this.sprite.y);
    return distance <= threshold;
  }

  /**
   * Get machine display name
   */
  getDisplayName(): string {
    const labelKey = `machine.${this.machineType}`;
    return I18nService.t(labelKey) || this.machineType;
  }

  /**
   * Destroy the machine sprite
   */
  destroy(): void {
    if (this.useTween) {
      this.useTween.stop();
    }
    this.sprite.destroy();
  }
}
