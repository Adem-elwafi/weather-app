import { TypeReadUI } from '../public/scripts/ui.js';

// Mock dependencies
jest.mock('../public/scripts/typingEngine.js');
jest.mock('../public/scripts/textService.js');
jest.mock('../public/scripts/pdfService.js');
jest.mock('../public/scripts/storageService.js');

// Mock DOM elements
document.body.innerHTML = `
  <div id="upload-view">
    <div id="drop-zone">
      <input type="file" id="file-input">
      <p id="upload-instructions">Drop a PDF here or click to select</p>
      <div class="progress-container" hidden>
        <progress id="parse-progress"></progress>
        <p id="progress-text"></p>
      </div>
    </div>
  </div>
  <div id="practice-view" hidden>
    <div class="metrics-bar">
      <div class="metric">
        <span class="metric-label">WPM</span>
        <span id="wpm" class="metric-value">0</span>
      </div>
      <div class="metric">
        <span class="metric-label">Accuracy</span>
        <span id="accuracy" class="metric-value">100%</span>
      </div>
      <div class="metric">
        <span class="metric-label">Errors</span>
        <span id="errors" class="metric-value">0</span>
      </div>
      <div class="metric">
        <span class="metric-label">Time</span>
        <span id="time" class="metric-value">0:00</span>
      </div>
    </div>
    <div class="typing-container">
      <div id="text-display" class="text-display"></div>
      <div class="input-container">
        <input type="text" id="typing-input" class="typing-input">
        <button id="repeat-btn" class="control-btn">↺</button>
        <button id="skip-btn" class="control-btn">→</button>
      </div>
    </div>
  </div>
  <div id="progress-view" hidden>
    <h2>Your Progress</h2>
    <div id="progress-stats" class="stats-container"></div>
    <div class="chart-container">
      <canvas id="progress-chart"></canvas>
    </div>
    <button id="back-to-practice" class="btn primary">Back to Practice</button>
    <button id="new-document" class="btn secondary">New Document</button>
  </div>
  <button id="progress-btn">📊</button>
  <button id="help-btn">?</button>
  <div id="help-modal" hidden>
    <div class="modal-content">
      <h2>Keyboard Shortcuts</h2>
      <button id="close-help">Close</button>
    </div>
  </div>
  <button id="theme-toggle">🌓</button>
  <select id="language-selector">
    <option value="en">English</option>
    <option value="fr">Français</option>
    <option value="ar">العربية</option>
  </select>
`;

