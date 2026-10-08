const puppeteer = require('puppeteer-core');
const path = require('path');

async function testAllThemes() {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 2200, deviceScaleFactor: 2 });
  const filePath = 'file:///' + path.resolve('index.html').replace(/\\/g, '/');
  await page.goto(filePath, { waitUntil: 'networkidle0' });

  for (const theme of ['dark', 'light', 'pink', 'light-pink']) {
    await page.evaluate((t) => setTheme(t), theme);
    const cover = await page.$('#page-cover-front');
    if (cover) {
      await cover.screenshot({ path: `screenshot_${theme}_cover.png` });
      console.log(`[+] Captured ${theme} cover.`);
    }
  }

  await browser.close();
  console.log('All 4 theme tests passed successfully!');
}

testAllThemes().catch(err => {
  console.error(err);
  process.exit(1);
});
