// typingEngine.js - Core typing logic and metrics calculation

/**
 * TypingEngine class handles the core typing logic and metrics calculation
 */
export class TypingEngine {
  constructor(options = {}) {
    // Configuration
    this.config = {
      // Whether to lock previous characters (prevent backspace beyond current position)
      lockPreviousChars: true,
      // Whether to skip whitespace at the end of chunks
      skipTrailingWhitespace: true,
      // Whether to ignore case when comparing characters
      ignoreCase: false,
      // Whether to count repeated errors multiple times
      countRepeatedErrors: true,
      // WPM calculation parameters
      wpmParams: {
        wordLength: 5, // Average word length in characters
        updateInterval: 1000, // How often to update WPM (ms)
      },
      // Callbacks
      onUpdate: () => {},
      onComplete: () => {},
      onError: () => {},
      ...options
    };

    // State
    this.state = {
      isActive: false,
      isComplete: false,
      isPaused: false,
      startTime: null,
      endTime: null,
      lastUpdateTime: null,
      currentPosition: 0,
      errors: 0,
      errorIndices: new Set(),
      correctChars: 0,
      totalTyped: 0,
      wpm: 0,
      accuracy: 100,
      netWpm: 0,
      // Current chunk being typed
      currentChunk: {
        text: '',
        lang: 'en',
        dir: 'ltr',
        startPosition: 0,
        endPosition: 0,
        startTime: null,
        endTime: null,
        errors: 0,
        correctChars: 0,
        totalTyped: 0
      },
      // Full text and chunks
      fullText: '',
      chunks: [],
      currentChunkIndex: -1
    };

    // Bind methods
    this.start = this.start.bind(this);
    this.pause = this.pause.bind(this);
    this.resume = this.resume.bind(this);
    this.reset = this.reset.bind(this);
    this.handleInput = this.handleInput.bind(this);
    this.skipChunk = this.skipChunk.bind(this);
    this.repeatChunk = this.repeatChunk.bind(this);
    this.getCurrentState = this.getCurrentState.bind(this);
    this.getMetrics = this.getMetrics.bind(this);
    this.getCurrentChunk = this.getCurrentChunk.bind(this);
    this.getProgress = this.getProgress.bind(this);
    this.getTypedText = this.getTypedText.bind(this);
    this.getRemainingText = this.getRemainingText.bind(this);
    this.getCurrentWord = this.getCurrentWord.bind(this);
    this.getCurrentChar = this.getCurrentChar.bind(this);
    this.isAtEndOfChunk = this.isAtEndOfChunk.bind(this);
    this.isAtEndOfText = this.isAtEndOfText.bind(this);
    this.isErrorAtIndex = this.isErrorAtIndex.bind(this);
    this.isCorrectAtIndex = this.isCorrectAtIndex.bind(this);
    this.isCurrentPosition = this.isCurrentPosition.bind(this);
    this.isTypingComplete = this.isTypingComplete.bind(this);
    this.isPaused = this.isPaused.bind(this);
    this.isActive = this.isActive.bind(this);
  }

  /**
   * Initialize the typing engine with text chunks
   * @param {Array<{text: string, lang: string, dir: string}>} chunks - Array of text chunks
   */
  init(chunks) {
    if (!Array.isArray(chunks) || chunks.length === 0) {
      throw new Error('No text chunks provided');
    }

    this.reset();
    
    // Process chunks
    this.state.chunks = chunks.map((chunk, index) => ({
      ...chunk,
      startPosition: index === 0 ? 0 : this.state.chunks[index - 1].endPosition,
      endPosition: index === 0 ? chunk.text.length : this.state.chunks[index - 1].endPosition + chunk.text.length,
      startTime: null,
      endTime: null,
      errors: 0,
      correctChars: 0,
      totalTyped: 0
    }));

    // Set full text
    this.state.fullText = chunks.map(chunk => chunk.text).join('');
    
    // Set first chunk as current
    this._setCurrentChunk(0);
  }

  /**
   * Start the typing session
   */
  start() {
    if (this.state.isActive) return;
    
    const now = Date.now();
    this.state.isActive = true;
    this.state.startTime = now;
    this.state.lastUpdateTime = now;
    this.state.currentChunk.startTime = now;
    
    this._scheduleUpdate();
    this._notifyUpdate();
  }

