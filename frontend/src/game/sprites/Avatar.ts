/**
 * Avatar sprite class for player and NPC representation
 */
import Phaser from 'phaser';
import { config } from '../../config';

export interface AvatarConfig {
  userId: string;
  name: string;
  fScore: number;
  isPlayer: boolean;
}

export class Avatar {
  public sprite: Phaser.Physics.Arcade.Sprite;
  public userId: string;
  public name: string;
  public fScore: number;
  public isPlayer: boolean;

  private scene: Phaser.Scene;
  private nameLabel: Phaser.GameObjects.Text;
  private fScoreIndicator: Phaser.GameObjects.Arc;
  private container: Phaser.GameObjects.Container;

  // Pathfinding
  private path: Phaser.Math.Vector2[] = [];
  private pathIndex = 0;
  private _isPathfinding = false;
  private targetPosition: Phaser.Math.Vector2 | null = null;

  constructor(scene: Phaser.Scene, x: number, y: number, config: AvatarConfig) {
    this.scene = scene;
    this.userId = config.userId;
    this.name = config.name;
    this.fScore = config.fScore;
    this.isPlayer = config.isPlayer;

    // Create sprite
    this.sprite = scene.physics.add.sprite(x, y, 'avatar');
    this.sprite.setCollideWorldBounds(true);
    this.sprite.setDepth(10);

    // Create container for labels
    this.container = scene.add.container(x, y - 30);
    this.container.setDepth(11);

    // F-Score color indicator
    const fScoreColor = this.getFScoreColor();
    this.fScoreIndicator = scene.add.circle(0, -25, 5, fScoreColor);

    // Name label
    this.nameLabel = scene.add
      .text(0, -10, this.name, {
        fontFamily: 'Arial',
        fontSize: '12px',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 2,
      })
      .setOrigin(0.5);

    this.container.add([this.fScoreIndicator, this.nameLabel]);

    // Apply tint for player
    if (this.isPlayer) {
      this.sprite.setTint(0x4a90d9);
    }
  }

  get x(): number {
    return this.sprite.x;
  }

  get y(): number {
    return this.sprite.y;
  }

  get isPathfinding(): boolean {
    return this._isPathfinding;
  }

  setPosition(x: number, y: number): void {
    this.sprite.setPosition(x, y);
    this.container.setPosition(x, y - 30);
  }

  setVelocity(vx: number, vy: number): void {
    this.sprite.setVelocity(vx, vy);
  }

  update(): void {
    // Sync container with sprite
    this.container.setPosition(this.sprite.x, this.sprite.y - 30);
  }

  moveToPosition(targetX: number, targetY: number): void {
    // Simple direct movement (pathfinding will be implemented with EasyStar.js)
    this.targetPosition = new Phaser.Math.Vector2(targetX, targetY);
    this._isPathfinding = true;
    this.path = [this.targetPosition];
    this.pathIndex = 0;
  }

  updatePathfinding(delta: number): void {
    if (!this._isPathfinding || !this.targetPosition) {
      return;
    }

    const speed = config.game.avatarSpeed;
    const distance = Phaser.Math.Distance.Between(
      this.sprite.x,
      this.sprite.y,
      this.targetPosition.x,
      this.targetPosition.y
    );

    if (distance < 5) {
      this.setVelocity(0, 0);
      this._isPathfinding = false;
      this.targetPosition = null;
      return;
    }

    const angle = Phaser.Math.Angle.Between(
      this.sprite.x,
      this.sprite.y,
      this.targetPosition.x,
      this.targetPosition.y
    );

    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed;

    this.setVelocity(vx, vy);

    // Sync container
    this.update();
  }

  cancelPathfinding(): void {
    this._isPathfinding = false;
    this.targetPosition = null;
    this.path = [];
    this.pathIndex = 0;
  }

  updateFScore(newScore: number): void {
    this.fScore = newScore;
    const color = this.getFScoreColor();
    this.fScoreIndicator.setFillStyle(color);
  }

  /**
   * Show item in hand temporarily after machine use
   */
  showItemInHand(itemType: string, duration: number = 3000): void {
    // Item icons
    const icons: Record<string, string> = {
      coffee: '☕',
      beer: '🍺',
      tea: '🍵',
    };

    const icon = icons[itemType] || '🥤';

    // Create item text next to avatar
    const itemDisplay = this.scene.add
      .text(this.sprite.x + 20, this.sprite.y - 10, icon, {
        fontSize: '20px',
      })
      .setDepth(15);

    // Pop-in animation
    itemDisplay.setScale(0);
    this.scene.tweens.add({
      targets: itemDisplay,
      scale: 1,
      duration: 200,
      ease: 'Back.easeOut',
    });

    // Fade out after duration
    this.scene.time.delayedCall(duration, () => {
      this.scene.tweens.add({
        targets: itemDisplay,
        alpha: 0,
        scale: 0.5,
        duration: 300,
        onComplete: () => itemDisplay.destroy(),
      });
    });
  }

  private getFScoreColor(): number {
    if (this.fScore >= 70) return 0x27ae60; // Green
    if (this.fScore >= 30) return 0xf39c12; // Yellow
    return 0xe74c3c; // Red
  }

  getPlayerName(): string {
    return this.name;
  }

  getFScore(): number {
    return this.fScore;
  }

  destroy(): void {
    this.sprite.destroy();
    this.container.destroy();
  }
}
