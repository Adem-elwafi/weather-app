import { initI18n, setLanguage, t, getCurrentLanguage } from '../public/scripts/i18n.js';

describe('i18n', () => {
  // Mock fetch for translations
  global.fetch = jest.fn();
  
  const mockTranslations = {
    en: {
      'app.title': 'TypeRead',
      'button.start': 'Start',
      'button.cancel': 'Cancel',
      'welcome': 'Welcome, {name}!'  // Test with parameter
    },
    fr: {
      'app.title': 'TypeRead',
      'button.start': 'Commencer',
      'button.cancel': 'Annuler',
      'welcome': 'Bienvenue, {name}!';
    },
    ar: {
      'app.title': 'تايب ريد',
      'button.start': 'ابدأ',
      'button.cancel': 'إلغاء',
      'welcome': 'أهلاً بك، {name}!';
    }
  };

  beforeEach(() => {
    // Reset mocks and clear any stored translations
    fetch.mockClear();
    localStorage.clear();
    
    // Mock fetch responses
    fetch.mockImplementation((url) => {
      const lang = url.includes('en.json') ? 'en' : 
                  url.includes('fr.json') ? 'fr' : 'ar';
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve(mockTranslations[lang])
      });
    });
  });

  test('should initialize with default language', async () => {
    await initI18n();
    expect(fetch).toHaveBeenCalledWith('/i18n/en.json');
    expect(getCurrentLanguage()).toBe('en');
  });

  test('should load translations for a specific language', async () => {
    await setLanguage('fr');
    expect(fetch).toHaveBeenCalledWith('/i18n/fr.json');
    expect(getCurrentLanguage()).toBe('fr');
    
    // Verify translations are applied
    expect(t('button.start')).toBe('Commencer');
    expect(t('button.cancel')).toBe('Annuler');
  });

  test('should handle RTL languages', async () => {
    await setLanguage('ar');
    expect(document.documentElement.getAttribute('dir')).toBe('rtl');
    expect(document.documentElement.getAttribute('lang')).toBe('ar');
  });

  test('should fall back to English for missing translations', async () => {
    await setLanguage('fr');
    // 'nonexistent.key' doesn't exist in any translation file
    expect(t('nonexistent.key')).toBe('nonexistent.key');
    expect(t('nonexistent.key', 'Default value')).toBe('Default value');
  });

  test('should handle string interpolation', async () => {
    await setLanguage('en');
    expect(t('welcome', { name: 'John' })).toBe('Welcome, John!');
    
    await setLanguage('ar');
    expect(t('welcome', { name: 'أحمد' })).toBe('أهلاً بك، أحمد!');
  });

  test('should persist language preference', async () => {
    await setLanguage('fr');
    expect(localStorage.setItem).toHaveBeenCalledWith('typeread-language', 'fr');
    
    // Simulate page reload
    localStorage.getItem.mockReturnValueOnce('fr');
    await initI18n();
    expect(getCurrentLanguage()).toBe('fr');
  });

  test('should handle missing translation files', async () => {
    fetch.mockImplementationOnce(() => Promise.reject(new Error('Network error')));
    
    // Should not throw, should fall back to English
    await expect(setLanguage('es')).resolves.not.toThrow();
    expect(getCurrentLanguage()).toBe('en');
  });

  test('should update the DOM when language changes', async () => {
    // Set up a test element with i18n attribute
    document.body.innerHTML = `
      <h1 data-i18n="app.title">TypeRead</h1>
      <button data-i18n="button.start">Start</button>
    `;
    
    await setLanguage('fr');
    
    // Check that elements were updated
    expect(document.querySelector('h1').textContent).toBe('TypeRead');
    expect(document.querySelector('button').textContent).toBe('Commencer');
  });
});
