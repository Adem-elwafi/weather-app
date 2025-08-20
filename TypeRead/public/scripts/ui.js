// ui.js - Core UI functionality for TypeRead

import { TypingEngine, formatTime } from './typingEngine.js';
import { processTextChunks } from './textService.js';
import { processPdf, isPdfScanned } from './pdfService.js';
import storage from './storageService.js';
import { t, subscribe as subscribeI18n } from './i18n.js';

class TypeReadUI {
  constructor() {
    // Initialize UI elements and state
    this.elements = this._initElements();
    this.state = this._initState();
    this.typingEngine = new TypingEngine({
      onUpdate: this._handleTypingUpdate.bind(this),
      onComplete: this._handleTypingComplete.bind(this)
    });
    
    // Bind methods
    this._preventDefaults = this._preventDefaults.bind(this);
    
    this._init();
  }

  async _init() {
    await storage.ready;
    await this._loadSettings();
    this._setupEventListeners();
    this._applyTheme(this.state.theme);
    this._updateTranslations();
    subscribeI18n(() => this._updateTranslations());
    this._showView('upload');
  }

  _initElements() {
    return {
      // Views
      uploadView: document.getElementById('upload-view'),
      practiceView: document.getElementById('practice-view'),
      progressView: document.getElementById('progress-view'),
      mainContent: document.getElementById('main-content'),
      
      // Upload view
      dropZone: document.getElementById('drop-zone'),
      fileInput: document.getElementById('file-input'),
      uploadBtn: document.getElementById('upload-btn'),
      uploadInstructions: document.getElementById('upload-instructions'),
      parseProgress: document.getElementById('parse-progress'),
      progressText: document.getElementById('progress-text'),
      progressContainer: document.querySelector('.progress-container'),
      textDisplay: document.getElementById('text-display'),
      typingInput: document.getElementById('typing-input'),
      wpmDisplay: document.getElementById('wpm'),
      accuracyDisplay: document.getElementById('accuracy'),
      errorsDisplay: document.getElementById('errors'),
      timeDisplay: document.getElementById('time'),
      repeatBtn: document.getElementById('repeat-btn'),
      skipBtn: document.getElementById('skip-btn'),
      progressStats: document.getElementById('progress-stats'),
      progressChart: document.getElementById('progress-chart'),
      backToPracticeBtn: document.getElementById('back-to-practice'),
      newDocumentBtn: document.getElementById('new-document'),
      progressBtn: document.getElementById('progress-btn'),
      helpBtn: document.getElementById('help-btn'),
      helpModal: document.getElementById('help-modal'),
      closeHelpBtn: document.getElementById('close-help'),
      themeToggle: document.getElementById('theme-toggle'),
      languageSelector: document.getElementById('language-selector')
    };
  }

  _initState() {
    return {
      currentView: 'upload',
      currentDocument: null,
      currentChunks: [],
      currentChunkIndex: 0,
      isProcessing: false,
      theme: this.getSystemTheme(),
      language: 'en',
      settings: {
        chunkSize: 'medium',
        highlightCurrentLine: true,
        soundEnabled: true
      },
      stats: {
        sessions: 0,
        avgWpm: 0,
        avgAccuracy: 0,
        totalWords: 0,
        bestWpm: 0,
        history: []
      }
    };
  }

  // Core UI Methods
  _showView(viewName) {
    Object.values(this.elements).forEach(el => {
      if (el && el.classList) el.classList.add('hidden');
    });
    
    switch (viewName) {
      case 'upload':
        this.elements.uploadView.classList.remove('hidden');
        break;
      case 'practice':
        this.elements.practiceView.classList.remove('hidden');
        this._focusTypingInput();
        break;
      case 'progress':
        this.elements.progressView.classList.remove('hidden');
        this._updateProgressView();
        break;
    }
    this.state.currentView = viewName;
  }

