// i18n.js - Internationalization module for TypeRead

export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'ar', name: 'العربية', rtl: true },
  { code: 'fr', name: 'Français' }
];

let currentLanguage = 'en';
let translations = {};
const subscribers = [];

/**
 * Load translations for the specified language
 * @param {string} lang - Language code (e.g., 'en', 'ar', 'fr')
 */
export async function loadLanguage(lang) {
  if (!SUPPORTED_LANGUAGES.some(l => l.code === lang)) {
    console.warn(`Language '${lang}' is not supported. Falling back to 'en'.`);
    lang = 'en';
  }

  try {
    const response = await fetch(`/i18n/${lang}.json`);
    if (!response.ok) {
      throw new Error(`Failed to load translations for ${lang}`);
    }
    const data = await response.json();
    translations[lang] = data;
    currentLanguage = lang;
    
    // Update document direction based on language
    const dir = SUPPORTED_LANGUAGES.find(l => l.code === lang)?.rtl ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    
    // Notify subscribers
    notifySubscribers();
    return true;
  } catch (error) {
    console.error('Error loading translations:', error);
    // If the requested language fails, try falling back to English
    if (lang !== 'en') {
      return loadLanguage('en');
    }
    return false;
  }
}

/**
 * Get translation for a key with optional replacements
 * @param {string} key - Translation key
 * @param {Object} [replacements] - Key-value pairs for dynamic content
 * @returns {string} Translated string
 */
export function t(key, replacements = {}) {
  // Get the translation for the current language, or fall back to English
  let translation = translations[currentLanguage]?.[key] || 
                   translations['en']?.[key] || 
                   key;

  // Replace placeholders with provided values
  Object.entries(replacements).forEach(([placeholder, value]) => {
    translation = translation.replace(`{${placeholder}}`, value);
  });

  return translation;
}

/**
 * Get the current language code
 * @returns {string} Current language code
 */
export function getCurrentLanguage() {
  return currentLanguage;
}

/**
 * Subscribe to language changes
 * @param {Function} callback - Function to call when language changes
 * @returns {Function} Unsubscribe function
 */
export function subscribe(callback) {
  subscribers.push(callback);
  return () => {
    const index = subscribers.indexOf(callback);
    if (index > -1) {
      subscribers.splice(index, 1);
    }
  };
}

// Notify all subscribers of language changes
function notifySubscribers() {
  subscribers.forEach(callback => callback(currentLanguage));
}

// Initialize with browser language or default to English
export async function init() {
  // Get browser language (first 2 chars, e.g., 'en' from 'en-US')
  const browserLang = (navigator.language || 'en').substring(0, 2);
  await loadLanguage(browserLang);
  
  // Set up language selector if it exists
  const langSelector = document.getElementById('language-selector');
  if (langSelector) {
    // Populate language selector
    SUPPORTED_LANGUAGES.forEach(({ code, name }) => {
      const option = document.createElement('option');
      option.value = code;
      option.textContent = name;
      if (code === currentLanguage) {
        option.selected = true;
      }
      langSelector.appendChild(option);
    });
    
    // Handle language change
    langSelector.addEventListener('change', (e) => {
      loadLanguage(e.target.value);
    });
  }
}

// Initialize when the DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

// Apply translations to elements with data-i18n attribute
subscribe(() => {
  document.querySelectorAll('[data-i18n]').forEach(element => {
    const key = element.getAttribute('data-i18n');
    const replacements = {};
    
    // Get any data attributes for replacements
    Array.from(element.attributes).forEach(attr => {
      if (attr.name.startsWith('data-i18n-')) {
        const placeholder = attr.name.replace('data-i18n-', '');
        replacements[placeholder] = attr.value;
      }
    });
    
    element.textContent = t(key, replacements);
  });
  
  // Update title and other meta tags
  document.title = t('app.title');
});
