// textService.js - Handles text processing, chunking, and normalization

// Default chunk size ranges (in characters)
const CHUNK_SIZES = {
  short: { min: 100, max: 150 },
  medium: { min: 200, max: 300 },
  long: { min: 400, max: 600 }
};

// Common abbreviations that shouldn't be split across chunks
const COMMON_ABBREVIATIONS = [
  'Mr.', 'Mrs.', 'Ms.', 'Dr.', 'Prof.', 'Sr.', 'Jr.', 'St.', 'Ave.', 'Blvd.',
  'etc.', 'e.g.', 'i.e.', 'vs.', 'fig.', 'p.', 'pp.', 'vol.', 'no.', 'ch.',
  'sec.', 'fig.', 'para.', 'ex.', 'ref.', 'trans.', 'ed.', 'eds.', 'approx.',
  'appx.', 'ca.', 'cf.', 'ibid.', 'id.', 'op.', 'cit.', 's.v.', 'v.', 'vv.'
];

// Regular expressions for text processing
const REGEX = {
  // Match sentence endings (period, question mark, exclamation mark)
  SENTENCE_END: /[.!?]+[\s\n]+/g,
  
  // Match paragraph breaks (two or more newlines)
  PARAGRAPH_BREAK: /\n\s*\n+/g,
  
  // Match multiple spaces/tabs
  MULTI_SPACE: /[\s\t]+/g,
  
  // Match non-breaking spaces
  NON_BREAKING_SPACE: /\u00A0/g,
  
  // Match various types of quotes and dashes
  SMART_QUOTES: /[\u2018\u2019\u201C\u201D]/g,
  DASHES: /[\u2013\u2014]/g,
  
  // Match common abbreviations (for sentence splitting)
  ABBREVIATIONS: new RegExp(`\\b(${COMMON_ABBREVIATIONS.join('|')})(?=\\s|$)`, 'gi')
};

/**
 * Normalize text by removing extra spaces, normalizing quotes, etc.
 * @param {string} text - The text to normalize
 * @returns {string} Normalized text
 */
export function normalizeText(text) {
  if (!text) return '';
  
  return String(text)
    // Replace non-breaking spaces with regular spaces
    .replace(REGEX.NON_BREAKING_SPACE, ' ')
    // Replace smart quotes with straight quotes
    .replace(REGEX.SMART_QUOTES, '"')
    // Replace em/en dashes with hyphens
    .replace(REGEX.DASHES, '-')
    // Normalize all whitespace
    .replace(REGEX.MULTI_SPACE, ' ')
    .trim();
}

/**
 * Split text into sentences, handling common abbreviations
 * @param {string} text - The text to split
 * @returns {string[]} Array of sentences
 */
export function splitIntoSentences(text) {
  if (!text) return [];
  
  // First, protect common abbreviations
  const protectedText = text.replace(REGEX.ABBREVIATIONS, match => 
    match.replace(/\./g, '{{DOT}}')
  );
  
  // Split on sentence endings
  const sentences = protectedText
    .split(REGEX.SENTENCE_END)
    .filter(s => s.trim().length > 0);
  
  // Restore protected abbreviations
  return sentences.map(s => 
    s.replace(/\{\{DOT\}\}/g, '.')
  );
}

/**
 * Split text into paragraphs
 * @param {string} text - The text to split
 * @returns {string[]} Array of paragraphs
 */
export function splitIntoParagraphs(text) {
  if (!text) return [];
  
  return text
    .split(REGEX.PARAGRAPH_BREAK)
    .map(p => p.replace(/\s+/g, ' ').trim())
    .filter(p => p.length > 0);
}

/**
 * Chunk text into smaller pieces based on the specified size
 * @param {string} text - The text to chunk
 * @param {string} size - Chunk size ('short', 'medium', or 'long')
 * @returns {string[]} Array of text chunks
 */
export function chunkText(text, size = 'medium') {
  if (!text) return [];
  
  const { min, max } = CHUNK_SIZES[size] || CHUNK_SIZES.medium;
  const chunks = [];
  let remainingText = text;
  
  while (remainingText.length > 0) {
    // If remaining text is smaller than min size, add it all
    if (remainingText.length <= max) {
      chunks.push(remainingText.trim());
      break;
    }
    
    // Find a good breaking point near the target size
    let chunkEnd = Math.min(max, remainingText.length);
    
    // Try to break at sentence end
    const sentenceEnd = remainingText.lastIndexOf('. ', chunkEnd);
    if (sentenceEnd > min) {
      chunkEnd = sentenceEnd + 1; // Include the period
    } else {
      // Otherwise break at word boundary
      const lastSpace = remainingText.lastIndexOf(' ', chunkEnd);
      if (lastSpace > min) {
        chunkEnd = lastSpace;
      }
    }
    
    // If we couldn't find a good break, just cut at max length
    if (chunkEnd <= 0 || chunkEnd < min) {
      chunkEnd = max;
    }
    
    // Add the chunk and update remaining text
    const chunk = remainingText.substring(0, chunkEnd).trim();
    if (chunk) {
      chunks.push(chunk);
    }
    
    remainingText = remainingText.substring(chunkEnd).trim();
  }
  
  return chunks;
}