  /**
   * Pause the typing session
   */
  pause() {
    if (!this.state.isActive || this.state.isPaused) return;
    
    this.state.isPaused = true;
    this._clearUpdateTimer();
    
    // Save the time spent on the current chunk
    if (this.state.currentChunk.startTime) {
      const now = Date.now();
      this.state.currentChunk.endTime = now;
    }
    
    this._notifyUpdate();
  }

  /**
   * Resume the typing session
   */
  resume() {
    if (!this.state.isActive || !this.state.isPaused) return;
    
    const now = Date.now();
    this.state.isPaused = false;
    
    // Adjust the start time to account for the pause
    if (this.state.currentChunk.startTime) {
      const pauseDuration = now - (this.state.currentChunk.endTime || now);
      this.state.currentChunk.startTime += pauseDuration;
      this.state.currentChunk.endTime = null;
    }
    
    this.state.lastUpdateTime = now;
    this._scheduleUpdate();
    this._notifyUpdate();
  }

  /**
   * Reset the typing session
   */
  reset() {
    this._clearUpdateTimer();
    
    this.state = {
      ...this.state,
      isActive: false,
      isComplete: false,
      isPaused: false,
      startTime: null,
      endTime: null,
      lastUpdateTime: null,
      currentPosition: 0,
      errors: 0,
      errorIndices: new Set(),
      correctChars: 0,
      totalTyped: 0,
      wpm: 0,
      accuracy: 100,
      netWpm: 0,
      currentChunk: {
        text: '',
        lang: 'en',
        dir: 'ltr',
        startPosition: 0,
        endPosition: 0,
        startTime: null,
        endTime: null,
        errors: 0,
        correctChars: 0,
        totalTyped: 0
      },
      chunks: [],
      currentChunkIndex: -1
    };
    
    this._notifyUpdate();
  }

  /**
   * Handle user input
   * @param {string} input - The input character(s)
   * @param {number} [cursorPosition] - The cursor position in the input field
   */
  handleInput(input, cursorPosition) {
    if (!this.state.isActive || this.state.isPaused || this.state.isComplete) {
      return;
    }

    const currentChar = this.getCurrentChar();
    const isBackspace = input === '\b' || (cursorPosition !== undefined && cursorPosition < this.state.currentPosition);
    let hasError = false;

    if (isBackspace) {
      this._handleBackspace(cursorPosition);
    } else {
      hasError = this._handleCharacterInput(input, cursorPosition);
    }

    // Update metrics
    this._updateMetrics();
    
    // Check if we've reached the end of the current chunk
    if (this.isAtEndOfChunk() && !hasError) {
      this._completeCurrentChunk();
      
      // If this was the last chunk, complete the session
      if (this.isAtEndOfText()) {
        this._completeSession();
      }
    }

    this._notifyUpdate();
  }

  /**
   * Skip the current chunk and move to the next one
   * @returns {boolean} True if skipped, false if already at the end
   */
  skipChunk() {
    if (this.isAtEndOfText()) {
      return false;
    }

    // Mark the current chunk as skipped
    this._completeCurrentChunk(true);
    
    // Move to the next chunk
    const nextChunkIndex = this.state.currentChunkIndex + 1;
    if (nextChunkIndex < this.state.chunks.length) {
      this._setCurrentChunk(nextChunkIndex);
      this._notifyUpdate();
      return true;
    }
    
    return false;
  }

  /**
   * Repeat the current chunk
   */
  repeatChunk() {
    if (this.state.currentChunkIndex < 0) return;
    
    // Reset the current chunk
    const chunkIndex = this.state.currentChunkIndex;
    this._setCurrentChunk(chunkIndex);
    
    // Reset metrics for this chunk
    const chunk = this.state.chunks[chunkIndex];
    chunk.errors = 0;
    chunk.correctChars = 0;
    chunk.totalTyped = 0;
    chunk.startTime = Date.now();
    chunk.endTime = null;
    
    this._notifyUpdate();
  }

  // Getters for current state and metrics
  getCurrentState() {
    return { ...this.state };
  }

  getMetrics() {
    return {
      wpm: this.state.wpm,
      accuracy: this.state.accuracy,
      netWpm: this.state.netWpm,
      errors: this.state.errors,
      correctChars: this.state.correctChars,
      totalTyped: this.state.totalTyped,
      elapsedTime: this._getElapsedTime(),
      progress: this.getProgress()
    };
  }

