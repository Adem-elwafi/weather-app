// Mock localStorage
const localStorageMock = (() => {
  let store = {};
  return {
    getItem: jest.fn((key) => store[key] || null),
    setItem: jest.fn((key, value) => {
      store[key] = String(value);
    }),
    removeItem: jest.fn((key) => {
      delete store[key];
    }),
    clear: jest.fn(() => {
      store = {};
    }),
  };
})();

// Mock sessionStorage
const sessionStorageMock = (() => {
  let store = {};
  return {
    getItem: jest.fn((key) => store[key] || null),
    setItem: jest.fn((key, value) => {
      store[key] = String(value);
    }),
    removeItem: jest.fn((key) => {
      delete store[key];
    }),
    clear: jest.fn(() => {
      store = {};
    }),
  };
})();

// Mock IndexedDB
const indexedDB = require('fake-indexeddb');
const IDBKeyRange = require('fake-indexeddb/lib/FDBKeyRange');

// Mock matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

// Mock the ResizeObserver
global.ResizeObserver = jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}));

// Mock the IntersectionObserver
global.IntersectionObserver = jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}));

// Mock the MutationObserver
global.MutationObserver = jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  disconnect: jest.fn(),
  takeRecords: jest.fn(),
}));

// Set up global mocks
global.localStorage = localStorageMock;
global.sessionStorage = sessionStorageMock;
global.indexedDB = indexedDB;
global.IDBKeyRange = IDBKeyRange;

// Mock the PDF.js library
jest.mock('pdfjs-dist', () => ({
  GlobalWorkerOptions: {
    workerSrc: 'mock-worker-src',
  },
  getDocument: jest.fn().mockImplementation(() => ({
    promise: Promise.resolve({
      numPages: 1,
      getPage: () => Promise.resolve({
        getViewport: () => ({
          width: 595,
          height: 842,
        }),
        getTextContent: () => Promise.resolve({
          items: [
            { str: 'Test PDF Content' },
          ],
        }),
      }),
      metadata: {
        get: (key) => {
          if (key === 'Producer') return 'Mock PDF Generator';
          if (key === 'numPages') return 1;
          return null;
        },
      },
    }),
  })),
}));

// Mock the Chart.js library
jest.mock('chart.js', () => {
  const mockChart = {
    destroy: jest.fn(),
    update: jest.fn(),
    reset: jest.fn(),
  };

  return {
    Chart: jest.fn().mockImplementation(() => mockChart),
    registerables: [],
  };
});

// Mock the i18n module
jest.mock('../public/scripts/i18n.js', () => ({
  __esModule: true,
  initI18n: jest.fn().mockResolvedValue(),
  setLanguage: jest.fn().mockResolvedValue(),
  t: jest.fn().mockImplementation((key) => key),
  subscribe: jest.fn(),
}));

// Mock the storage service
jest.mock('../public/scripts/storageService.js', () => ({
  __esModule: true,
  default: {
    ready: Promise.resolve(),
    documents: {
      save: jest.fn().mockResolvedValue(true),
      get: jest.fn().mockResolvedValue(null),
      getAll: jest.fn().mockResolvedValue([]),
      delete: jest.fn().mockResolvedValue(true),
    },
    sessions: {
      save: jest.fn().mockResolvedValue(true),
      getByDocumentId: jest.fn().mockResolvedValue([]),
    },
    progress: {
      save: jest.fn().mockResolvedValue(true),
      get: jest.fn().mockResolvedValue(null),
    },
    settings: {
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn().mockResolvedValue(true),
    },
  },
}));

// Mock the PDF service
jest.mock('../public/scripts/pdfService.js', () => ({
  __esModule: true,
  processPdf: jest.fn().mockResolvedValue({
    text: 'Test PDF Content',
    fileId: 'test123',
    metadata: {
      numPages: 1,
    },
  }),
  isPdfScanned: jest.fn().mockResolvedValue(false),
  formatFileSize: jest.fn().mockReturnValue('1 KB'),
}));

// Mock the text service
jest.mock('../public/scripts/textService.js', () => ({
  __esModule: true,
  normalizeText: jest.fn().mockImplementation((text) => text),
  splitIntoSentences: jest.fn().mockReturnValue(['Test sentence.']),
  splitIntoParagraphs: jest.fn().mockReturnValue(['Test paragraph.']),
  processTextChunks: jest.fn().mockReturnValue([
    { text: 'Test chunk 1', startPosition: 0 },
    { text: 'Test chunk 2', startPosition: 12 },
  ]),
  detectLanguage: jest.fn().mockReturnValue('en'),
  getTextDirection: jest.fn().mockReturnValue('ltr'),
}));

