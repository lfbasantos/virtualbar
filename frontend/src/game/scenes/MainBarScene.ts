/**
 * Main Bar Scene - Primary game environment
 */
import Phaser from 'phaser';
import { User, Session } from '../../services/ApiService';
import { SocketService } from '../../services/SocketService';
import { I18nService } from '../../services/I18nService';
import { config } from '../../config';
import { Avatar } from '../sprites/Avatar';

interface SceneData {
  user: User;
  session: Session;
}

interface PlayerData {
  user_id: string;
  name: string;
  f_score: number;
  position_x: number;
  position_y: number;
}

export class MainBarScene extends Phaser.Scene {
  private currentUser!: User;
  private session!: Session;
  private playerAvatar!: Avatar;
  private otherPlayers: Map<string, Avatar> = new Map();
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasdKeys!: { W: Phaser.Input.Keyboard.Key; A: Phaser.Input.Keyboard.Key; S: Phaser.Input.Keyboard.Key; D: Phaser.Input.Keyboard.Key };
  private isConnected = false;

  // Movement throttling
  private lastMoveEmit = 0;
  private moveThrottleMs = 50;

  constructor() {
    super({ key: 'MainBarScene' });
  }

  init(data: SceneData): void {
    this.currentUser = data.user;
    this.session = data.session;
  }

