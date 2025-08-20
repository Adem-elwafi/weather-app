import { TypingEngine } from '../public/scripts/typingEngine.js';

describe('TypingEngine', () => {
  let engine;
  const testChunks = [
    { text: 'Hello world', startPosition: 0 },
    { text: 'This is a test', startPosition: 12 },
    { text: 'Typing practice', startPosition: 27 }
  ];

  beforeEach(() => {
    engine = new TypingEngine({
      onUpdate: jest.fn(),
      onComplete: jest.fn()
    });
    engine.init(testChunks);
  });

  test('should initialize with first chunk', () => {
    expect(engine.state.currentChunk).toEqual(testChunks[0]);
    expect(engine.state.currentPosition).toBe(0);
  });

  test('should handle correct input', () => {
    'Hello'.split('').forEach((char, i) => {
      engine.handleInput(char, i + 1);
      expect(engine.state.currentPosition).toBe(i + 1);
    });
  });

  test('should detect errors', () => {
    engine.handleInput('X', 1);
    expect(engine.state.errors).toBe(1);
    expect(engine.state.errorPositions.has(0)).toBe(true);
  });

  test('should calculate WPM and accuracy', () => {
    // Type 'Hello world' with one error
    const text = 'Hello world';
    text.split('').forEach((char, i) => {
      // Simulate a typo at position 4
      const inputChar = i === 4 ? 'x' : char;
      engine.handleInput(inputChar, i + 1);
    });

    // Should have 1 error
    expect(engine.state.errors).toBe(1);
    
    // Should have some WPM (exact value depends on timing)
    expect(engine.state.wpm).toBeGreaterThan(0);
    
    // Accuracy should be less than 100% due to error
    expect(engine.state.accuracy).toBeLessThan(100);
    expect(engine.state.accuracy).toBeGreaterThan(0);
  });

  test('should move to next chunk on space at end', () => {
    // Type until the end of the first chunk
    'Hello world'.split('').forEach((char, i) => {
      engine.handleInput(char, i + 1);
    });
    
    // Simulate space at end of chunk
    engine.handleInput(' ', 12);
    
    // Should move to second chunk
    expect(engine.state.currentChunk).toEqual(testChunks[1]);
    expect(engine.state.currentPosition).toBe(testChunks[1].startPosition);
  });

  test('should repeat chunk', () => {
    // Type some characters
    'Hel'.split('').forEach((char, i) => {
      engine.handleInput(char, i + 1);
    });
    
    // Repeat the chunk
    const prevPosition = engine.state.currentPosition;
    engine.repeatChunk();
    
    // Should reset to start of current chunk
    expect(engine.state.currentPosition).toBe(testChunks[0].startPosition);
    expect(engine.state.errors).toBe(0);
  });

  test('should complete all chunks', () => {
    // Complete all chunks
    testChunks.forEach(chunk => {
      chunk.text.split('').forEach((char, i) => {
        engine.handleInput(char, i + 1);
      });
      // Space to move to next chunk
      engine.handleInput(' ', chunk.text.length + 1);
    });
    
    // Should call onComplete
    expect(engine.onComplete).toHaveBeenCalled();
  });
});
