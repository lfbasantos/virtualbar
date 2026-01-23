/**
 * Language Selector UI Component
 */
import Phaser from 'phaser';
import { I18nService } from '../../services/I18nService';
import { SupportedLanguage } from '../../config';

export interface LanguageSelectorConfig {
  x: number;
  y: number;
  scene: Phaser.Scene;
  onChange?: (language: SupportedLanguage) => void;
}

export class LanguageSelector {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container;
  private buttons: Map<SupportedLanguage, Phaser.GameObjects.Container> = new Map();
  private onChange?: (language: SupportedLanguage) => void;

  constructor(config: LanguageSelectorConfig) {
    this.scene = config.scene;
    this.onChange = config.onChange;
    this.container = this.scene.add.container(config.x, config.y);
    this.createButtons();
  }

  private createButtons(): void {
    const languages: { code: SupportedLanguage; label: string; flag: string }[] = [
      { code: 'en', label: 'EN', flag: '🇬🇧' },
      { code: 'pt-BR', label: 'PT', flag: '🇧🇷' },
    ];

    languages.forEach((lang, index) => {
      const button = this.createButton(index * 70, 0, lang.label, lang.flag, lang.code);
      this.buttons.set(lang.code, button);
      this.container.add(button);
    });

    this.updateSelection();
  }

  private createButton(
    x: number,
    y: number,
    label: string,
    flag: string,
    code: SupportedLanguage
  ): Phaser.GameObjects.Container {
    const container = this.scene.add.container(x, y);

    const bg = this.scene.add
      .rectangle(0, 0, 60, 35, 0x333333)
      .setStrokeStyle(2, 0x555555);

    const flagText = this.scene.add
      .text(-12, 0, flag, {
        fontSize: '16px',
      })
      .setOrigin(0.5);

    const labelText = this.scene.add
      .text(15, 0, label, {
        fontFamily: 'Arial',
        fontSize: '12px',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    container.add([bg, flagText, labelText]);
    container.setSize(60, 35);
    container.setInteractive({ useHandCursor: true });

    container.on('pointerdown', async () => {
      await this.selectLanguage(code);
    });

    container.on('pointerover', () => {
      if (I18nService.currentLanguage !== code) {
        bg.setFillStyle(0x444444);
      }
    });

    container.on('pointerout', () => {
      this.updateButtonStyle(code, bg);
    });

    // Store reference to background for updates
    container.setData('bg', bg);

    return container;
  }

  private async selectLanguage(code: SupportedLanguage): Promise<void> {
    if (I18nService.currentLanguage === code) return;

    await I18nService.changeLanguage(code);
    this.updateSelection();

    if (this.onChange) {
      this.onChange(code);
    }
  }

  private updateSelection(): void {
    this.buttons.forEach((button, code) => {
      const bg = button.getData('bg') as Phaser.GameObjects.Rectangle;
      this.updateButtonStyle(code, bg);
    });
  }

  private updateButtonStyle(code: SupportedLanguage, bg: Phaser.GameObjects.Rectangle): void {
    const isSelected = I18nService.currentLanguage === code;
    bg.setFillStyle(isSelected ? 0x4a90d9 : 0x333333);
    bg.setStrokeStyle(2, isSelected ? 0x6bb5ff : 0x555555);
  }

  destroy(): void {
    this.container.destroy();
  }

  get x(): number {
    return this.container.x;
  }

  set x(value: number) {
    this.container.x = value;
  }

  get y(): number {
    return this.container.y;
  }

  set y(value: number) {
    this.container.y = value;
  }
}