  getCurrentChunk() {
    return { ...this.state.currentChunk };
  }

  getProgress() {
    if (this.state.chunks.length === 0) return 0;
    return Math.min(100, Math.round((this.state.currentChunkIndex + 1) / this.state.chunks.length * 100));
  }

  getTypedText() {
    return this.state.fullText.substring(0, this.state.currentPosition);
  }

  getRemainingText() {
    return this.state.fullText.substring(this.state.currentPosition);
  }

  getCurrentWord() {
    const text = this.state.fullText;
    let start = this.state.currentPosition;
    let end = this.state.currentPosition;

    // Find the start of the current word
    while (start > 0 && !/\s/.test(text[start - 1])) {
      start--;
    }

    // Find the end of the current word
    while (end < text.length && !/\s/.test(text[end])) {
      end++;
    }

    return text.substring(start, end);
  }

  getCurrentChar() {
    return this.state.fullText[this.state.currentPosition] || '';
  }

  isAtEndOfChunk() {
    return this.state.currentPosition >= this.state.currentChunk.endPosition;
  }

  isAtEndOfText() {
    return this.state.currentPosition >= this.state.fullText.length;
  }

  isErrorAtIndex(index) {
    return this.state.errorIndices.has(index);
  }

  isCorrectAtIndex(index) {
    return index < this.state.currentPosition && !this.isErrorAtIndex(index);
  }

  isCurrentPosition(index) {
    return index === this.state.currentPosition;
  }

  isTypingComplete() {
    return this.state.isComplete;
  }

  isPaused() {
    return this.state.isPaused;
  }

  isActive() {
    return this.state.isActive && !this.state.isPaused;
  }

  // Private methods
  _setCurrentChunk(index) {
    if (index < 0 || index >= this.state.chunks.length) {
      return false;
    }

    const chunk = this.state.chunks[index];
    this.state.currentChunk = { ...chunk };
    this.state.currentChunkIndex = index;
    this.state.currentPosition = chunk.startPosition;
    
    // Reset error tracking for the current chunk
    for (let i = chunk.startPosition; i < chunk.endPosition; i++) {
      this.state.errorIndices.delete(i);
    }
    
    // Set start time if not already set
    if (!chunk.startTime) {
      this.state.currentChunk.startTime = Date.now();
    }
    
    return true;
  }

  _handleBackspace(cursorPosition) {
    if (this.config.lockPreviousChars) {
      // Only allow backspace within the current word
      const currentWordStart = this._getCurrentWordStart();
      const newPosition = Math.max(currentWordStart, cursorPosition || this.state.currentPosition - 1);
      
      if (newPosition < this.state.currentPosition) {
        // Remove error if we're backspacing over it
        this.state.errorIndices.delete(this.state.currentPosition - 1);
        this.state.currentPosition = newPosition;
      }
    } else {
      // Allow backspace anywhere in the text
      const newPosition = Math.max(0, cursorPosition !== undefined ? cursorPosition : this.state.currentPosition - 1);
      
      // Remove any errors in the range we're backspacing over
      for (let i = newPosition; i < this.state.currentPosition; i++) {
        this.state.errorIndices.delete(i);
      }
      
      this.state.currentPosition = newPosition;
    }
  }

  _handleCharacterInput(input, cursorPosition) {
    if (!input) return false;
    
    const expectedChar = this.getCurrentChar();
    const inputChar = input[0]; // Only consider the first character
    let hasError = false;
    
    // Compare characters (case-sensitive or not based on config)
    const compareChar = this.config.ignoreCase 
      ? expectedChar.toLowerCase() 
      : expectedChar;
    
    const compareInput = this.config.ignoreCase 
      ? inputChar.toLowerCase() 
      : inputChar;
    
    if (compareChar !== compareInput) {
      // Handle error
      hasError = true;
      this.state.errors++;
      this.state.currentChunk.errors++;
      
      // Only count the error if it's a new error or we're counting repeated errors
      if (this.config.countRepeatedErrors || !this.state.errorIndices.has(this.state.currentPosition)) {
        this.state.errorIndices.add(this.state.currentPosition);
      }
    } else {
      // Correct character
      this.state.correctChars++;
      this.state.currentChunk.correctChars++;
    }
    
    // Update position and totals
    this.state.currentPosition++;
    this.state.totalTyped++;
    this.state.currentChunk.totalTyped++;
    
    return hasError;
  }

