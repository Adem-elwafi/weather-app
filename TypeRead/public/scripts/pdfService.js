// pdfService.js - Handles PDF upload and text extraction

// Initialize PDF.js worker
const pdfjsLib = window.pdfjsLib;
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

// Maximum file size in bytes (10MB)
const MAX_FILE_SIZE = 10 * 1024 * 1024;

// Cache for storing loaded PDFs
const pdfCache = new Map();

/**
 * Process a PDF file and extract text
 * @param {File} file - The PDF file to process
 * @param {Object} options - Processing options
 * @param {Function} onProgress - Progress callback
 * @returns {Promise<{text: string, metadata: Object}>} Extracted text and metadata
 */
export async function processPdf(file, options = {}, onProgress = () => {}) {
  // Validate file
  if (!file || !(file instanceof File)) {
    throw new Error('Invalid file provided');
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error('file_too_large');
  }

  if (file.type !== 'application/pdf') {
    throw new Error('invalid_file_type');
  }

  try {
    // Read file as ArrayBuffer
    const arrayBuffer = await file.arrayBuffer();
    
    // Load the PDF document
    const loadingTask = pdfjsLib.getDocument({
      data: arrayBuffer,
      cMapUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/cmaps/',
      cMapPacked: true,
    });

    const pdfDocument = await loadingTask.promise;
    const { numPages } = pdfDocument;
    
    // Store the PDF in cache
    const fileId = generateFileId(file);
    pdfCache.set(fileId, pdfDocument);

    // Extract text from each page
    let fullText = '';
    const pageTexts = [];
    
    for (let i = 1; i <= numPages; i++) {
      onProgress({ page: i, total: numPages });
      
      const page = await pdfDocument.getPage(i);
      const textContent = await page.getTextContent();
      
      // Extract text items and join them with spaces
      const pageText = textContent.items
        .map(item => item.str || '')
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      
      pageTexts.push({
        pageNumber: i,
        text: pageText,
        tokens: pageText.split(/\s+/).filter(Boolean)
      });
      
      fullText += pageText + '\n\n';
      
      // Allow event loop to handle UI updates
      await new Promise(resolve => setTimeout(resolve, 0));
    }

    return {
      text: fullText.trim(),
      metadata: {
        fileName: file.name,
        fileSize: file.size,
        numPages,
        pageTexts
      },
      fileId
    };
  } catch (error) {
    console.error('Error processing PDF:', error);
    throw new Error('Failed to process PDF');
  }
}

/**
 * Check if a PDF is scanned (has no selectable text)
 * @param {File} file - The PDF file to check
 * @returns {Promise<boolean>} True if the PDF appears to be scanned
 */
export async function isPdfScanned(file) {
  try {
    const arrayBuffer = await file.slice(0, Math.min(1024 * 1024, file.size)).arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
    const pdfDocument = await loadingTask.promise;
    
    // Check first few pages for text content
    const pagesToCheck = Math.min(3, pdfDocument.numPages);
    
    for (let i = 1; i <= pagesToCheck; i++) {
      const page = await pdfDocument.getPage(i);
      const textContent = await page.getTextContent();
      
      // If we find any text, it's not a scanned document
      if (textContent.items.some(item => item.str && item.str.trim().length > 0)) {
        return false;
      }
    }
    
    return true; // No text found, likely scanned
  } catch (error) {
    console.error('Error checking if PDF is scanned:', error);
    return false; // Default to not scanned on error
  }
}

/**
 * Generate a unique ID for a file
 * @param {File} file - The file to generate an ID for
 * @returns {string} A unique ID
 */
function generateFileId(file) {
  return `${file.name}-${file.size}-${file.lastModified}`;
}

/**
 * Get a cached PDF document by ID
 * @param {string} fileId - The file ID
 * @returns {Object|null} The cached PDF document or null if not found
 */
export function getCachedPdf(fileId) {
  return pdfCache.get(fileId) || null;
}

/**
 * Clear the PDF cache
 */
export function clearPdfCache() {
  pdfCache.clear();
}

/**
 * Format file size in human-readable format
 * @param {number} bytes - File size in bytes
 * @returns {string} Formatted file size (e.g., "2.5 MB")
 */
export function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Extract text from a specific page of a PDF
 * @param {string} fileId - The cached file ID
 * @param {number} pageNumber - Page number (1-based)
 * @returns {Promise<string>} Extracted text from the page
 */
export async function extractPageText(fileId, pageNumber) {
  const pdfDocument = pdfCache.get(fileId);
  if (!pdfDocument) {
    throw new Error('PDF not found in cache');
  }
  
  if (pageNumber < 1 || pageNumber > pdfDocument.numPages) {
    throw new Error('Invalid page number');
  }
  
  const page = await pdfDocument.getPage(pageNumber);
  const textContent = await page.getTextContent();
  
  return textContent.items
    .map(item => item.str || '')
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}
