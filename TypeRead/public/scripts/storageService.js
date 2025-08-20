// storageService.js - Handles data persistence using localStorage and IndexedDB

const DB_NAME = 'TypeReadDB';
const DB_VERSION = 1;
const STORE_NAMES = {
  DOCUMENTS: 'documents',
  SESSIONS: 'sessions',
  SETTINGS: 'settings',
  PROGRESS: 'progress'
};

let db = null;
let isIndexedDBSupported = false;

/**
 * Initialize the database
 * @returns {Promise<IDBDatabase>} The database instance
 */
function initDB() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      isIndexedDBSupported = false;
      console.warn('IndexedDB is not supported, falling back to localStorage');
      resolve(null);
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = (event) => {
      console.error('Error opening database:', event.target.error);
      isIndexedDBSupported = false;
      resolve(null);
    };

    request.onsuccess = (event) => {
      db = event.target.result;
      isIndexedDBSupported = true;
      resolve(db);
    };

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      // Create object stores
      if (!db.objectStoreNames.contains(STORE_NAMES.DOCUMENTS)) {
        db.createObjectStore(STORE_NAMES.DOCUMENTS, { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains(STORE_NAMES.SESSIONS)) {
        db.createObjectStore(STORE_NAMES.SESSIONS, { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains(STORE_NAMES.SETTINGS)) {
        db.createObjectStore(STORE_NAMES.SETTINGS, { keyPath: 'key' });
      }

      if (!db.objectStoreNames.contains(STORE_NAMES.PROGRESS)) {
        const progressStore = db.createObjectStore(STORE_NAMES.PROGRESS, { keyPath: 'id' });
        // Create an index for querying progress by documentId
        progressStore.createIndex('documentId', 'documentId', { unique: false });
      }
    };
  });
}

/**
 * Execute a transaction on the database
 * @param {string} storeName - The name of the object store
 * @param {string} mode - The transaction mode ('readonly' or 'readwrite')
 * @param {Function} callback - The callback function that performs operations on the store
 * @returns {Promise<any>} The result of the transaction
 */
