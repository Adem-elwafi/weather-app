// Service Worker for TypeRead PWA

const CACHE_NAME = 'typeread-v1';
const ASSETS_TO_CACHE = [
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

// Install event - cache all static assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Caching app shell and assets');
        return cache.addAll(ASSETS_TO_CACHE);
      })
      .catch(error => {
        console.error('Cache addAll error:', error);
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

// Fetch event - serve from cache, falling back to network
self.addEventListener('fetch', (event) => {
  // Skip cross-origin requests
  if (!event.request.url.startsWith(self.location.origin) && 
      !event.request.url.startsWith('https://cdnjs.cloudflare.com')) {
    return;
  }

  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        // Return cached response if found
        if (response) {
          return response;
        }
        
        // Clone the request
        const fetchRequest = event.request.clone();
        
        // Make network request
        return fetch(fetchRequest).then(
          (response) => {
            // Check if we received a valid response
            if (!response || response.status !== 200 || response.type !== 'basic') {
              return response;
            }
            
            // Clone the response
            const responseToCache = response.clone();
            
            // Cache the response
            caches.open(CACHE_NAME)
              .then((cache) => {
                cache.put(event.request, responseToCache);
              });
              
            return response;
          }
        );
      })
  );
});

// Listen for messages (e.g., for caching PDFs)
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'CACHE_PDF') {
    const pdfUrl = event.data.url;
    caches.open(CACHE_NAME)
      .then(cache => cache.add(pdfUrl))
      .catch(error => console.error('Failed to cache PDF:', error));
  }
});
