// Mock the global caches object
global.caches = {
  open: jest.fn().mockResolvedValue({
    addAll: jest.fn().mockResolvedValue(undefined),
    put: jest.fn().mockResolvedValue(undefined),
    match: jest.fn().mockResolvedValue(undefined),
    delete: jest.fn().mockResolvedValue(true)
  }),
  keys: jest.fn().mockResolvedValue([
    { name: 'typeread-v1' },
    { name: 'typeread-old' }
  ]),
  delete: jest.fn().mockResolvedValue(true)
};

// Mock the global fetch function
global.fetch = jest.fn().mockResolvedValue({
  ok: true,
  clone: jest.fn().mockReturnThis()
});

// Mock the global clients object
global.clients = {
  claim: jest.fn().mockResolvedValue(undefined),
  matchAll: jest.fn().mockResolvedValue([])
};

describe('Service Worker', () => {
  let sw;
  
  beforeAll(() => {
    // Import the service worker code
    sw = require('../public/sw.js');
    
    // Mock the global self object
    global.self = {
      addEventListener: jest.fn(),
      registration: {
        showNotification: jest.fn()
      },
      skipWaiting: jest.fn()
    };
    
    // Mock the event listeners
    sw.setupEventListeners();
  });
  
  afterEach(() => {
    // Clear all mocks after each test
    jest.clearAllMocks();
  });
  
  test('should register install event listener', () => {
    expect(global.self.addEventListener).toHaveBeenCalledWith('install', expect.any(Function));
  });
  
  test('should register activate event listener', () => {
    expect(global.self.addEventListener).toHaveBeenCalledWith('activate', expect.any(Function));
  });
  
  test('should register fetch event listener', () => {
    expect(global.self.addEventListener).toHaveBeenCalledWith('fetch', expect.any(Function));
  });
  
  test('should register message event listener', () => {
    expect(global.self.addEventListener).toHaveBeenCalledWith('message', expect.any(Function));
  });
  
  describe('Install Event', () => {
    let installEvent;
    
    beforeEach(() => {
      installEvent = {
        waitUntil: jest.fn()
      };
      
      // Get the install event handler
      const installHandler = global.self.addEventListener.mock.calls.find(
        call => call[0] === 'install'
      )[1];
      
      // Call the install handler
      installHandler(installEvent);
    });
    
    test('should open the cache', () => {
      expect(global.caches.open).toHaveBeenCalledWith('typeread-v1');
    });
    
    test('should cache all required assets', () => {
      const expectedAssets = [
        '/',
        '/index.html',
        '/styles/theme.css',
        '/styles/app.css',
        '/scripts/main.js',
        '/scripts/ui.js',
        '/scripts/i18n.js',
        '/scripts/pdfService.js',
        '/scripts/textService.js',
        '/scripts/typingEngine.js',
        '/scripts/storageService.js',
        '/i18n/en.json',
        '/i18n/ar.json',
        '/i18n/fr.json',
        '/assets/logo.svg',
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'
      ];
      
      expect(global.caches.open().addAll).toHaveBeenCalledWith(expectedAssets);
    });
    
    test('should skip waiting for the new service worker', () => {
      expect(global.self.skipWaiting).toHaveBeenCalled();
    });
  });
  
  describe('Activate Event', () => {
    let activateEvent;
    
    beforeEach(() => {
      activateEvent = {
        waitUntil: jest.fn()
      };
      
      // Get the activate event handler
      const activateHandler = global.self.addEventListener.mock.calls.find(
        call => call[0] === 'activate'
      )[1];
      
      // Call the activate handler
      activateHandler(activateEvent);
    });
    
    test('should clean up old caches', async () => {
      await global.caches.open().delete.mock.results[0].value;
      
      expect(global.caches.keys).toHaveBeenCalled();
      expect(global.caches.delete).toHaveBeenCalledWith('typeread-old');
    });
    
    test('should claim clients', () => {
      expect(global.clients.claim).toHaveBeenCalled();
    });
  });
  
  describe('Fetch Event', () => {
    let fetchEvent;
    let respondWith;
    
    beforeEach(() => {
      respondWith = jest.fn();
      fetchEvent = {
        request: new Request('https://example.com/test'),
        respondWith
      };
      
      // Reset fetch mock
      global.fetch.mockClear();
    });
    
    test('should handle GET requests', async () => {
      // Get the fetch event handler
      const fetchHandler = global.self.addEventListener.mock.calls.find(
        call => call[0] === 'fetch'
      )[1];
      
      // Call the fetch handler
      fetchHandler(fetchEvent);
      
      // Should call respondWith
      expect(respondWith).toHaveBeenCalled();
      
      // Get the response promise
      const responsePromise = respondWith.mock.calls[0][0];
      await responsePromise;
      
      // Should try to fetch from network first
      expect(global.fetch).toHaveBeenCalledWith(fetchEvent.request);
    });
    
    test('should cache successful responses', async () => {
      // Mock a successful response
      const mockResponse = new Response('test', { status: 200 });
      global.fetch.mockResolvedValueOnce(mockResponse);
      
      // Get the fetch event handler
      const fetchHandler = global.self.addEventListener.mock.calls.find(
        call => call[0] === 'fetch'
      )[1];
      
      // Call the fetch handler
      fetchHandler(fetchEvent);
      
      // Get the response promise
      const responsePromise = respondWith.mock.calls[0][0];
      await responsePromise;
      
      // Should cache the response
      expect(global.caches.open().put).toHaveBeenCalledWith(
        fetchEvent.request,
        mockResponse
      );
    });
    
    test('should serve from cache when offline', async () => {
      // Mock a failed network request
      global.fetch.mockRejectedValueOnce(new Error('Network error'));
      
      // Mock a cached response
      const cachedResponse = new Response('cached', { status: 200 });
      global.caches.match.mockResolvedValueOnce(cachedResponse);
      
      // Get the fetch event handler
      const fetchHandler = global.self.addEventListener.mock.calls.find(
        call => call[0] === 'fetch'
      )[1];
      
      // Call the fetch handler
      fetchHandler(fetchEvent);
      
      // Get the response promise
      const responsePromise = respondWith.mock.calls[0][0];
      const response = await responsePromise;
      
      // Should serve from cache
      expect(await response.text()).toBe('cached');
    });
  });
  
  describe('Message Event', () => {
    let messageEvent;
    
    beforeEach(() => {
      messageEvent = {
        data: {
          type: 'CACHE_PDF',
          url: 'https://example.com/test.pdf'
        }
      };
      
      // Get the message event handler
      const messageHandler = global.self.addEventListener.mock.calls.find(
        call => call[0] === 'message'
      )[1];
      
      // Call the message handler
      messageHandler(messageEvent);
    });
    
    test('should cache PDF when receiving CACHE_PDF message', () => {
      expect(global.caches.open).toHaveBeenCalledWith('typeread-v1');
      expect(global.caches.open().add).toHaveBeenCalledWith('https://example.com/test.pdf');
    });
  });
});