describe('TypeReadUI', () => {
  let ui;
  let mockTypingEngine;
  let mockStorage;
  
  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();
    
    // Mock TypingEngine
    mockTypingEngine = {
      init: jest.fn(),
      start: jest.fn(),
      pause: jest.fn(),
      resume: jest.fn(),
      repeatChunk: jest.fn(),
      skipChunk: jest.fn(),
      handleInput: jest.fn(),
      isPaused: jest.fn().mockReturnValue(false),
      isActive: jest.fn().mockReturnValue(true),
      isAtEndOfChunk: jest.fn().mockReturnValue(false),
      getRemainingText: jest.fn().mockReturnValue('Sample text for typing'),
      getCurrentWord: jest.fn().mockReturnValue(''),
      state: {
        currentChunk: { startPosition: 0 },
        currentPosition: 0
      },
      _getElapsedTime: jest.fn().mockReturnValue(0)
    };
    
    // Mock StorageService
    mockStorage = {
      ready: Promise.resolve(),
      documents: {
        save: jest.fn().mockResolvedValue(true)
      },
      settings: {
        get: jest.fn().mockResolvedValue('en'),
        set: jest.fn().mockResolvedValue(true)
      },
      sessions: {
        save: jest.fn().mockResolvedValue(true),
        getByDocumentId: jest.fn().mockResolvedValue([])
      },
      progress: {
        save: jest.fn().mockResolvedValue(true)
      }
    };
    
    // Mock imports
    jest.mock('../public/scripts/typingEngine.js', () => ({
      __esModule: true,
      default: jest.fn().mockImplementation(() => mockTypingEngine),
      formatTime: jest.fn().mockReturnValue('0:00')
    }));
    
    jest.mock('../public/scripts/storageService.js', () => ({
      __esModule: true,
      default: mockStorage
    }));
    
    // Create a new instance of the UI
    ui = new TypeReadUI();
  });
  
  test('should initialize with upload view', () => {
    expect(document.getElementById('upload-view').hidden).toBe(false);
    expect(document.getElementById('practice-view').hidden).toBe(true);
    expect(document.getElementById('progress-view').hidden).toBe(true);
  });
  
  test('should handle file drop', async () => {
    const mockFile = new File(['test'], 'test.pdf', { type: 'application/pdf' });
    const dropEvent = new Event('drop');
    dropEvent.dataTransfer = { files: [mockFile] };
    
    // Mock PDF processing
    const { processPdf } = require('../public/scripts/pdfService');
    processPdf.mockResolvedValue({
      text: 'Sample text',
      fileId: 'test123',
      metadata: { numPages: 1 }
    });
    
    // Mock text processing
    const { processTextChunks } = require('../public/scripts/textService');
    processTextChunks.mockReturnValue([
      { text: 'Sample text', startPosition: 0 }
    ]);
    
    // Trigger drop event
    document.getElementById('drop-zone').dispatchEvent(dropEvent);
    
    // Wait for async operations
    await new Promise(resolve => setTimeout(resolve, 0));
    
    // Verify PDF processing was triggered
    expect(processPdf).toHaveBeenCalledWith(mockFile, {}, expect.any(Function));
    
    // Verify typing session was started
    expect(mockTypingEngine.init).toHaveBeenCalled();
    expect(mockTypingEngine.start).toHaveBeenCalled();
    
    // Should switch to practice view
    expect(document.getElementById('upload-view').hidden).toBe(true);
    expect(document.getElementById('practice-view').hidden).toBe(false);
  });
  
  test('should handle typing input', () => {
    const input = document.getElementById('typing-input');
    const inputEvent = new Event('input');
    input.value = 't';
    input.selectionStart = 1;
    
    input.dispatchEvent(inputEvent);
    
    expect(mockTypingEngine.handleInput).toHaveBeenCalledWith('t', 1);
  });
  
  test('should handle keyboard shortcuts', () => {
    // Test Escape key (pause/resume)
    const escapeEvent = new KeyboardEvent('keydown', { key: 'Escape' });
    document.dispatchEvent(escapeEvent);
    expect(mockTypingEngine.pause).toHaveBeenCalled();
    
    // Test ? key (help)
    const helpEvent = new KeyboardEvent('keydown', { key: '?' });
    document.dispatchEvent(helpEvent);
    expect(document.getElementById('help-modal').hidden).toBe(false);
    
    // Close help modal
    document.getElementById('close-help').click();
    expect(document.getElementById('help-modal').hidden).toBe(true);
  });
  
  test('should handle theme toggle', () => {
    const themeToggle = document.getElementById('theme-toggle');
    
    // Initial theme should be light
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    
    // Toggle to dark
    themeToggle.click();
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(mockStorage.settings.set).toHaveBeenCalledWith('theme', 'dark');
    
    // Toggle back to light
    themeToggle.click();
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(mockStorage.settings.set).toHaveBeenCalledWith('theme', 'light');
  });
  
  test('should handle language change', async () => {
    const languageSelector = document.getElementById('language-selector');
    
    // Change to French
    languageSelector.value = 'fr';
    languageSelector.dispatchEvent(new Event('change'));
    
    // Verify language was saved
    expect(mockStorage.settings.set).toHaveBeenCalledWith('language', 'fr');
  });
  
  test('should handle progress view navigation', () => {
    // Go to progress view
    document.getElementById('progress-btn').click();
    expect(document.getElementById('progress-view').hidden).toBe(false);
    expect(document.getElementById('practice-view').hidden).toBe(true);
    
    // Go back to practice view
    document.getElementById('back-to-practice').click();
    expect(document.getElementById('progress-view').hidden).toBe(true);
    expect(document.getElementById('practice-view').hidden).toBe(false);
  });
  
  test('should handle new document', () => {
    // Start a session first
    document.getElementById('progress-btn').click();
    
    // Click new document button
    document.getElementById('new-document').click();
    
    // Should go back to upload view
    expect(document.getElementById('upload-view').hidden).toBe(false);
    expect(document.getElementById('progress-view').hidden).toBe(true);
  });
  
  test('should update metrics on typing update', () => {
    // Simulate typing update
    const updateState = {
      wpm: 60,
      accuracy: 95,
      errors: 2,
      totalTyped: 100,
      correctChars: 95
    };
    
    // Call the update handler directly
    ui._handleTypingUpdate(updateState);
    
    // Verify UI was updated
    expect(document.getElementById('wpm').textContent).toBe('60');
    expect(document.getElementById('accuracy').textContent).toBe('95%');
    expect(document.getElementById('errors').textContent).toBe('2');
  });
  
  test('should handle typing completion', async () => {
    // Mock completion metrics
    const metrics = {
      wpm: 65,
      accuracy: 96,
      errors: 1,
      elapsedTime: 60,
      totalTyped: 120,
      correctChars: 115
    };
    
    // Call the completion handler directly
    await ui._handleTypingComplete(metrics);
    
    // Verify session was saved
    expect(mockStorage.sessions.save).toHaveBeenCalled();
    
    // Should switch to progress view
    expect(document.getElementById('progress-view').hidden).toBe(false);
  });
});
