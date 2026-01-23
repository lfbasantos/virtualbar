/**
 * Main Bar Scene - Primary game environment
 */
import Phaser from 'phaser';
import { User, Session } from '../../services/ApiService';
import { SocketService } from '../../services/SocketService';
import { I18nService } from '../../services/I18nService';
import { config } from '../../config';
import { Avatar } from '../sprites/Avatar';
import { SilasUI } from '../ui/SilasUI';
import { SpeechBubble } from '../ui/SpeechBubble';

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

// Silas zone configuration
const SILAS_ZONE = {
  x: 300,
  y: 100,
  width: 200,
  height: 100,
};

export class MainBarScene extends Phaser.Scene {
  private currentUser!: User;
  private session!: Session;
  private playerAvatar!: Avatar;
  private otherPlayers: Map<string, Avatar> = new Map();
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasdKeys!: { W: Phaser.Input.Keyboard.Key; A: Phaser.Input.Keyboard.Key; S: Phaser.Input.Keyboard.Key; D: Phaser.Input.Keyboard.Key };
  private eKey!: Phaser.Input.Keyboard.Key;
  private isConnected = false;

  // Movement throttling
  private lastMoveEmit = 0;
  private moveThrottleMs = 50;

  // Silas interaction
  private silasUI!: SilasUI;
  private silasZone!: Phaser.GameObjects.Zone;
  private isInSilasZone = false;
  private isInQueue = false;
  private isInConversation = false;
  private isBeingCalled = false;

  // Speech bubbles
  private speechBubbles: Map<string, SpeechBubble> = new Map();
  private chatInput!: HTMLInputElement;
  private isChatOpen = false;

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

    // Create Silas zone
    this.createSilasZone();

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

    // Create Silas UI
    this.silasUI = new SilasUI({
      scene: this,
      x: width / 2,
      y: height - 80,
    });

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

  private createSilasZone(): void {
    // Create visual indicator for Silas zone (debug)
    if (config.debug) {
      const zoneRect = this.add.rectangle(
        SILAS_ZONE.x + SILAS_ZONE.width / 2,
        SILAS_ZONE.y + SILAS_ZONE.height / 2,
        SILAS_ZONE.width,
        SILAS_ZONE.height,
        0xffd700,
        0.2
      );
      zoneRect.setStrokeStyle(2, 0xffd700, 0.5);
    }

    // Create physics zone for Silas interaction
    this.silasZone = this.add.zone(
      SILAS_ZONE.x + SILAS_ZONE.width / 2,
      SILAS_ZONE.y + SILAS_ZONE.height / 2,
      SILAS_ZONE.width,
      SILAS_ZONE.height
    );
    this.physics.world.enable(this.silasZone, Phaser.Physics.Arcade.STATIC_BODY);

    // Add Silas sprite (placeholder)
    const silas = this.add.rectangle(
      SILAS_ZONE.x + SILAS_ZONE.width / 2,
      SILAS_ZONE.y + 20,
      40,
      60,
      0x8b4513
    );
    silas.setStrokeStyle(2, 0x654321);

    // Silas name
    this.add.text(
      SILAS_ZONE.x + SILAS_ZONE.width / 2,
      SILAS_ZONE.y - 10,
      'Silas',
      {
        fontFamily: 'Arial',
        fontSize: '14px',
        color: '#ffd700',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 2,
      }
    ).setOrigin(0.5);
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

    // E key for interaction
    this.eKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.eKey.on('down', () => this.handleInteraction());

    // ESC key to close conversation or chat
    const escKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    escKey.on('down', () => {
      if (this.isChatOpen) {
        this.closeChatInput();
      } else {
        this.closeConversation();
      }
    });

    // T key to open chat
    const tKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.T);
    tKey.on('down', () => {
      if (!this.isChatOpen) {
        this.openChatInput();
      }
    });

    // ENTER key to send chat
    const enterKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    enterKey.on('down', () => {
      if (this.isChatOpen) {
        this.sendChatMessage();
      }
    });

