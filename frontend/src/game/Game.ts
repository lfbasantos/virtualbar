/**
 * Main Phaser Game initialization
 */
import Phaser from 'phaser';
import { config } from '../config';
import { BootScene } from './scenes/BootScene';
import { WelcomeScene } from './scenes/WelcomeScene';
import { MainBarScene } from './scenes/MainBarScene';

export class Game extends Phaser.Game {
  constructor(containerId: string) {
    const gameConfig: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: containerId,
      width: config.game.width,
      height: config.game.height,
      backgroundColor: '#1a1a2e',
      physics: {
        default: 'arcade',
        arcade: {
          gravity: { x: 0, y: 0 },
          debug: config.debug,
        },
      },
      scene: [BootScene, WelcomeScene, MainBarScene],
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      render: {
        pixelArt: true,
        antialias: false,
      },
    };

    super(gameConfig);
  }
}