  async _processFile(file) {
    if (this.state.isProcessing) return;
    
    try {
      this.state.isProcessing = true;
      this._showProcessingUI(true);
      
      const isScanned = await isPdfScanned(file);
      if (isScanned) {
        this._showError(t('upload.error.scanned'));
        return;
      }
      
      const result = await processPdf(file, {}, (progress) => {
        const percent = Math.round((progress.page / progress.total) * 100);
        this.elements.parseProgress.value = percent;
        this.elements.progressText.textContent = t('upload.progress', {
          current: progress.page,
          total: progress.total
        });
      });
      
      const chunks = processTextChunks(result.text, {
        chunkSize: this.state.settings.chunkSize
      });
      
      if (chunks.length === 0) throw new Error('No text found in PDF');
      
      this.state.currentDocument = {
        id: result.fileId,
        name: file.name,
        size: file.size,
        pages: result.metadata.numPages,
        processedAt: new Date().toISOString(),
        chunks: chunks.map((chunk, index) => ({
          id: `${result.fileId}-${index}`,
          index,
          ...chunk
        }))
      };
      
      await storage.documents.save(this.state.currentDocument);
      this._startTypingSession();
      
    } catch (error) {
      console.error('Error processing file:', error);
      this._showError(t('upload.error.generic'));
    } finally {
      this.state.isProcessing = false;
      this._showProcessingUI(false);
    }
  }

  _startTypingSession() {
    if (!this.state.currentDocument?.chunks?.length) return;
    
    this.typingEngine.init(this.state.currentDocument.chunks);
    this._updateTextDisplay();
    this._showView('practice');
    this.typingEngine.start();
  }