  _getCurrentWordStart() {
    const text = this.state.fullText;
    let pos = this.state.currentPosition;
    
    // Find the start of the current word
    while (pos > 0 && !/\s/.test(text[pos - 1])) {
      pos--;
    }
    
    return pos;
  }

  _completeCurrentChunk(skipped = false) {
    const now = Date.now();
    const chunk = this.state.currentChunk;
    
    // Update chunk end time
    chunk.endTime = now;
    
    // If skipped, mark all remaining characters as correct
    if (skipped) {
      const remainingChars = chunk.endPosition - this.state.currentPosition;
      if (remainingChars > 0) {
        this.state.correctChars += remainingChars;
        this.state.totalTyped += remainingChars;
        this.state.currentPosition = chunk.endPosition;
      }
    }
    
    // Update the chunk in the chunks array
    const chunkIndex = this.state.currentChunkIndex;
    if (chunkIndex >= 0 && chunkIndex < this.state.chunks.length) {
      this.state.chunks[chunkIndex] = { ...chunk };
    }
    
    // Move to the next chunk if not at the end
    if (!this.isAtEndOfText()) {
      const nextChunkIndex = this.state.currentChunkIndex + 1;
      if (nextChunkIndex < this.state.chunks.length) {
        this._setCurrentChunk(nextChunkIndex);
      }
    }
  }

  _completeSession() {
    const now = Date.now();
    this.state.isComplete = true;
    this.state.endTime = now;
    this._clearUpdateTimer();
    
    // Final metrics update
    this._updateMetrics();
    
    // Notify completion
    if (typeof this.config.onComplete === 'function') {
      this.config.onComplete(this.getMetrics());
    }
  }

  _updateMetrics() {
    const now = Date.now();
    const elapsedMinutes = this._getElapsedTime() / 60000; // Convert to minutes
    
    // Calculate WPM (words per minute)
    // Standard WPM calculation: (characters / 5) / minutes
    if (elapsedMinutes > 0) {
      const words = this.state.correctChars / this.config.wpmParams.wordLength;
      this.state.wpm = Math.round(words / elapsedMinutes);
      
      // Calculate net WPM (WPM - (errors / minutes))
      const netWords = Math.max(0, words - (this.state.errors / this.config.wpmParams.wordLength));
      this.state.netWpm = Math.round(netWords / elapsedMinutes);
    }
    
    // Calculate accuracy
    if (this.state.totalTyped > 0) {
      this.state.accuracy = Math.round((this.state.correctChars / this.state.totalTyped) * 100);
    }
    
    this.state.lastUpdateTime = now;
  }

  _getElapsedTime() {
    if (!this.state.startTime) return 0;
    
    if (this.state.isPaused && this.state.currentChunk.endTime) {
      // If paused, use the time up to when we paused
      return this.state.currentChunk.endTime - this.state.startTime;
    }
    
    // Otherwise, use the current time (or end time if complete)
    const endTime = this.state.isComplete ? this.state.endTime : Date.now();
    return endTime - this.state.startTime;
  }

  _scheduleUpdate() {
    this._clearUpdateTimer();
    
    if (!this.state.isActive || this.state.isPaused) return;
    
    this._updateTimer = setTimeout(() => {
      this._updateMetrics();
      this._notifyUpdate();
      this._scheduleUpdate();
    }, this.config.wpmParams.updateInterval);
  }

  _clearUpdateTimer() {
    if (this._updateTimer) {
      clearTimeout(this._updateTimer);
      this._updateTimer = null;
    }
  }

  _notifyUpdate() {
    if (typeof this.config.onUpdate === 'function') {
      this.config.onUpdate(this.getCurrentState());
    }
  }
}

// Helper function to format time in MM:SS format
export function formatTime(ms) {
  if (isNaN(ms) || ms < 0) return '0:00';
  
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

// Helper function to calculate WPM
export function calculateWPM(correctChars, timeMs, wordLength = 5) {
  if (!timeMs) return 0;
  const minutes = timeMs / 60000; // Convert to minutes
  const words = correctChars / wordLength;
  return Math.round(words / minutes);
}
