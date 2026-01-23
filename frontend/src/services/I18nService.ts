/**
 * i18n service using i18next
 */
import i18next from 'i18next';
import { config, SupportedLanguage } from '../config';
import en from '../i18n/en.json';
import ptBR from '../i18n/pt-BR.json';

class I18nServiceClass {
  private initialized = false;

  /**
   * Initialize i18next
   */
  async init(): Promise<void> {
    if (this.initialized) return;

    // Detect browser language
    const browserLang = navigator.language;
    const defaultLang = browserLang.startsWith('pt') ? 'pt-BR' : 'en';

    // Check localStorage for saved preference
    const savedLang = localStorage.getItem('aipub_language') as SupportedLanguage | null;
    const initialLang = savedLang || defaultLang;

    await i18next.init({
      lng: initialLang,
      fallbackLng: 'en',
      resources: {
        en: { translation: en },
        'pt-BR': { translation: ptBR },
      },
      interpolation: {
        escapeValue: false,
      },
    });

    this.initialized = true;

    if (config.debug) {
      console.log('🌍 i18n initialized with language:', initialLang);
    }
  }

  /**
   * Get translated text
   */
  t(key: string, options?: Record<string, unknown>): string {
    return i18next.t(key, options);
  }

  /**
   * Change language
   */
  async changeLanguage(lang: SupportedLanguage): Promise<void> {
    await i18next.changeLanguage(lang);
    localStorage.setItem('aipub_language', lang);

    if (config.debug) {
      console.log('🌍 Language changed to:', lang);
    }
  }

  /**
   * Get current language
   */
  get currentLanguage(): SupportedLanguage {
    return i18next.language as SupportedLanguage;
  }

  /**
   * Get all supported languages
   */
  get supportedLanguages(): readonly SupportedLanguage[] {
    return config.languages.supported;
  }
}

export const I18nService = new I18nServiceClass();
