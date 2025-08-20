import storage from '../public/scripts/storageService.js';

describe('StorageService', () => {
  // Mock IndexedDB
  const mockDB = {
    transaction: jest.fn(),
    get: jest.fn(),
    getAll: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
    clear: jest.fn()
  };

  // Mock IDBFactory
  const mockIndexedDB = {
    open: jest.fn().mockImplementation(() => ({
      onupgradeneeded: jest.fn(),
      onsuccess: jest.fn(),
      onerror: jest.fn(),
      result: mockDB
    })),
    deleteDatabase: jest.fn()
  };

  beforeAll(() => {
    // Mock window.indexedDB
    global.window = {
      indexedDB: mockIndexedDB,
      localStorage: (() => {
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
          })
        };
      })()
    };
  });

  beforeEach(() => {
    // Reset mocks before each test
    jest.clearAllMocks();
    storage.ready = new Promise((resolve) => {
      storage._db = mockDB;
      resolve();
    });
  });

  describe('documents', () => {
    const testDoc = {
      id: 'doc1',
      name: 'Test Document',
      size: 1024,
      pages: 5,
      processedAt: new Date().toISOString()
    };

    test('should save a document', async () => {
      await storage.documents.save(testDoc);
      expect(mockDB.put).toHaveBeenCalledWith('documents', testDoc);
    });

    test('should get a document by id', async () => {
      mockDB.get.mockResolvedValueOnce(testDoc);
      const result = await storage.documents.get('doc1');
      expect(result).toEqual(testDoc);
      expect(mockDB.get).toHaveBeenCalledWith('documents', 'doc1');
    });

    test('should get all documents', async () => {
      const docs = [testDoc, { ...testDoc, id: 'doc2' }];
      mockDB.getAll.mockResolvedValueOnce(docs);
      const result = await storage.documents.getAll();
      expect(result).toEqual(docs);
      expect(mockDB.getAll).toHaveBeenCalledWith('documents');
    });

    test('should delete a document', async () => {
      await storage.documents.delete('doc1');
      expect(mockDB.delete).toHaveBeenCalledWith('documents', 'doc1');
    });
  });

  describe('sessions', () => {
    const testSession = {
      id: 'sess1',
      documentId: 'doc1',
      timestamp: new Date().toISOString(),
      wpm: 60,
      accuracy: 95,
      errors: 2
    };

    test('should save a session', async () => {
      await storage.sessions.save(testSession);
      expect(mockDB.put).toHaveBeenCalledWith('sessions', testSession);
    });

    test('should get sessions by document id', async () => {
      const sessions = [
        { ...testSession, documentId: 'doc1' },
        { ...testSession, id: 'sess2', documentId: 'doc1' },
        { ...testSession, id: 'sess3', documentId: 'doc2' }
      ];
      
      mockDB.getAll.mockResolvedValueOnce(sessions);
      const result = await storage.sessions.getByDocumentId('doc1');
      
      expect(result).toHaveLength(2);
      expect(result[0].documentId).toBe('doc1');
      expect(result[1].documentId).toBe('doc1');
    });
  });

  describe('progress', () => {
    const testProgress = {
      documentId: 'doc1',
      sessions: 5,
      avgWpm: 65,
      avgAccuracy: 92,
      lastPracticed: new Date().toISOString()
    };

    test('should save progress', async () => {
      await storage.progress.save(testProgress);
      expect(mockDB.put).toHaveBeenCalledWith('progress', testProgress);
    });

    test('should get progress by document id', async () => {
      mockDB.get.mockResolvedValueOnce(testProgress);
      const result = await storage.progress.get('doc1');
      expect(result).toEqual(testProgress);
      expect(mockDB.get).toHaveBeenCalledWith('progress', 'doc1');
    });
  });

  describe('settings', () => {
    test('should save and retrieve settings', async () => {
      const settings = { theme: 'dark', chunkSize: 'medium' };
      await storage.settings.set('appSettings', settings);
      
      mockDB.get.mockResolvedValueOnce({ id: 'appSettings', value: settings });
      const result = await storage.settings.get('appSettings');
      
      expect(result).toEqual(settings);
      expect(mockDB.get).toHaveBeenCalledWith('settings', 'appSettings');
    });

    test('should return default value for missing setting', async () => {
      mockDB.get.mockResolvedValueOnce(undefined);
      const result = await storage.settings.get('nonexistent', 'default');
      expect(result).toBe('default');
    });
  });

  describe('fallback to localStorage', () => {
    beforeEach(() => {
      // Simulate IndexedDB not being available
      storage._db = null;
    });

    test('should use localStorage when IndexedDB is not available', async () => {
      const testData = { id: 'test', name: 'Test' };
      
      // Save to localStorage
      await storage.documents.save(testData);
      expect(window.localStorage.setItem).toHaveBeenCalledWith(
        'documents_test',
        JSON.stringify(testData)
      );
      
      // Get from localStorage
      window.localStorage.getItem.mockReturnValueOnce(JSON.stringify(testData));
      const result = await storage.documents.get('test');
      expect(result).toEqual(testData);
      
      // Delete from localStorage
      await storage.documents.delete('test');
      expect(window.localStorage.removeItem).toHaveBeenCalledWith('documents_test');
    });
  });
});
