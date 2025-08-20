import { 
  normalizeText, 
  splitIntoSentences, 
  splitIntoParagraphs, 
  processTextChunks,
  detectLanguage,
  getTextDirection
} from '../public/scripts/textService.js';

describe('TextService', () => {
  describe('normalizeText', () => {
    test('should normalize whitespace', () => {
      const input = '  Hello   world  \n  This  is  a  test  ';
      const expected = 'Hello world\nThis is a test';
      expect(normalizeText(input)).toBe(expected);
    });

    test('should normalize quotes and dashes', () => {
      const input = '"Hello" — said the ‘quick’ brown “fox”';
      const expected = '"Hello" - said the "quick" brown "fox"';
      expect(normalizeText(input)).toBe(expected);
    });
  });

  describe('splitIntoSentences', () => {
    test('should split text into sentences', () => {
      const text = 'Hello world. This is a test! Is it working? Yes, it is.';
      const sentences = splitIntoSentences(text);
      expect(sentences).toHaveLength(4);
      expect(sentences[0]).toBe('Hello world.');
      expect(sentences[1]).toBe('This is a test!');
      expect(sentences[2]).toBe('Is it working?');
      expect(sentences[3]).toBe('Yes, it is.');
    });

    test('should handle abbreviations', () => {
      const text = 'Dr. Smith is from the U.S.A. He works at Google Inc.';
      const sentences = splitIntoSentences(text);
      expect(sentences).toHaveLength(2);
      expect(sentences[0]).toBe('Dr. Smith is from the U.S.A.');
      expect(sentences[1]).toBe('He works at Google Inc.');
    });
  });

  describe('splitIntoParagraphs', () => {
    test('should split text into paragraphs', () => {
      const text = 'First paragraph.\n\nSecond paragraph.\n\n\nThird paragraph.';
      const paragraphs = splitIntoParagraphs(text);
      expect(paragraphs).toHaveLength(3);
      expect(paragraphs[0]).toBe('First paragraph.');
      expect(paragraphs[1]).toBe('Second paragraph.');
      expect(paragraphs[2]).toBe('Third paragraph.');
    });
  });

  describe('processTextChunks', () => {
    test('should split text into chunks based on size', () => {
      const text = 'This is a test. This is another test. And one more.';
      const chunks = processTextChunks(text, { chunkSize: 'small' });
      
      // Should split into multiple chunks for small size
      expect(chunks.length).toBeGreaterThan(1);
      
      // Each chunk should have text and position
      chunks.forEach(chunk => {
        expect(chunk).toHaveProperty('text');
        expect(chunk).toHaveProperty('startPosition');
        expect(chunk.text.length).toBeGreaterThan(0);
        expect(chunk.startPosition).toBeGreaterThanOrEqual(0);
      });
    });

    test('should respect sentence boundaries', () => {
      const text = 'First sentence. Second sentence. Third sentence.';
      const chunks = processTextChunks(text, { chunkSize: 'medium' });
      
      // Each chunk should be a complete sentence
      chunks.forEach(chunk => {
        expect(chunk.text.endsWith('.') || chunk.text.endsWith('!') || chunk.text.endsWith('?')).toBe(true);
      });
    });
  });

  describe('detectLanguage', () => {
    test('should detect English text', () => {
      const text = 'This is an English sentence.';
      expect(detectLanguage(text)).toBe('en');
    });

    test('should detect French text', () => {
      const text = 'Ceci est une phrase en français.';
      expect(detectLanguage(text)).toBe('fr');
    });

    test('should detect Arabic text', () => {
      const text = 'هذه جملة باللغة العربية';
      expect(detectLanguage(text)).toBe('ar');
    });
  });

  describe('getTextDirection', () => {
    test('should return rtl for Arabic text', () => {
      const text = 'هذه جملة باللغة العربية';
      expect(getTextDirection(text)).toBe('rtl');
    });

    test('should return ltr for English text', () => {
      const text = 'This is an English sentence.';
      expect(getTextDirection(text)).toBe('ltr');
    });

    test('should return ltr for French text', () => {
      const text = 'Ceci est une phrase en français.';
      expect(getTextDirection(text)).toBe('ltr');
    });
  });
});