// Mock the typing engine
jest.mock('../public/scripts/typingEngine.js', () => {
  return {
    __esModule: true,
    default: jest.fn().mockImplementation(() => ({
      init: jest.fn(),
      start: jest.fn(),
      pause: jest.fn(),
      resume: jest.fn(),
      stop: jest.fn(),
      reset: jest.fn(),
      repeatChunk: jest.fn(),
      skipChunk: jest.fn(),
      handleInput: jest.fn(),
      isPaused: jest.fn().mockReturnValue(false),
      isActive: jest.fn().mockReturnValue(true),
      isAtEndOfChunk: jest.fn().mockReturnValue(false),
      getRemainingText: jest.fn().mockReturnValue('Test text'),
      getCurrentWord: jest.fn().mockReturnValue('Test'),
      state: {
        currentChunk: { text: 'Test chunk', startPosition: 0 },
        currentPosition: 0,
        errors: 0,
        wpm: 0,
        accuracy: 100,
        totalTyped: 0,
        correctChars: 0,
        startTime: null,
        endTime: null,
        errorPositions: new Set(),
      },
      _getElapsedTime: jest.fn().mockReturnValue(0),
    })),
    formatTime: jest.fn().mockReturnValue('0:00'),
  };
});

// Mock the UI module
jest.mock('../public/scripts/ui.js', () => {
  return jest.fn().mockImplementation(() => ({
    _init: jest.fn().mockResolvedValue(),
    _setupEventListeners: jest.fn(),
    _showView: jest.fn(),
    _processFile: jest.fn().mockResolvedValue(),
    _startTypingSession: jest.fn(),
    _updateTextDisplay: jest.fn(),
    _updateTypingInput: jest.fn(),
    _focusTypingInput: jest.fn(),
    _saveSession: jest.fn().mockResolvedValue(),
    _updateDocumentProgress: jest.fn().mockResolvedValue(),
    _updateProgressView: jest.fn(),
    _updateProgressChart: jest.fn(),
    _toggleHelpModal: jest.fn(),
    _applyTheme: jest.fn(),
    _setTheme: jest.fn(),
    _setLanguage: jest.fn().mockResolvedValue(),
    _loadSettings: jest.fn().mockResolvedValue(),
    _updateTranslations: jest.fn(),
    _showProcessingUI: jest.fn(),
    _showError: jest.fn(),
    _resetToUpload: jest.fn(),
    _handleTypingUpdate: jest.fn(),
    _handleTypingComplete: jest.fn(),
  }));
});

// Set up global error handlers
const originalError = console.error;
const originalWarn = console.warn;

beforeAll(() => {
  // Suppress console errors and warnings during tests
  console.error = (...args) => {
    // Add a way to still see errors when needed
    if (process.env.DEBUG) {
      originalError(...args);
    }
  };
  
  console.warn = (...args) => {
    if (process.env.DEBUG) {
      originalWarn(...args);
    }
  };
});

afterAll(() => {
  // Restore original console methods
  console.error = originalError;
  console.warn = originalWarn;
});

beforeEach(() => {
  // Clear all mocks before each test
  jest.clearAllMocks();
  
  // Reset localStorage and sessionStorage
  localStorage.clear();
  sessionStorage.clear();
  
  // Reset document body
  document.body.innerHTML = '';
  
  // Reset document title
  document.title = 'TypeRead Tests';
  
  // Reset URL
  window.history.pushState({}, '', '/');
  
  // Reset all timers
  jest.useFakeTimers();
  jest.clearAllTimers();
});

afterEach(() => {
  // Clean up any timers
  jest.useRealTimers();
  
  // Clean up any event listeners
  const addEventListeners = window.addEventListener.mock.calls || [];
  addEventListeners.forEach(([event, handler]) => {
    window.removeEventListener(event, handler);
  });
});

// Add a custom matcher for checking if an element has a class
expect.extend({
  toHaveClass(received, className) {
    const pass = received.classList.contains(className);
    
    if (pass) {
      return {
        message: () => `Expected element not to have class: ${className}`,
        pass: true,
      };
    } else {
      return {
        message: () => `Expected element to have class: ${className}`,
        pass: false,
      };
    }
  },
});
