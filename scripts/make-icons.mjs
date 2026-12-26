// Icônes PNG et image de partage à partir de favicon.svg. Demande Playwright (celui de xuehanyu-org suffit) :
//   node scripts/make-icons.mjs ../xuehanyu-org/node_modules/playwright/index.mjs
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './lib.mjs';

const { chromium } = await import(pathToFileURL(path.resolve(process.argv[2])).href);
const at = f => path.join(ROOT, f), svg = fs.readFileSync(at('favicon.svg'), 'utf8'), square = svg.replace(' rx="15"', ''), inner = svg.replace(/<rect[^>]*>/, '');
const b64 = (f, type) => `data:${type};base64,${fs.readFileSync(at(f)).toString('base64')}`;
const browser = await chromium.launch(), page = await browser.newPage();
const shoot = async (file, w, h, html, transparent) => { await page.setViewportSize({ width: w, height: h }); await page.setContent(`<style>*{margin:0;box-sizing:border-box}svg{display:block}</style>${html}`); await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: at(file), omitBackground: transparent }); };
for (const n of [192, 512]) await shoot(`icon-${n}.png`, n, n, svg.replace('<svg ', `<svg width="${n}" height="${n}" `), true);
await shoot('apple-touch-icon.png', 180, 180, square.replace('<svg ', '<svg width="180" height="180" '));
await shoot('icon-maskable-512.png', 512, 512, `<div style="width:512px;height:512px;background:#2a3c98;display:grid;place-items:center">${inner.replace('<svg ', '<svg width="400" height="400" ')}</div>`);
await shoot('social.png', 1200, 630, `<style>@font-face{font-family:M;src:url(${b64('fonts/manrope-latin-wght-normal.woff2', 'font/woff2')});font-weight:200 800}
  body{width:1200px;height:630px;background:#eef2fa;position:relative;font-family:M;color:#161a33;padding:80px;display:flex;flex-direction:column;justify-content:center}
  body::before{content:'';position:absolute;inset:0;z-index:-1;background:url(${b64('batik.svg', 'image/svg+xml')}) 0 0/340px;opacity:.2}
  .p{display:flex;gap:28px;margin-top:54px}.p div{width:190px;background:#fff;border-radius:28px;padding:16px 12px 20px;text-align:center;font-weight:800;font-size:30px}.p img{width:140px;height:140px;object-fit:contain}</style>
  <div style="display:flex;align-items:center;gap:28px">${svg.replace('<svg ', '<svg width="120" height="120" ')}<div><div style="font-size:88px;font-weight:800;letter-spacing:-4px;color:#2a3c98;line-height:1">bahasa melayu</div><div style="font-size:38px;font-weight:650;margin-top:10px">Apprendre le malais librement</div></div></div>
  <div class="p">${['epal', 'kucing', 'payung', 'buku', 'kapal-terbang'].filter(w => fs.existsSync(at(`assets/img/${w}.webp`))).map(w => `<div><img src="${b64(`assets/img/${w}.webp`, 'image/webp')}"><br>${w.replace('-', ' ')}</div>`).join('')}</div>`);
await browser.close();
console.log('icônes écrites');
