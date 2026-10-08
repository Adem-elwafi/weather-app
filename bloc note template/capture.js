const puppeteer = require('puppeteer-core');
const path = require('path');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  // Simulate 15.6" 1080p display viewport (around 1366x768 / 1536x864)
  await page.setViewport({ width: 1400, height: 900, deviceScaleFactor: 1 });
  const filePath = 'file:///' + path.resolve('index.html').replace(/\\/g, '/');
  await page.goto(filePath, { waitUntil: 'networkidle0' });
  
  await page.screenshot({ path: 'screenshot_laptop_screen.png' });
  console.log('Laptop screen screenshot captured successfully!');

  // Test single page mode
  await page.click('#btn-view-single');
  await new Promise(r => setTimeout(r, 400));
  await page.screenshot({ path: 'screenshot_laptop_single.png' });
  console.log('Laptop single mode screenshot captured successfully!');

  await browser.close();
})();