    // Click-to-move
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.leftButtonDown() && !this.isChatOpen) {
        const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
        this.playerAvatar.moveToPosition(worldPoint.x, worldPoint.y);
      }
    });

    // Create chat input element
    this.createChatInput();
  }

  private createChatInput(): void {
    // Create HTML input element for chat
    this.chatInput = document.createElement('input');
    this.chatInput.type = 'text';
    this.chatInput.maxLength = 60;
    this.chatInput.placeholder = I18nService.t('chat.placeholder') || 'Type a message... (max 60)';
    this.chatInput.style.cssText = `
      position: fixed;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      width: 400px;
      padding: 12px 16px;
      font-size: 16px;
      font-family: Arial, sans-serif;
      border: 2px solid #ffd700;
      border-radius: 8px;
      background: rgba(26, 26, 46, 0.95);
      color: #ffffff;
      outline: none;
      display: none;
      z-index: 1000;
    `;
    
    // Prevent game input while typing
    this.chatInput.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') {
        this.sendChatMessage();
      } else if (e.key === 'Escape') {
        this.closeChatInput();
      }
    });

    document.body.appendChild(this.chatInput);
  }

  private openChatInput(): void {
    if (this.isChatOpen) return;
    
    this.isChatOpen = true;
    this.chatInput.style.display = 'block';
    this.chatInput.focus();
    
    // Disable game keyboard input
    this.input.keyboard!.enabled = false;
  }

  private closeChatInput(): void {
    if (!this.isChatOpen) return;
    
    this.isChatOpen = false;
    this.chatInput.style.display = 'none';
    this.chatInput.value = '';
    
    // Re-enable game keyboard input
    this.input.keyboard!.enabled = true;
  }

  private sendChatMessage(): void {
    const message = this.chatInput.value.trim();
    
    if (message && this.isConnected) {
      if (this.isInConversation) {
        // Send message to Silas
        SocketService.emit('silas:message', { message });
        // Show user's message in conversation panel
        this.silasUI.addMessage('You', message);
      } else {
        // Send as speech bubble
        SocketService.emit('bubble:send', { message });
      }
    }
    
    this.closeChatInput();
  }

  private closeConversation(): void {
    if (this.isInConversation) {
      SocketService.emit('silas:leave', {});
      this.isInConversation = false;
      this.silasUI.hideConversation();
      if (this.isInSilasZone) {
        this.silasUI.showPrompt();
      }
    }
  }

  private handleInteraction(): void {
    // If being called, accept the call
    if (this.isBeingCalled) {
      this.acceptSilasCall();
      return;
    }

    // Check if in Silas zone
    if (this.isInSilasZone && !this.isInConversation) {
      this.callSilas();
    }
  }

  private async acceptSilasCall(): Promise<void> {
    if (!this.isConnected || !this.isBeingCalled) return;

    SocketService.emit('silas:accept', {}, (response: { success: boolean; status?: string; error?: string }) => {
      if (response.success) {
        this.isBeingCalled = false;
        this.isInQueue = false;
        console.log('Accepted Silas call, conversation starting...');
      } else {
        console.error('Failed to accept Silas call:', response.error);
      }
    });
  }

  private async callSilas(): Promise<void> {
    if (!this.isConnected) return;

    SocketService.emit('silas:call', {}, (response: { success: boolean; status?: string; position?: number }) => {
      if (response.success) {
        if (response.status === 'conversation_started') {
          this.isInConversation = true;
          this.silasUI.hidePrompt();
          // TODO: Open conversation panel
          console.log('Conversation with Silas started!');
        } else if (response.status === 'queued') {
          this.isInQueue = true;
          console.log(`Added to queue at position ${response.position}`);
        }
      }
    });
  }

  private createHUD(): void {
    const { width, height } = this.cameras.main;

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

    // Chat hint
    const chatHint = this.add.text(width / 2, height - 60, 'Press T to chat', {
      fontFamily: 'Arial',
      fontSize: '12px',
      color: '#888888',
    }).setOrigin(0.5).setScrollFactor(0).setAlpha(0.7);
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

    // Speech bubble events
    this.setupBubbleListeners();

    // Silas events
    this.setupSilasListeners();
  }

  private setupBubbleListeners(): void {
    // Show speech bubble
    SocketService.on('bubble:show', (data: unknown) => {
      const { user_id, message, duration } = data as { 
        user_id: string; 
        message: string; 
        duration: number;
      };
      this.showSpeechBubble(user_id, message, duration);
    });

    // Bubble error
    SocketService.on('bubble:error', (data: unknown) => {
      const { message } = data as { code: string; message: string };
      console.warn('Bubble error:', message);
      // Could show a toast notification here
    });
  }

  private showSpeechBubble(userId: string, message: string, duration: number): void {
    // Remove existing bubble for this user
    const existingBubble = this.speechBubbles.get(userId);
    if (existingBubble) {
      existingBubble.destroy();
      this.speechBubbles.delete(userId);
    }

    // Find avatar position
    let x: number, y: number;
    
    if (userId === this.currentUser.id) {
      x = this.playerAvatar.sprite.x;
      y = this.playerAvatar.sprite.y - 50; // Above avatar
    } else {
      const otherAvatar = this.otherPlayers.get(userId);
      if (!otherAvatar) return;
      x = otherAvatar.sprite.x;
      y = otherAvatar.sprite.y - 50;
    }

    // Create new bubble
    const bubble = new SpeechBubble({
      scene: this,
      x,
      y,
      text: message,
      duration,
    });

    this.speechBubbles.set(userId, bubble);

    // Clean up when bubble is destroyed
    this.time.delayedCall(duration + 1500, () => {
      if (this.speechBubbles.get(userId) === bubble) {
        this.speechBubbles.delete(userId);
      }
    });
  }

  private setupSilasListeners(): void {
    // Queue joined
    SocketService.on('queue:joined', (data: unknown) => {
      const { position, has_priority } = data as { position: number; has_priority: boolean };
      this.isInQueue = true;
      this.silasUI.showQueuePosition(position, has_priority);
      this.silasUI.hidePrompt();
    });

    // Queue position update
    SocketService.on('queue:update', (data: unknown) => {
      const { position } = data as { position: number };
      if (this.isInQueue) {
        this.silasUI.updateQueuePosition(position);
      }
    });

    // Queue left
    SocketService.on('queue:left', () => {
      this.isInQueue = false;
      this.silasUI.hideQueue();
    });

    // Called to front
    SocketService.on('queue:called', (data: unknown) => {
      const { timeout_seconds } = data as { timeout_seconds: number };
      this.isBeingCalled = true;
      this.silasUI.showCalledNotification(timeout_seconds);
    });

    // Queue timeout - user didn't respond in time
    SocketService.on('queue:timeout', () => {
      this.isBeingCalled = false;
      this.isInQueue = false;
      this.silasUI.showTimeoutMessage();
    });

    // Silas shout when queue is too long
    SocketService.on('silas:shout', (data: unknown) => {
      const { message } = data as { message: string };
      this.silasUI.showSilasShout(message);
    });

    // Conversation started
    SocketService.on('silas:conversation_start', (data: unknown) => {
      const { personality } = data as { personality: string };
      this.isInConversation = true;
      this.isInQueue = false;
      this.silasUI.hideQueue();
      this.silasUI.hidePrompt();
      this.silasUI.showConversation(personality);
      console.log(`Silas conversation started with ${personality} personality`);
    });

    // Conversation ended
    SocketService.on('silas:conversation_end', () => {
      this.isInConversation = false;
      this.silasUI.hideConversation();
      if (this.isInSilasZone) {
        this.silasUI.showPrompt();
      }
    });

    // Silas message
    SocketService.on('silas:message', (data: unknown) => {
      const { body } = data as { body: string; is_typing: boolean };
      this.silasUI.addMessage('Silas', body);
      console.log(`Silas says: ${body}`);
    });

    // Silas typing
    SocketService.on('silas:typing', (data: unknown) => {
      const { is_typing } = data as { is_typing: boolean };
      this.silasUI.showTyping(is_typing);
      console.log(`Silas is typing: ${is_typing}`);
    });

    // Silas reactive comment (when user uses a machine)
    SocketService.on('silas:react', (data: unknown) => {
      const { message } = data as { message: string };
      // Show as a speech bubble above Silas (at Silas zone position)
      this.showSilasBubble(message);
    });
  }

  private showSilasBubble(message: string): void {
    // Remove existing Silas bubble
    const existingBubble = this.speechBubbles.get('silas');
    if (existingBubble) {
      existingBubble.destroy();
      this.speechBubbles.delete('silas');
    }

    // Create bubble at Silas position
    const bubble = new SpeechBubble({
      scene: this,
      x: SILAS_ZONE.x + SILAS_ZONE.width / 2,
      y: SILAS_ZONE.y + 20, // Above Silas sprite
      text: message,
      duration: 4000,
    });

    this.speechBubbles.set('silas', bubble);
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

    // Update speech bubbles positions
    this.updateSpeechBubbles();

    // Check Silas zone overlap
    this.checkSilasZone();
  }

  private updateSpeechBubbles(): void {
    // Update player's bubble position
    const playerBubble = this.speechBubbles.get(this.currentUser.id);
    if (playerBubble && playerBubble.isActive()) {
      playerBubble.setPosition(
        this.playerAvatar.sprite.x,
        this.playerAvatar.sprite.y - 50
      );
    }

    // Update other players' bubbles
    this.otherPlayers.forEach((avatar, otherPlayerId) => {
      const bubble = this.speechBubbles.get(otherPlayerId);
      if (bubble && bubble.isActive()) {
        bubble.setPosition(avatar.sprite.x, avatar.sprite.y - 50);
      }
    });
  }

  private checkSilasZone(): void {
    const playerX = this.playerAvatar.x;
    const playerY = this.playerAvatar.y;

    const inZone =
      playerX >= SILAS_ZONE.x &&
      playerX <= SILAS_ZONE.x + SILAS_ZONE.width &&
      playerY >= SILAS_ZONE.y &&
      playerY <= SILAS_ZONE.y + SILAS_ZONE.height;

    if (inZone && !this.isInSilasZone) {
      // Entered Silas zone
      this.isInSilasZone = true;
      if (!this.isInConversation && !this.isInQueue) {
        this.silasUI.showPrompt();
      }
    } else if (!inZone && this.isInSilasZone) {
      // Left Silas zone
      this.isInSilasZone = false;
      this.silasUI.hidePrompt();
    }
  }

  private getFScoreColorHex(score: number): string {
    if (score >= 70) return '#27ae60';
    if (score >= 30) return '#f39c12';
    return '#e74c3c';
  }

  shutdown(): void {
    SocketService.disconnect();
    this.silasUI?.destroy();
    this.otherPlayers.forEach((avatar) => avatar.destroy());
    this.otherPlayers.clear();
    
    // Clean up speech bubbles
    this.speechBubbles.forEach((bubble) => bubble.destroy());
    this.speechBubbles.clear();
    
    // Remove chat input from DOM
    if (this.chatInput && this.chatInput.parentNode) {
      this.chatInput.parentNode.removeChild(this.chatInput);
    }
  }
}
