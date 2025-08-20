const fs = require('fs');
const { minify } = require('terser');
const { promisify } = require('util');
const { exec } = require('child_process');
const execPromise = promisify(exec);

const BUILD_DIR = 'dist';
const PUBLIC_DIR = 'public';

// Ensure build directory exists
if (!fs.existsSync(BUILD_DIR)) {
  fs.mkdirSync(BUILD_DIR);
}

// List of files to copy
const filesToCopy = [
  'index.html',
  'manifest.json',
  'sw.js',
  'assets/logo.svg',
  'styles/theme.css',
  'styles/app.css',
  'i18n/en.json',
  'i18n/ar.json',
  'i18n/fr.json'
];

// Minify JavaScript files
async function minifyJS() {
  console.log('Minifying JavaScript files...');
  
  const jsFiles = [
    'scripts/i18n.js',
    'scripts/pdfService.js',
    'scripts/textService.js',
    'scripts/typingEngine.js',
    'scripts/storageService.js',
    'scripts/ui.js',
    'scripts/main.js'
  ];

  for (const file of jsFiles) {
    const code = fs.readFileSync(`${PUBLIC_DIR}/${file}`, 'utf8');
    const result = await minify(code, {
      compress: true,
      mangle: true,
      sourceMap: false
    });
    
    const outputPath = `${BUILD_DIR}/${file}`;
    const outputDir = outputPath.substring(0, outputPath.lastIndexOf('/'));
    
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
    
    fs.writeFileSync(outputPath, result.code);
    console.log(`Minified: ${file}`);
  }
}

// Copy static files
function copyFiles() {
  console.log('Copying static files...');
  
  for (const file of filesToCopy) {
    const source = `${PUBLIC_DIR}/${file}`;
    const dest = `${BUILD_DIR}/${file}`;
    const destDir = dest.substring(0, dest.lastIndexOf('/'));
    
    if (!fs.existsSync(destDir)) {
      fs.mkdirSync(destDir, { recursive: true });
    }
    
    fs.copyFileSync(source, dest);
    console.log(`Copied: ${file}`);
  }
}

// Update index.html to reference minified files
function updateIndexHTML() {
  console.log('Updating index.html...');
  
  const indexPath = `${BUILD_DIR}/index.html`;
  let content = fs.readFileSync(indexPath, 'utf8');
  
  // Replace script references with minified versions
  content = content.replace(
    /<script src="\/scripts\/([^"]+)" type="module"><\/script>/g,
    '<script src="/scripts/$1"></script>'
  );
  
  // Remove type="module" from script tags
  content = content.replace(/ type="module"/g, '');
  
  // Add version hash for cache busting
  const version = Date.now();
  content = content.replace(/(<link[^>]+href="[^"]+\.css)(")/g, `$1?v=${version}$2`);
  content = content.replace(/(<script[^>]+src="[^"]+\.js)(")/g, `$1?v=${version}$2`);
  
  fs.writeFileSync(indexPath, content);
}

// Main build function
async function build() {
  try {
    console.log('Starting build process...');
    
    // Clean build directory
    console.log('Cleaning build directory...');
    await execPromise(`rm -rf ${BUILD_DIR}/*`);
    
    // Copy static files
    copyFiles();
    
    // Minify JavaScript
    await minifyJS();
    
    // Update index.html
    updateIndexHTML();
    
    console.log('\nBuild completed successfully!');
    console.log(`Output directory: ${BUILD_DIR}`);
    
  } catch (error) {
    console.error('Build failed:', error);
    process.exit(1);
  }
}

// Run the build
build();