  create(): void {
    const { width, height } = this.cameras.main;

    // Create floor
    this.createFloor();

    // Create player avatar
    this.playerAvatar = new Avatar(
      this,
      this.session.position_x,
      this.session.position_y,
      {
        userId: this.currentUser.id,
        name: this.currentUser.name,
        fScore: this.currentUser.f_score,
        isPlayer: true,
      }
    );

    // Setup input
    this.setupInput();

    // Setup camera
    this.cameras.main.startFollow(this.playerAvatar.sprite, true, 0.1, 0.1);

    // Create HUD
    this.createHUD();

    // Connect to WebSocket
    this.connectWebSocket();

    // Create environment label
    this.add
      .text(width / 2, 30, I18nService.t('game.mainBar'), {
        fontFamily: 'Arial',
        fontSize: '24px',
        color: '#ffffff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setScrollFactor(0);
  }

  private createFloor(): void {
    const { width, height } = this.cameras.main;
    const tileSize = config.game.tileSize;

    // Create a simple floor grid
    for (let x = 0; x < width * 2; x += tileSize) {
      for (let y = 0; y < height * 2; y += tileSize) {
        const tile = this.add.image(x - width / 2, y - height / 2, 'floor_tile');
        tile.setOrigin(0);
      }
    }

    // Add counter (bar)
    for (let x = 200; x < 600; x += tileSize) {
      this.add.image(x, 100, 'counter_tile').setOrigin(0);
    }
  }

  private setupInput(): void {
    // Cursor keys (arrows)
    this.cursors = this.input.keyboard!.createCursorKeys();

    // WASD keys
    this.wasdKeys = {
      W: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    };

    // Click-to-move
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.leftButtonDown()) {
        const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
        this.playerAvatar.moveToPosition(worldPoint.x, worldPoint.y);
      }
    });
  }

  private createHUD(): void {
    const { width } = this.cameras.main;

    // F-Score display
    const fscoreContainer = this.add.container(width - 100, 30).setScrollFactor(0);

    const fscoreBg = this.add.rectangle(0, 0, 80, 40, 0x000000, 0.5);
    const fscoreLabel = this.add
      .text(0, -8, 'F-Score', {
        fontFamily: 'Arial',
        fontSize: '10px',
        color: '#888888',
      })
      .setOrigin(0.5);
    const fscoreValue = this.add
      .text(0, 8, this.currentUser.f_score.toString(), {
        fontFamily: 'Arial',
        fontSize: '18px',
        color: this.getFScoreColorHex(this.currentUser.f_score),
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    fscoreContainer.add([fscoreBg, fscoreLabel, fscoreValue]);
  }

  private async connectWebSocket(): Promise<void> {
    try {
      await SocketService.connect();

      // Authenticate
      const success = await SocketService.authenticate(this.session.id);
      if (!success) {
        console.error('WebSocket authentication failed');
        return;
      }

      this.isConnected = true;

      // Setup event listeners
      this.setupSocketListeners();
    } catch (error) {
      console.error('WebSocket connection failed:', error);
    }
  }

  private setupSocketListeners(): void {
    // Player joined
    SocketService.on('player:join', (data: unknown) => {
      const player = data as PlayerData;
      if (player.user_id !== this.currentUser.id) {
        this.addOtherPlayer(player);
      }
    });

    // Players list (on connect)
    SocketService.on('players:list', (data: unknown) => {
      const { players } = data as { players: PlayerData[] };
      players.forEach((player) => {
        if (player.user_id !== this.currentUser.id) {
          this.addOtherPlayer(player);
        }
      });
    });

    // Player left
    SocketService.on('player:leave', (data: unknown) => {
      const { user_id } = data as { user_id: string };
      this.removeOtherPlayer(user_id);
    });

    // Player moved
    SocketService.on('player:move', (data: unknown) => {
      const move = data as PlayerData & { direction: string };
      this.updateOtherPlayerPosition(move);
    });
  }

  private addOtherPlayer(player: PlayerData): void {
    if (this.otherPlayers.has(player.user_id)) return;

    const avatar = new Avatar(this, player.position_x, player.position_y, {
      userId: player.user_id,
      name: player.name,
      fScore: player.f_score,
      isPlayer: false,
    });

    this.otherPlayers.set(player.user_id, avatar);
  }

  private removeOtherPlayer(userId: string): void {
    const avatar = this.otherPlayers.get(userId);
    if (avatar) {
      avatar.destroy();
      this.otherPlayers.delete(userId);
    }
  }

  private updateOtherPlayerPosition(data: PlayerData & { direction: string }): void {
    const avatar = this.otherPlayers.get(data.user_id);
    if (avatar) {
      avatar.setPosition(data.position_x, data.position_y);
    }
  }

  update(time: number, delta: number): void {
    if (!this.playerAvatar) return;

    // Handle keyboard movement
    const speed = config.game.avatarSpeed;
    let vx = 0;
    let vy = 0;
    let direction = '';

    if (this.cursors.left.isDown || this.wasdKeys.A.isDown) {
      vx = -speed;
      direction = 'left';
    } else if (this.cursors.right.isDown || this.wasdKeys.D.isDown) {
      vx = speed;
      direction = 'right';
    }

    if (this.cursors.up.isDown || this.wasdKeys.W.isDown) {
      vy = -speed;
      direction = direction ? direction + '-up' : 'up';
    } else if (this.cursors.down.isDown || this.wasdKeys.S.isDown) {
      vy = speed;
      direction = direction ? direction + '-down' : 'down';
    }

    // Apply movement
    if (vx !== 0 || vy !== 0) {
      this.playerAvatar.setVelocity(vx, vy);
      this.playerAvatar.cancelPathfinding();

      // Emit movement (throttled)
      if (this.isConnected && time - this.lastMoveEmit > this.moveThrottleMs) {
        SocketService.emit('move:keyboard', {
          position_x: this.playerAvatar.x,
          position_y: this.playerAvatar.y,
          direction,
        });
        this.lastMoveEmit = time;
      }
    } else if (!this.playerAvatar.isPathfinding) {
      this.playerAvatar.setVelocity(0, 0);
    }

    // Update pathfinding movement
    this.playerAvatar.updatePathfinding(delta);

    // Update avatar (sync name label position)
    this.playerAvatar.update();

    // Update other players
    this.otherPlayers.forEach((avatar) => avatar.update());
  }

  private getFScoreColorHex(score: number): string {
    if (score >= 70) return '#27ae60';
    if (score >= 30) return '#f39c12';
    return '#e74c3c';
  }

  shutdown(): void {
    SocketService.disconnect();
    this.otherPlayers.forEach((avatar) => avatar.destroy());
    this.otherPlayers.clear();
  }
}
