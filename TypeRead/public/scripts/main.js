// main.js - Entry point for TypeRead application

// Import required modules
import { initI18n, setLanguage, t } from './i18n.js';
import TypeReadUI from './ui.js';
import storage from './storageService.js';

// Initialize the application when the DOM is fully loaded
document.addEventListener('DOMContentLoaded', async () => {
  try {
    // Initialize internationalization
    await initI18n();
    
    // Load saved language or use browser language
    const savedLanguage = await storage.settings.get('language');
    const browserLanguage = navigator.language.split('-')[0];
    const defaultLanguage = ['en', 'fr', 'ar'].includes(browserLanguage) ? browserLanguage : 'en';
    const language = savedLanguage || defaultLanguage;
    
    // Set the language
    await setLanguage(language);
    
    // Initialize the UI
    window.app = new TypeReadUI();
    
    // Log successful initialization
    console.log('TypeRead application initialized successfully');
    
  } catch (error) {
    console.error('Failed to initialize application:', error);
    alert(t('error.initialization'));
  }
});

// Handle service worker registration for PWA support
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then(registration => {
        console.log('ServiceWorker registration successful');
      })
      .catch(err => {
        console.log('ServiceWorker registration failed: ', err);
      });
  });
}

// Handle app installation
let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e) => {
  // Prevent Chrome 67 and earlier from automatically showing the prompt
  e.preventDefault();
  // Stash the event so it can be triggered later
  deferredPrompt = e;
  
  // Show install button or banner
  const installButton = document.getElementById('install-button');
  if (installButton) {
    installButton.style.display = 'block';
    installButton.addEventListener('click', () => {
      // Show the install prompt
      deferredPrompt.prompt();
      // Wait for the user to respond to the prompt
      deferredPrompt.userChoice.then((choiceResult) => {
        if (choiceResult.outcome === 'accepted') {
          console.log('User accepted the install prompt');
        } else {
          console.log('User dismissed the install prompt');
        }
        deferredPrompt = null;
      });
    });
  }
});

// Handle app installed event
window.addEventListener('appinstalled', (evt) => {
  console.log('App was installed.');
  // Hide the install button if visible
  const installButton = document.getElementById('install-button');
  if (installButton) {
    installButton.style.display = 'none';
  }
});

// Export for debugging
if (process.env.NODE_ENV === 'development') {
  window.TypeRead = {
    storage,
    t,
    // Other debug exports can be added here
  };
}
