import { initI18n, setLanguage } from '../public/scripts/i18n.js';
import TypeReadUI from '../public/scripts/ui.js';

// Mock dependencies
jest.mock('../public/scripts/ui.js');
jest.mock('../public/scripts/i18n.js', () => ({
  __esModule: true,
  initI18n: jest.fn().mockResolvedValue(),
  setLanguage: jest.fn().mockResolvedValue(),
  t: jest.fn().mockImplementation(key => key),
  subscribe: jest.fn()
}));

describe('Main Application', () => {
  let originalConsoleError;
  let originalConsoleLog;
  
  beforeAll(() => {
    // Mock console methods
    originalConsoleError = console.error;
    originalConsoleLog = console.log;
    console.error = jest.fn();
    console.log = jest.fn();
    
    // Mock window properties
    global.window = {
      addEventListener: jest.fn((event, callback) => {
        if (event === 'load') {
          // Simulate service worker registration
          global.navigator = {
            serviceWorker: {
              register: jest.fn().mockResolvedValue({})
            }
          };
          callback();
        }
      }),
      matchMedia: jest.fn().mockReturnValue({ matches: false })
    };
    
    // Mock document
    document.documentElement.setAttribute = jest.fn();
  });
  
  afterAll(() => {
    // Restore console methods
    console.error = originalConsoleError;
    console.log = originalConsoleLog;
    
    // Clean up mocks
    jest.clearAllMocks();
  });
  
  beforeEach(() => {
    // Reset mocks before each test
    jest.clearAllMocks();
    
    // Reset DOM
    document.body.innerHTML = `
      <div id="app">
        <div id="upload-view"></div>
        <div id="practice-view"></div>
        <div id="progress-view"></div>
      </div>
    `;
  });
  
  test('should initialize the application', async () => {
    // Import the main module (this will execute the code)
    const mainModule = await import('../public/scripts/main.js');
    
    // Wait for the next tick to allow async operations to complete
    await new Promise(resolve => setTimeout(resolve, 0));
    
    // Verify i18n was initialized
    expect(initI18n).toHaveBeenCalled();
    
    // Verify UI was initialized
    expect(TypeReadUI).toHaveBeenCalled();
    
    // Verify service worker registration was attempted
    expect(window.addEventListener).toHaveBeenCalledWith('load', expect.any(Function));
  });
  
  test('should handle service worker registration error', async () => {
    // Mock service worker registration error
    const error = new Error('Service worker registration failed');
    window.addEventListener.mockImplementationOnce((event, callback) => {
      if (event === 'load') {
        global.navigator = {
          serviceWorker: {
            register: jest.fn().mockRejectedValue(error)
          }
        };
        callback();
      }
    });
    
    // Import the main module
    await import('../public/scripts/main.js');
    
    // Wait for the next tick to allow async operations to complete
    await new Promise(resolve => setTimeout(resolve, 0));
    
    // Verify error was logged
    expect(console.error).toHaveBeenCalledWith('ServiceWorker registration failed: ', error);
  });
  
  test('should handle PWA installation', async () => {
    // Mock beforeinstallprompt event
    let beforeInstallPromptHandler;
    
    window.addEventListener.mockImplementation((event, handler) => {
      if (event === 'beforeinstallprompt') {
        beforeInstallPromptHandler = handler;
      }
    });
    
    // Import the main module
    await import('../public/scripts/main.js');
    
    // Simulate beforeinstallprompt event
    const mockEvent = {
      preventDefault: jest.fn(),
      prompt: jest.fn(),
      userChoice: Promise.resolve({ outcome: 'accepted' })
    };
    
    beforeInstallPromptHandler(mockEvent);
    
    // Verify the event was handled
    expect(mockEvent.preventDefault).toHaveBeenCalled();
    
    // Simulate appinstalled event
    const appInstalledEvent = new Event('appinstalled');
    window.dispatchEvent(appInstalledEvent);
    
    // Verify the event was logged
    expect(console.log).toHaveBeenCalledWith('App was installed.');
  });
  
  test('should set up language change handler', async () => {
    // Mock language selector
    document.body.innerHTML += `
      <select id="language-selector">
        <option value="en">English</option>
        <option value="fr">Français</option>
      </select>
    `;
    
    // Import the main module
    await import('../public/scripts/main.js');
    
    // Simulate language change
    const languageSelector = document.getElementById('language-selector');
    languageSelector.value = 'fr';
    languageSelector.dispatchEvent(new Event('change'));
    
    // Verify language was set
    expect(setLanguage).toHaveBeenCalledWith('fr');
  });
  
  test('should handle theme toggle', async () => {
    // Mock theme toggle button
    document.body.innerHTML += `
      <button id="theme-toggle">🌓</button>
    `;
    
    // Import the main module
    await import('../public/scripts/main.js');
    
    // Simulate theme toggle click
    const themeToggle = document.getElementById('theme-toggle');
    themeToggle.click();
    
    // Verify theme was toggled
    expect(document.documentElement.setAttribute).toHaveBeenCalledWith('data-theme', 'dark');
  });
});