function executeTransaction(storeName, mode, callback) {
  return new Promise((resolve, reject) => {
    if (!isIndexedDBSupported) {
      // Fallback to localStorage
      try {
        const result = localStorageFallback(storeName, mode, callback);
        resolve(result);
      } catch (error) {
        reject(error);
      }
      return;
    }

    if (!db) {
      reject(new Error('Database not initialized'));
      return;
    }

    const transaction = db.transaction([storeName], mode);
    const store = transaction.objectStore(storeName);
    let result;

    transaction.oncomplete = () => {
      resolve(result);
    };

    transaction.onerror = (event) => {
      reject(event.target.error);
    };

    try {
      result = callback(store);
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Fallback to localStorage when IndexedDB is not available
 * @param {string} storeName - The name of the object store
 * @param {string} mode - The transaction mode
 * @param {Function} callback - The callback function
 * @returns {any} The result of the operation
 */
function localStorageFallback(storeName, mode, callback) {
  const storeKey = `TypeRead_${storeName}`;
  let data = JSON.parse(localStorage.getItem(storeKey) || '{}');
  
  // Simulate store methods
  const store = {
    get: (key) => {
      return new Promise((resolve) => {
        resolve(data[key] || null);
      });
    },
    getAll: () => {
      return new Promise((resolve) => {
        resolve(Object.values(data));
      });
    },
    put: (item) => {
      return new Promise((resolve) => {
        data[item.id || item.key] = item;
        localStorage.setItem(storeKey, JSON.stringify(data));
        resolve();
      });
    },
    delete: (key) => {
      return new Promise((resolve) => {
        delete data[key];
        localStorage.setItem(storeKey, JSON.stringify(data));
        resolve();
      });
    },
    index: (indexName) => {
      return {
        getAll: (query) => {
          return new Promise((resolve) => {
            const items = Object.values(data);
            if (!query) {
              resolve(items);
              return;
            }
            
            const [key, value] = Object.entries(query)[0];
            const filtered = items.filter(item => item[key] === value);
            resolve(filtered);
          });
        }
      };
    }
  };
  
  return callback(store);
}

// Document operations
const documents = {
  /**
   * Save a document
   * @param {Object} doc - The document to save
   * @returns {Promise<string>} The document ID
   */
  async save(doc) {
    if (!doc.id) {
      doc.id = generateId();
      doc.createdAt = new Date().toISOString();
    }
    doc.updatedAt = new Date().toISOString();
    
    await executeTransaction(STORE_NAMES.DOCUMENTS, 'readwrite', (store) => {
      return store.put(doc);
    });
    
    return doc.id;
  },
  
  /**
   * Get a document by ID
   * @param {string} id - The document ID
   * @returns {Promise<Object|null>} The document, or null if not found
   */
  async get(id) {
    return executeTransaction(STORE_NAMES.DOCUMENTS, 'readonly', (store) => {
      return store.get(id);
    });
  },
  
  /**
   * Get all documents
   * @returns {Promise<Array>} Array of documents
   */
  async getAll() {
    return executeTransaction(STORE_NAMES.DOCUMENTS, 'readonly', (store) => {
      return store.getAll();
    });
  },
  
  /**
   * Delete a document by ID
   * @param {string} id - The document ID
   * @returns {Promise<void>}
   */
  async delete(id) {
    // First, delete all related progress
    const progressItems = await progress.getByDocumentId(id);
    await Promise.all(progressItems.map(item => progress.delete(item.id)));
    
    // Then delete the document
    await executeTransaction(STORE_NAMES.DOCUMENTS, 'readwrite', (store) => {
      return store.delete(id);
    });
  }
};

// Session operations
const sessions = {
  /**
   * Save a session
   * @param {Object} session - The session to save
   * @returns {Promise<string>} The session ID
   */
  async save(session) {
    if (!session.id) {
      session.id = generateId();
      session.createdAt = new Date().toISOString();
    }
    
    await executeTransaction(STORE_NAMES.SESSIONS, 'readwrite', (store) => {
      return store.put(session);
    });
    
    return session.id;
  },
  
  /**
   * Get a session by ID
   * @param {string} id - The session ID
   * @returns {Promise<Object|null>} The session, or null if not found
   */
  async get(id) {
    return executeTransaction(STORE_NAMES.SESSIONS, 'readonly', (store) => {
      return store.get(id);
    });
  },
  
  /**
   * Get all sessions for a document
   * @param {string} documentId - The document ID
   * @returns {Promise<Array>} Array of sessions
   */
  async getByDocumentId(documentId) {
    if (!isIndexedDBSupported) {
      const allSessions = await executeTransaction(STORE_NAMES.SESSIONS, 'readonly', (store) => {
        return store.getAll();
      });
      return allSessions.filter(session => session.documentId === documentId);
    }
    
    return executeTransaction(STORE_NAMES.SESSIONS, 'readonly', (store) => {
      const index = store.index('documentId');
      return index.getAll(documentId);
    });
  },
  
  /**
   * Get recent sessions
   * @param {number} limit - Maximum number of sessions to return
   * @returns {Promise<Array>} Array of recent sessions
   */
  async getRecent(limit = 10) {
    const allSessions = await executeTransaction(STORE_NAMES.SESSIONS, 'readonly', (store) => {
      return store.getAll();
    });
    
    return allSessions
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, limit);
  }
};

// Settings operations
const settings = {
  /**
   * Get a setting value
   * @param {string} key - The setting key
   * @param {*} defaultValue - The default value if not found
   * @returns {Promise<*>} The setting value
   */
  async get(key, defaultValue = null) {
    try {
      const result = await executeTransaction(STORE_NAMES.SETTINGS, 'readonly', (store) => {
        return store.get(key);
      });
      return result ? result.value : defaultValue;
    } catch (error) {
      console.error('Error getting setting:', error);
      return defaultValue;
    }
  },
  
  /**
   * Set a setting value
   * @param {string} key - The setting key
   * @param {*} value - The value to set
   * @returns {Promise<void>}
   */
  async set(key, value) {
    await executeTransaction(STORE_NAMES.SETTINGS, 'readwrite', (store) => {
      return store.put({ key, value });
    });
  },
  
  /**
   * Delete a setting
   * @param {string} key - The setting key to delete
   * @returns {Promise<void>}
   */
  async delete(key) {
    await executeTransaction(STORE_NAMES.SETTINGS, 'readwrite', (store) => {
      return store.delete(key);
    });
  }
};

// Progress operations
const progress = {
  /**
   * Save progress for a document
   * @param {Object} progressData - The progress data
   * @returns {Promise<string>} The progress ID
   */
  async save(progressData) {
    if (!progressData.id) {
      progressData.id = generateId();
      progressData.createdAt = new Date().toISOString();
    }
    progressData.updatedAt = new Date().toISOString();
    
    await executeTransaction(STORE_NAMES.PROGRESS, 'readwrite', (store) => {
      return store.put(progressData);
    });
    
    return progressData.id;
  },
  
  /**
   * Get progress by ID
   * @param {string} id - The progress ID
   * @returns {Promise<Object|null>} The progress data, or null if not found
   */
  async get(id) {
    return executeTransaction(STORE_NAMES.PROGRESS, 'readonly', (store) => {
      return store.get(id);
    });
  },
  
  /**
   * Get all progress for a document
   * @param {string} documentId - The document ID
   * @returns {Promise<Array>} Array of progress data
   */
  async getByDocumentId(documentId) {
    if (!isIndexedDBSupported) {
      const allProgress = await executeTransaction(STORE_NAMES.PROGRESS, 'readonly', (store) => {
        return store.getAll();
      });
      return allProgress.filter(item => item.documentId === documentId);
    }
    
    return executeTransaction(STORE_NAMES.PROGRESS, 'readonly', (store) => {
      const index = store.index('documentId');
      return index.getAll(documentId);
    });
  },
  
  /**
   * Delete progress by ID
   * @param {string} id - The progress ID
   * @returns {Promise<void>}
   */
  async delete(id) {
    await executeTransaction(STORE_NAMES.PROGRESS, 'readwrite', (store) => {
      return store.delete(id);
    });
  },
  
  /**
   * Reset all progress for a document
   * @param {string} documentId - The document ID
   * @returns {Promise<void>}
   */
  async resetDocumentProgress(documentId) {
    const progressItems = await this.getByDocumentId(documentId);
    await Promise.all(progressItems.map(item => this.delete(item.id)));
  }
};

/**
 * Generate a unique ID
 * @returns {string} A unique ID
 */
function generateId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// Initialize the database when the module loads
const dbPromise = initDB();

export default {
  documents,
  sessions,
  settings,
  progress,
  isIndexedDBSupported: () => isIndexedDBSupported,
  ready: dbPromise
};
