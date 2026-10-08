const puppeteer = require('puppeteer-core');
const path = require('path');

async function capture() {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 2200, deviceScaleFactor: 2 });
  const filePath = 'file:///' + path.resolve('index.html').replace(/\\/g, '/');
  await page.goto(filePath, { waitUntil: 'networkidle0' });

  // Test Light-Pink Theme
  await page.evaluate(() => {
    if (typeof setTheme === 'function') {
      setTheme('light-pink');
    }
  });

  // Capture Front Cover
  const cover = await page.$('#page-cover-front');
  if (cover) {
    await cover.screenshot({ path: 'screenshot_light_pink_cover.png' });
    console.log('Light Pink Cover captured!');
  }

  // Capture First Note Page
  const notePage = await page.$('.daily-note-page');
  if (notePage) {
    await notePage.screenshot({ path: 'screenshot_light_pink_note.png' });
    console.log('Light Pink Note Page captured!');
  }

  // Capture Back Cover
  const backCover = await page.$('#page-cover-back');
  if (backCover) {
    await backCover.screenshot({ path: 'screenshot_light_pink_back.png' });
    console.log('Light Pink Back Cover captured!');
  }

  await browser.close();
}

capture().catch(err => {
  console.error(err);
  process.exit(1);
});