/**
 * Detect the language of a text chunk
 * @param {string} text - The text to analyze
 * @returns {string} Language code ('en', 'ar', 'fr', etc.)
 */
export function detectLanguage(text) {
  if (!text) return 'en';
  
  // Check for Arabic characters
  if (/[\u0600-\u06FF]/.test(text)) {
    return 'ar';
  }
  
  // Check for French characters (accented letters, etc.)
  if (/[éàèùâêîôûëïüÿçÉÀÈÙÂÊÎÔÛËÏÜŸÇ]/.test(text)) {
    return 'fr';
  }
  
  // Default to English
  return 'en';
}

/**
 * Get the text direction for a given language
 * @param {string} lang - Language code
 * @returns {string} 'rtl' or 'ltr'
 */
export function getTextDirection(lang) {
  return lang === 'ar' ? 'rtl' : 'ltr';
}

/**
 * Process text into chunks with metadata
 * @param {string} text - The full text to process
 * @param {Object} options - Processing options
 * @returns {Array<{text: string, lang: string, dir: string}>} Processed chunks
 */
export function processTextChunks(text, options = {}) {
  const {
    chunkSize = 'medium',
    splitBy = 'paragraph' // 'paragraph', 'sentence', or 'chunk'
  } = options;
  
  let chunks = [];
  
  // First, normalize the text
  const normalizedText = normalizeText(text);
  
  // Split the text based on the specified method
  if (splitBy === 'sentence') {
    const sentences = splitIntoSentences(normalizedText);
    
    // If splitting by sentence, we might still need to chunk further
    if (chunkSize !== 'sentence') {
      const sentenceGroups = [];
      let currentGroup = [];
      let currentLength = 0;
      const targetLength = CHUNK_SIZES[chunkSize]?.min || 200;
      
      for (const sentence of sentences) {
        if (currentLength + sentence.length > targetLength && currentGroup.length > 0) {
          sentenceGroups.push(currentGroup.join(' '));
          currentGroup = [];
          currentLength = 0;
        }
        
        currentGroup.push(sentence);
        currentLength += sentence.length;
      }
      
      // Add the last group if not empty
      if (currentGroup.length > 0) {
        sentenceGroups.push(currentGroup.join(' '));
      }
      
      chunks = sentenceGroups;
    } else {
      chunks = sentences;
    }
  } else if (splitBy === 'paragraph') {
    const paragraphs = splitIntoParagraphs(normalizedText);
    
    // If splitting by paragraph, we might still need to chunk further
    if (chunkSize !== 'paragraph') {
      chunks = [];
      
      for (const paragraph of paragraphs) {
        if (paragraph.length > CHUNK_SIZES[chunkSize]?.max) {
          // If paragraph is too long, chunk it
          chunks.push(...chunkText(paragraph, chunkSize));
        } else {
          chunks.push(paragraph);
        }
      }
    } else {
      chunks = paragraphs;
    }
  } else {
    // Default to chunking the entire text
    chunks = chunkText(normalizedText, chunkSize);
  }
  
  // Process each chunk to detect language and direction
  return chunks.map(chunk => {
    const lang = detectLanguage(chunk);
    const dir = getTextDirection(lang);
    
    return {
      text: chunk,
      lang,
      dir
    };
  });
}

/**
 * Calculate reading time for a text chunk
 * @param {string} text - The text to analyze
 * @param {number} [wpm=200] - Words per minute (average reading speed)
 * @returns {number} Reading time in minutes
 */
export function calculateReadingTime(text, wpm = 200) {
  if (!text) return 0;
  
  const wordCount = text.trim().split(/\s+/).length;
  return Math.ceil(wordCount / wpm);
}

/**
 * Calculate word count for a text chunk
 * @param {string} text - The text to analyze
 * @returns {number} Word count
 */
export function countWords(text) {
  if (!text) return 0;
  return text.trim().split(/\s+/).filter(word => word.length > 0).length;
}

/**
 * Calculate character count (including/excluding spaces)
 * @param {string} text - The text to analyze
 * @param {boolean} [includeSpaces=true] - Whether to include spaces in the count
 * @returns {number} Character count
 */
export function countCharacters(text, includeSpaces = true) {
  if (!text) return 0;
  
  if (includeSpaces) {
    return text.length;
  } else {
    return text.replace(/\s+/g, '').length;
  }
}
