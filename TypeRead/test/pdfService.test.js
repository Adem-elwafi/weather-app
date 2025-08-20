import { processPdf, isPdfScanned } from '../public/scripts/pdfService.js';

// Mock the PDF.js library
jest.mock('pdfjs-dist', () => ({
  GlobalWorkerOptions: {
    workerSrc: 'mock-worker-src'
  },
  getDocument: jest.fn().mockImplementation(() => ({
    promise: Promise.resolve({
      numPages: 2,
      getPage: (pageNumber) => {
        if (pageNumber === 1) {
          return Promise.resolve({
            getTextContent: () => Promise.resolve({
              items: [
                { str: 'Page 1 content' },
                { str: ' with multiple text nodes' }
              ]
            })
          });
        } else if (pageNumber === 2) {
          return Promise.resolve({
            getTextContent: () => Promise.resolve({
              items: [
                { str: 'Page 2 content' }
              ]
            })
          });
        }
      },
      metadata: {
        get: (key) => {
          if (key === 'Producer') return 'Mock PDF Generator';
          if (key === 'numPages') return 2;
          return null;
        }
      }
    })
  }))
}));

describe('PDF Service', () => {
  // Mock File object
  const createMockFile = (content = 'mock file content', name = 'test.pdf') => {
    return new File([content], name, { type: 'application/pdf' });
  };

  describe('processPdf', () => {
    test('should process a PDF file and extract text', async () => {
      const mockFile = createMockFile();
      const onProgress = jest.fn();
      
      const result = await processPdf(mockFile, {}, onProgress);
      
      // Verify the result structure
      expect(result).toHaveProperty('text');
      expect(result).toHaveProperty('metadata');
      expect(result).toHaveProperty('fileId');
      
      // Verify text extraction
      expect(result.text).toContain('Page 1 content with multiple text nodes');
      expect(result.text).toContain('Page 2 content');
      
      // Verify metadata
      expect(result.metadata.numPages).toBe(2);
      
      // Verify progress callback was called
      expect(onProgress).toHaveBeenCalledTimes(2);
      expect(onProgress).toHaveBeenCalledWith({ page: 1, total: 2 });
      expect(onProgress).toHaveBeenCalledWith({ page: 2, total: 2 });
    });

    test('should handle empty PDF', async () => {
      // Mock empty PDF
      jest.resetModules();
      jest.doMock('pdfjs-dist', () => ({
        GlobalWorkerOptions: {
          workerSrc: 'mock-worker-src'
        },
        getDocument: jest.fn().mockImplementation(() => ({
          promise: Promise.resolve({
            numPages: 0,
            metadata: {
              get: () => null
            }
          })
        }))
      }));
      
      const { processPdf } = require('../public/scripts/pdfService');
      const mockFile = createMockFile();
      
      await expect(processPdf(mockFile, {}, jest.fn()))
        .rejects
        .toThrow('No pages found in PDF');
    });
  });

  describe('isPdfScanned', () => {
    test('should detect non-scanned PDF', async () => {
      // Mock PDF with text content
      jest.resetModules();
      jest.doMock('pdfjs-dist', () => ({
        GlobalWorkerOptions: {
          workerSrc: 'mock-worker-src'
        },
        getDocument: jest.fn().mockImplementation(() => ({
          promise: Promise.resolve({
            numPages: 1,
            getPage: () => Promise.resolve({
              getTextContent: () => Promise.resolve({
                items: [{ str: 'This PDF has text content' }]
              })
            }),
            metadata: { get: () => 'Mock PDF' }
          })
        }))
      }));
      
      const { isPdfScanned } = require('../public/scripts/pdfService');
      const mockFile = createMockFile();
      
      const result = await isPdfScanned(mockFile);
      expect(result).toBe(false);
    });

    test('should detect scanned PDF', async () => {
      // Mock scanned PDF (no text content)
      jest.resetModules();
      jest.doMock('pdfjs-dist', () => ({
        GlobalWorkerOptions: {
          workerSrc: 'mock-worker-src'
        },
        getDocument: jest.fn().mockImplementation(() => ({
          promise: Promise.resolve({
            numPages: 1,
            getPage: () => Promise.resolve({
              getTextContent: () => Promise.resolve({
                items: [] // No text content
              })
            }),
            metadata: { get: () => 'Scanned PDF' }
          })
        }))
      }));
      
      const { isPdfScanned } = require('../public/scripts/pdfService');
      const mockFile = createMockFile();
      
      const result = await isPdfScanned(mockFile);
      expect(result).toBe(true);
    });
  });
});
