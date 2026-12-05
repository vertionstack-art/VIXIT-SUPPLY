import puppeteer from 'puppeteer-core';
import fs from 'fs';
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const ras = fs.readFileSync(process.argv[3], 'utf8').replace(/export /g, '');
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const page = await browser.newPage();
await page.goto('http://localhost:3000/dev-tex', { waitUntil: 'networkidle0', timeout: 120000 });
await page.addScriptTag({ content: ras + '\nwindow.rasterizeSvg = rasterizeSvg;' });
const res = await page.evaluate(async () => {
  await document.fonts.ready;
  const fabric = { preto: '#17171a', branco: '#f5f5f2', offwhite: '#e8e0cd', 'verde-musgo': '#4a5036', marrom: '#5b4134' };
  const o = {};
  for (const el of document.querySelectorAll('[data-tex]')) {
    const cv = await window.rasterizeSvg(el.querySelector(':scope > svg'), 1024, fabric[el.dataset.bg]);
    o[el.dataset.tex] = cv.toDataURL('image/png');
  }
  return o;
});
for (const [k, v] of Object.entries(res)) fs.writeFileSync(`${out}/${k}.png`, Buffer.from(v.split(',')[1], 'base64'));
console.log(Object.keys(res).length, 'texturas');
await browser.close();
