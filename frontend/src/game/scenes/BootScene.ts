/**
 * Boot Scene - Loads all game assets
 */
import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload(): void {
    // Create loading bar
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    const progressBar = this.add.graphics();
    const progressBox = this.add.graphics();
    progressBox.fillStyle(0x222222, 0.8);
    progressBox.fillRect(width / 2 - 160, height / 2 - 25, 320, 50);

    const loadingText = this.add.text(width / 2, height / 2 - 50, 'Loading...', {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#ffffff',
    });
    loadingText.setOrigin(0.5, 0.5);

    const percentText = this.add.text(width / 2, height / 2, '0%', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffffff',
    });
    percentText.setOrigin(0.5, 0.5);

    // Progress event
    this.load.on('progress', (value: number) => {
      percentText.setText(`${Math.round(value * 100)}%`);
      progressBar.clear();
      progressBar.fillStyle(0x00ff00, 1);
      progressBar.fillRect(width / 2 - 150, height / 2 - 15, 300 * value, 30);
    });

    // Complete event
    this.load.on('complete', () => {
      progressBar.destroy();
      progressBox.destroy();
      loadingText.destroy();
      percentText.destroy();
    });

    // Load placeholder assets (will be replaced with actual assets)
    this.createPlaceholderAssets();
  }

  create(): void {
    // Emit ready event
    this.game.events.emit('ready');

    // Transition to welcome scene
    this.scene.start('WelcomeScene');
  }

  private createPlaceholderAssets(): void {
    // Create placeholder avatar sprite
    const avatarGraphics = this.make.graphics({ x: 0, y: 0 });
    avatarGraphics.fillStyle(0x4a90d9, 1);
    avatarGraphics.fillCircle(16, 16, 16);
    avatarGraphics.generateTexture('avatar', 32, 32);
    avatarGraphics.destroy();

    // Create placeholder Silas sprite
    const silasGraphics = this.make.graphics({ x: 0, y: 0 });
    silasGraphics.fillStyle(0x9b59b6, 1);
    silasGraphics.fillCircle(16, 16, 16);
    silasGraphics.generateTexture('silas', 32, 32);
    silasGraphics.destroy();

    // Create placeholder machine sprite
    const machineGraphics = this.make.graphics({ x: 0, y: 0 });
    machineGraphics.fillStyle(0x7f8c8d, 1);
    machineGraphics.fillRect(0, 0, 32, 48);
    machineGraphics.generateTexture('machine', 32, 48);
    machineGraphics.destroy();

    // Create placeholder tile for tilemap
    const tileGraphics = this.make.graphics({ x: 0, y: 0 });
    tileGraphics.fillStyle(0x2c3e50, 1);
    tileGraphics.fillRect(0, 0, 32, 32);
    tileGraphics.lineStyle(1, 0x34495e, 0.5);
    tileGraphics.strokeRect(0, 0, 32, 32);
    tileGraphics.generateTexture('floor_tile', 32, 32);
    tileGraphics.destroy();

    // Create wall tile
    const wallGraphics = this.make.graphics({ x: 0, y: 0 });
    wallGraphics.fillStyle(0x5d4e37, 1);
    wallGraphics.fillRect(0, 0, 32, 32);
    wallGraphics.generateTexture('wall_tile', 32, 32);
    wallGraphics.destroy();

    // Create counter tile
    const counterGraphics = this.make.graphics({ x: 0, y: 0 });
    counterGraphics.fillStyle(0x8b4513, 1);
    counterGraphics.fillRect(0, 0, 32, 32);
    counterGraphics.generateTexture('counter_tile', 32, 32);
    counterGraphics.destroy();
  }
}