  // Prevent default drag behaviors
  _preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
  }

  _highlight() {
    this.elements.dropZone.classList.add('active');
  }

  _unhighlight() {
    this.elements.dropZone.classList.remove('active');
  }

  // Event Handlers
  _setupEventListeners() {
    const { elements } = this;
    
    // File input change handler
    elements.fileInput.addEventListener('change', (e) => {
      if (e.target.files.length > 0) {
        this._processFile(e.target.files[0]);
        // Reset the input to allow selecting the same file again
        e.target.value = '';
      }
    });

    // Upload button click handler
    elements.uploadBtn.addEventListener('click', (e) => {
      e.stopPropagation(); // Prevent triggering the drop zone click
      elements.fileInput.click();
    });

    // Prevent default drag behaviors
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
      elements.dropZone.addEventListener(eventName, this._preventDefaults, false);
      document.body.addEventListener(eventName, this._preventDefaults, false);
    });

    // Highlight drop zone when item is dragged over it
    ['dragenter', 'dragover'].forEach(eventName => {
      elements.dropZone.addEventListener(eventName, this._highlight, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
      elements.dropZone.addEventListener(eventName, this._unhighlight, false);
    });

    // Handle dropped files
    elements.dropZone.addEventListener('drop', (e) => {
      const dt = e.dataTransfer;
      const files = dt.files;
      if (files.length > 0) {
        this._processFile(files[0]);
      }
    });

    // Click handler for drop zone (excluding the button)
    elements.dropZone.addEventListener('click', (e) => {
      // Only trigger file input if the click wasn't on the button
      if (e.target === elements.dropZone || e.target === elements.uploadInstructions) {
        elements.fileInput.click();
        // Reset the input to allow selecting the same file again
        e.target.value = '';
      }
    }, false);

    // Typing
    elements.typingInput.addEventListener('input', (e) => {
      const cursorPosition = e.target.selectionStart;
      this.typingEngine.handleInput(e.data, cursorPosition);
    });

    elements.typingInput.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        this.typingEngine.skipChunk();
      }
      if (e.key === ' ' && this.typingEngine.isAtEndOfChunk()) {
        e.preventDefault();
        this.typingEngine.skipChunk();
      }
    });

    // Buttons
    elements.repeatBtn.addEventListener('click', () => this.typingEngine.repeatChunk());
    elements.skipBtn.addEventListener('click', () => this.typingEngine.skipChunk());
    elements.progressBtn.addEventListener('click', () => this._showView('progress'));
    elements.helpBtn.addEventListener('click', () => this._toggleHelpModal(true));
    elements.closeHelpBtn.addEventListener('click', () => this._toggleHelpModal(false));
    elements.themeToggle.addEventListener('click', () => {
      this._setTheme(this.state.theme === 'dark' ? 'light' : 'dark');
    });
    elements.languageSelector.addEventListener('change', (e) => {
      this._setLanguage(e.target.value);
    });
    elements.backToPracticeBtn.addEventListener('click', () => this._showView('practice'));
    elements.newDocumentBtn.addEventListener('click', () => this._resetToUpload());

    // Global shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (this.typingEngine.isPaused()) {
          this.typingEngine.resume();
        } else if (this.typingEngine.isActive()) {
          this.typingEngine.pause();
        }
      }
      if (e.key === '?') {
        e.preventDefault();
        this._toggleHelpModal(!elements.helpModal.hidden);
      }
    });
  }

  // Text Display and Input
  _updateTextDisplay() {
    const { textDisplay } = this.elements;
    const text = this.typingEngine.getRemainingText();
    const currentPosition = this.typingEngine.state.currentPosition;
    const chunkStart = this.typingEngine.state.currentChunk.startPosition;
    const relativePosition = currentPosition - chunkStart;
    
    textDisplay.innerHTML = '';
    const fragment = document.createDocumentFragment();
    
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      const span = document.createElement('span');
      
      if (i < relativePosition) {
        span.className = this.typingEngine.isErrorAtIndex(chunkStart + i) ? 'incorrect' : 'correct';
      } else if (i === relativePosition) {
        span.className = 'current';
      }
      
      span.textContent = char === '\n' ? '\n' : char === ' ' ? ' ' : char;
      fragment.appendChild(span);
    }
    
    textDisplay.appendChild(fragment);
    
    const currentChar = textDisplay.querySelector('.current');
    if (currentChar) {
      currentChar.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
        inline: 'nearest'
      });
    }
  }

  _updateTypingInput() {
    const { typingInput } = this.elements;
    const currentWord = this.typingEngine.getCurrentWord();
    typingInput.value = currentWord;
    typingInput.setSelectionRange(currentWord.length, currentWord.length);
  }

  _focusTypingInput() {
    this.elements.typingInput.focus();
  }

  // Theme and Language
  getSystemTheme() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches 
      ? 'dark' 
      : 'light';
  }

  _applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    this.state.theme = theme;
    storage.settings.set('theme', theme);
  }

  _setTheme(theme) {
    this._applyTheme(theme);
  }

  _setLanguage(lang) {
    this.state.language = lang;
    storage.settings.set('language', lang);
    window.location.reload(); // Simple way to apply language changes
  }

  async _loadSettings() {
    try {
      const theme = await storage.settings.get('theme', this.getSystemTheme());
      const language = await storage.settings.get('language', navigator.language.split('-')[0] || 'en');
      
      this._applyTheme(theme);
      this.state.language = language;
      
      // Update UI elements
      if (this.elements.languageSelector) {
        this.elements.languageSelector.value = language;
      }
      
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  }

  _updateTranslations() {
    // Update all elements with data-i18n attributes
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });
  }

  // Utility Methods
  _showProcessingUI(show) {
    const { uploadInstructions, progressContainer } = this.elements;
    uploadInstructions.style.display = show ? 'none' : 'block';
    progressContainer.hidden = !show;
    if (show) {
      this.elements.parseProgress.value = 0;
      this.elements.progressText.textContent = t('upload.processing');
    }
  }

  _showError(message) {
    alert(message); // Simple error display
  }

  _resetToUpload() {
    this.typingEngine.reset();
    this.state.currentDocument = null;
    this.state.currentChunks = [];
    this.state.currentChunkIndex = 0;
    this.elements.typingInput.value = '';
    this._showView('upload');
  }

  _toggleHelpModal(show) {
    const { helpModal } = this.elements;
    helpModal.hidden = !show;
    if (show) {
      setTimeout(() => helpModal.classList.add('active'), 10);
    } else {
      helpModal.classList.remove('active');
    }
  }

  // Typing Engine Handlers
  _handleTypingUpdate(state) {
    const { wpmDisplay, accuracyDisplay, errorsDisplay, timeDisplay } = this.elements;
    
    wpmDisplay.textContent = state.wpm;
    accuracyDisplay.textContent = `${state.accuracy}%`;
    errorsDisplay.textContent = state.errors;
    timeDisplay.textContent = formatTime(this.typingEngine._getElapsedTime());
    
    this._updateTextDisplay();
    this._updateTypingInput();
  }

  async _handleTypingComplete(metrics) {
    await this._saveSession(metrics);
    alert(t('practice.complete'));
    this._showView('progress');
  }

  async _saveSession(metrics) {
    if (!this.state.currentDocument) return;
    
    try {
      const session = {
        documentId: this.state.currentDocument.id,
        timestamp: new Date().toISOString(),
        duration: metrics.elapsedTime,
        wpm: metrics.wpm,
        accuracy: metrics.accuracy,
        errors: metrics.errors,
        charactersTyped: metrics.totalTyped,
        charactersCorrect: metrics.correctChars
      };
      
      await storage.sessions.save(session);
      await this._updateDocumentProgress();
      
    } catch (error) {
      console.error('Error saving session:', error);
    }
  }

  async _updateDocumentProgress() {
    if (!this.state.currentDocument) return;
    
    try {
      const documentId = this.state.currentDocument.id;
      const sessions = await storage.sessions.getByDocumentId(documentId);
      
      if (sessions.length === 0) return;
      
      const totalSessions = sessions.length;
      const totalWpm = sessions.reduce((sum, s) => sum + (s.wpm || 0), 0);
      const totalAccuracy = sessions.reduce((sum, s) => sum + (s.accuracy || 0), 0);
      const totalWords = sessions.reduce((sum, s) => sum + Math.floor((s.charactersTyped || 0) / 5), 0);
      const bestWpm = Math.max(...sessions.map(s => s.wpm || 0));
      
      const progress = {
        documentId,
        sessions: totalSessions,
        avgWpm: Math.round(totalWpm / totalSessions),
        avgAccuracy: Math.round(totalAccuracy / totalSessions),
        totalWords,
        bestWpm,
        lastPracticed: new Date().toISOString(),
        history: sessions.map(s => ({
          timestamp: s.timestamp,
          wpm: s.wpm,
          accuracy: s.accuracy
        })).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
      };
      
      await storage.progress.save(progress);
      
      this.state.stats = {
        sessions: progress.sessions,
        avgWpm: progress.avgWpm,
        avgAccuracy: progress.avgAccuracy,
        totalWords: progress.totalWords,
        bestWpm: progress.bestWpm,
        history: progress.history
      };
      
    } catch (error) {
      console.error('Error updating document progress:', error);
    }
  }

  _updateProgressView() {
    const { progressStats } = this.elements;
    const { sessions, avgWpm, avgAccuracy, totalWords, bestWpm } = this.state.stats;
    
    progressStats.innerHTML = `
      <div class="stat-card">
        <div class="stat-value">${sessions}</div>
        <div class="stat-label">${t('progress.stats.sessions')}</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${avgWpm}</div>
        <div class="stat-label">${t('progress.stats.avgWpm')}</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${avgAccuracy}%</div>
        <div class="stat-label">${t('progress.stats.avgAccuracy')}</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${totalWords}</div>
        <div class="stat-label">${t('progress.stats.totalWords')}</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${bestWpm}</div>
        <div class="stat-label">${t('progress.stats.bestWpm')}</div>
      </div>
    `;
    
    this._updateProgressChart();
  }

  _updateProgressChart() {
    const { progressChart } = this.elements;
    const { history } = this.state.stats;
    
    if (history.length === 0) {
      progressChart.innerHTML = '<p>No data available yet. Complete a typing session to see your progress.</p>';
      return;
    }
    
    if (typeof Chart === 'function') {
      if (this.chart) this.chart.destroy();
      
      const labels = history.map((_, i) => `Session ${i + 1}`);
      const wpmData = history.map(s => s.wpm || 0);
      const accuracyData = history.map(s => s.accuracy || 0);
      
      const ctx = progressChart.getContext('2d');
      this.chart = new Chart(ctx, {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: 'WPM',
              data: wpmData,
              borderColor: 'rgb(59, 130, 246)',
              backgroundColor: 'rgba(59, 130, 246, 0.1)',
              tension: 0.3,
              yAxisID: 'y'
            },
            {
              label: 'Accuracy (%)',
              data: accuracyData,
              borderColor: 'rgb(16, 185, 129)',
              backgroundColor: 'rgba(16, 185, 129, 0.1)',
              tension: 0.3,
              yAxisID: 'y1'
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            title: { display: true, text: t('progress.chart.title'), font: { size: 16 } }
          },
          scales: {
            x: { title: { display: true, text: 'Session' } },
            y: { type: 'linear', display: true, position: 'left', title: { text: 'WPM' } },
            y1: {
              type: 'linear',
              display: true,
              position: 'right',
              title: { text: 'Accuracy (%)' },
              min: 0,
              max: 100,
              grid: { drawOnChartArea: false }
            }
          }
        }
      });
    } else {
      let html = '<ul class="session-list">';
      history.forEach((s, i) => {
        html += `
          <li class="session-item">
            <span class="session-number">Session ${i + 1}:</span>
            <span class="session-wpm">${s.wpm || 0} WPM</span>
            <span class="session-accuracy">${s.accuracy || 0}% accuracy</span>
          </li>
        `;
      });
      html += '</ul>';
      progressChart.innerHTML = html;
    }
  }
}

// Initialize the app when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  window.app = new TypeReadUI();
});
