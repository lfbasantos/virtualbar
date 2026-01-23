/**
 * Welcome Scene - Character selection and language choice
 */
import Phaser from 'phaser';
import { ApiService, User } from '../../services/ApiService';
import { I18nService } from '../../services/I18nService';
import { SupportedLanguage } from '../../config';

interface CharacterCard {
  container: Phaser.GameObjects.Container;
  user: User;
}

export class WelcomeScene extends Phaser.Scene {
  private users: User[] = [];
  private selectedUser: User | null = null;
  private characterCards: CharacterCard[] = [];
  private enterButton!: Phaser.GameObjects.Container;
  private languageButtons: Phaser.GameObjects.Container[] = [];

  constructor() {
    super({ key: 'WelcomeScene' });
  }

  async create(): Promise<void> {
    const { width, height } = this.cameras.main;

    // Background
    this.add.rectangle(width / 2, height / 2, width, height, 0x1a1a2e);

    // Title
    this.add
      .text(width / 2, 60, I18nService.t('welcome.title'), {
        fontFamily: 'Arial',
        fontSize: '42px',
        color: '#ffffff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    // Subtitle
    this.add
      .text(width / 2, 110, I18nService.t('welcome.subtitle'), {
        fontFamily: 'Arial',
        fontSize: '18px',
        color: '#aaaaaa',
      })
      .setOrigin(0.5);

    // Language selector
    this.createLanguageSelector(width - 150, 40);

    // Load users
    try {
      this.users = await ApiService.getUsers();
      this.createCharacterCards();
    } catch (error) {
      console.error('Failed to load users:', error);
      this.showError(I18nService.t('errors.connectionFailed'));
    }

    // Enter button
    this.createEnterButton();
  }

  private createLanguageSelector(x: number, y: number): void {
    const languages: { code: SupportedLanguage; label: string }[] = [
      { code: 'en', label: 'EN' },
      { code: 'pt-BR', label: 'PT' },
    ];

    languages.forEach((lang, index) => {
      const isSelected = I18nService.currentLanguage === lang.code;
      const button = this.createLanguageButton(
        x + index * 60,
        y,
        lang.label,
        lang.code,
        isSelected
      );
      this.languageButtons.push(button);
    });
  }

  private createLanguageButton(
    x: number,
    y: number,
    label: string,
    code: SupportedLanguage,
    isSelected: boolean
  ): Phaser.GameObjects.Container {
    const container = this.add.container(x, y);

    const bg = this.add
      .rectangle(0, 0, 50, 30, isSelected ? 0x4a90d9 : 0x333333)
      .setStrokeStyle(2, isSelected ? 0x6bb5ff : 0x555555);

    const text = this.add
      .text(0, 0, label, {
        fontFamily: 'Arial',
        fontSize: '14px',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    container.add([bg, text]);
    container.setSize(50, 30);
    container.setInteractive({ useHandCursor: true });

    container.on('pointerdown', async () => {
      await I18nService.changeLanguage(code);
      this.scene.restart();
    });

    container.on('pointerover', () => {
      bg.setFillStyle(0x5a5a5a);
    });

    container.on('pointerout', () => {
      bg.setFillStyle(isSelected ? 0x4a90d9 : 0x333333);
    });

    return container;
  }

  private createCharacterCards(): void {
    const { width, height } = this.cameras.main;
    const startX = width / 2 - ((this.users.length - 1) * 180) / 2;
    const y = height / 2 - 30;

    this.users.forEach((user, index) => {
      const card = this.createCharacterCard(startX + index * 180, y, user);
      this.characterCards.push(card);
    });
  }

  private createCharacterCard(x: number, y: number, user: User): CharacterCard {
    const container = this.add.container(x, y);

    // Card background
    const bg = this.add
      .rectangle(0, 0, 150, 200, 0x2d2d44)
      .setStrokeStyle(3, 0x444466);

    // Avatar
    const avatarColor = this.getFScoreColor(user.f_score);
    const avatar = this.add.circle(0, -50, 35, avatarColor);

    // Name
    const name = this.add
      .text(0, 10, user.name, {
        fontFamily: 'Arial',
        fontSize: '20px',
        color: '#ffffff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    // F-Score
    const fscoreLabel = this.add
      .text(0, 40, I18nService.t('welcome.fscore'), {
        fontFamily: 'Arial',
        fontSize: '12px',
        color: '#888888',
      })
      .setOrigin(0.5);

    const fscoreValue = this.add
      .text(0, 60, user.f_score.toString(), {
        fontFamily: 'Arial',
        fontSize: '24px',
        color: this.getFScoreColorHex(user.f_score),
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    // VIP badge if applicable
    let vipBadge: Phaser.GameObjects.Text | null = null;
    if (user.has_vip_access) {
      vipBadge = this.add
        .text(50, -85, '⭐', {
          fontSize: '20px',
        })
        .setOrigin(0.5);
    }

    // Add elements in consistent order: bg first
    container.add([bg, avatar, name, fscoreLabel, fscoreValue]);
    if (vipBadge) {
      container.add(vipBadge);
    }
    container.setSize(150, 200);
    container.setInteractive({ useHandCursor: true });

    // Click handler
    container.on('pointerdown', () => {
      this.selectCharacter(user, container, bg);
    });

    // Hover effects
    container.on('pointerover', () => {
      container.setScale(1.05);
    });

    container.on('pointerout', () => {
      container.setScale(1);
    });

    return { container, user };
  }

  private selectCharacter(
    user: User,
    _container: Phaser.GameObjects.Container,
    bg: Phaser.GameObjects.Rectangle
  ): void {
    // Deselect previous
    this.characterCards.forEach((card) => {
      const cardBg = card.container.getAt(0) as Phaser.GameObjects.Rectangle;
      cardBg.setStrokeStyle(3, 0x444466);
    });

    // Select new
    this.selectedUser = user;
    bg.setStrokeStyle(4, 0x4a90d9);

    // Enable enter button
    this.updateEnterButton(true);
  }

  private createEnterButton(): void {
    const { width, height } = this.cameras.main;

    this.enterButton = this.add.container(width / 2, height - 100);

    const bg = this.add.rectangle(0, 0, 200, 50, 0x333333).setStrokeStyle(2, 0x555555);

    const text = this.add
      .text(0, 0, I18nService.t('welcome.enter'), {
        fontFamily: 'Arial',
        fontSize: '18px',
        color: '#666666',
      })
      .setOrigin(0.5);

    this.enterButton.add([bg, text]);
    this.enterButton.setSize(200, 50);
    this.enterButton.setData('enabled', false);
  }

  private updateEnterButton(enabled: boolean): void {
    const bg = this.enterButton.getAt(0) as Phaser.GameObjects.Rectangle;
    const text = this.enterButton.getAt(1) as Phaser.GameObjects.Text;

    if (enabled) {
      bg.setFillStyle(0x4a90d9);
      bg.setStrokeStyle(2, 0x6bb5ff);
      text.setColor('#ffffff');

      this.enterButton.setInteractive({ useHandCursor: true });
      this.enterButton.setData('enabled', true);

      this.enterButton.on('pointerdown', () => this.enterBar());
      this.enterButton.on('pointerover', () => bg.setFillStyle(0x5aa0e9));
      this.enterButton.on('pointerout', () => bg.setFillStyle(0x4a90d9));
    } else {
      bg.setFillStyle(0x333333);
      bg.setStrokeStyle(2, 0x555555);
      text.setColor('#666666');
      this.enterButton.disableInteractive();
      this.enterButton.setData('enabled', false);
    }
  }

  private async enterBar(): Promise<void> {
    if (!this.selectedUser) return;

    try {
      // Select user and create session
      const response = await ApiService.selectUser(
        this.selectedUser.id,
        I18nService.currentLanguage
      );

      // Store session data
      sessionStorage.setItem('aipub_session', JSON.stringify(response.session));
      sessionStorage.setItem('aipub_user', JSON.stringify(response.user));

      // Transition to MainBar
      this.scene.start('MainBarScene', {
        user: response.user,
        session: response.session,
      });
    } catch (error) {
      console.error('Failed to enter bar:', error);
      this.showError(I18nService.t('errors.genericError'));
    }
  }

  private getFScoreColor(score: number): number {
    if (score >= 70) return 0x27ae60; // Green
    if (score >= 30) return 0xf39c12; // Yellow
    return 0xe74c3c; // Red
  }

  private getFScoreColorHex(score: number): string {
    if (score >= 70) return '#27ae60';
    if (score >= 30) return '#f39c12';
    return '#e74c3c';
  }

  private showError(message: string): void {
    const { width, height } = this.cameras.main;
    const errorText = this.add
      .text(width / 2, height - 50, message, {
        fontFamily: 'Arial',
        fontSize: '16px',
        color: '#e74c3c',
      })
      .setOrigin(0.5);

    this.time.delayedCall(3000, () => {
      errorText.destroy();
    });
  }
}
