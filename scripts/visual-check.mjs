#!/usr/bin/env node
// 화면 확인(선택 도구): dist/를 로컬 임시 서버로 띄우고 헤드리스 Chrome으로
// 폭(360·1024) × 색 모드(라이트·다크)별 가로 스크롤 여부를 재고 스크린샷을 남긴다.
// 사용: npm run build && node scripts/visual-check.mjs [출력 폴더, 기본 .visual]
// 외부 의존성 없음 (Node 22+ 내장 WebSocket + Chrome DevTools Protocol).
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, writeFileSync, statSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { SITE } from '../site.config.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const OUT = join(ROOT, process.argv[2] ?? '.visual');
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PAGES = ['', 'projects/strike_log_app/', 'projects/hiit_interval_timer/', 'projects/saju_web/', 'nope/'];
const WIDTHS = [360, 1024];
const SCHEMES = ['light', 'dark'];
const TYPES = { '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8' };

// GitHub Pages처럼 base 아래로 dist를 서빙, 없는 경로는 404.html
const server = createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (!url.startsWith(SITE.base)) return res.writeHead(404).end();
  let p = join(DIST, url.slice(SITE.base.length));
  if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
  if (!existsSync(p)) {
    res.writeHead(404, { 'content-type': TYPES['.html'] });
    return res.end(readFileSync(join(DIST, '404.html')));
  }
  res.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream' });
  res.end(readFileSync(p));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;

const profile = mkdtempSync(join(tmpdir(), 'pw-chrome-'));
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', `--user-data-dir=${profile}`, '--remote-debugging-port=0', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
// 어느 단계에서든 멈추면 90초 뒤 정리하고 실패로 끝낸다
const watchdog = setTimeout(() => {
  console.error('✗ 화면 확인 시간 초과(90초). Chrome이 이 환경에서 실행되지 않을 수 있습니다 — 일반 터미널에서 다시 실행하세요.');
  chrome.kill('SIGKILL');
  process.exit(2);
}, 90000);
watchdog.unref();
const wsUrl = await new Promise((resolve, reject) => {
  let buf = '';
  chrome.on('exit', (code) => reject(new Error(`Chrome이 바로 종료됨(code ${code})`)));
  chrome.on('error', reject);
  chrome.stderr.on('data', (d) => {
    buf += d;
    const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
    if (m) resolve(m[1]);
  });
  setTimeout(() => reject(new Error('Chrome 시작 시간 초과')), 15000);
}).catch((e) => {
  console.error(`✗ ${e.message}`);
  server.close();
  process.exit(2);
});

const ws = new WebSocket(wsUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0;
const pending = new Map();
const events = [];
ws.addEventListener('message', (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  } else events.push(msg);
});
const send = (method, params = {}, sessionId) =>
  new Promise((resolve, reject) => {
    const mid = ++id;
    pending.set(mid, (m) => (m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result)));
    ws.send(JSON.stringify({ id: mid, method, params, sessionId }));
  });

const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const s = (m, p) => send(m, p, sessionId);
await s('Page.enable');
await s('Runtime.enable');

mkdirSync(OUT, { recursive: true });
const rows = [];
let bad = 0;
for (const width of WIDTHS) {
  for (const scheme of SCHEMES) {
    await s('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: width < 768 });
    await s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] });
    for (const page of PAGES) {
      await s('Page.navigate', { url: `${origin}${SITE.base}${page}` });
      await new Promise((r) => setTimeout(r, 400));
      const { result } = await s('Runtime.evaluate', {
        returnByValue: true,
        expression: `(() => ({
          sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
          h: document.documentElement.scrollHeight, title: document.title,
          bg: getComputedStyle(document.body).backgroundColor,
          scripts: [...document.scripts].filter(x => x.type !== 'application/ld+json').length,
          wide: [...document.querySelectorAll('body *')].filter(el => el.getBoundingClientRect().right > document.documentElement.clientWidth + 1 && !el.closest('table')).map(el => el.tagName + '.' + el.className).slice(0, 5)
        }))()`,
      });
      const v = result.value;
      const overflow = v.sw > v.cw;
      if (overflow || v.scripts) bad++;
      const name = `${(page || 'home').replace(/\//g, '_').replace(/_$/, '')}-${width}-${scheme}.png`;
      await s('Emulation.setDeviceMetricsOverride', { width, height: Math.min(v.h, 6000), deviceScaleFactor: 1, mobile: width < 768 });
      const shot = await s('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(OUT, name), Buffer.from(shot.data, 'base64'));
      await s('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: width < 768 });
      rows.push({ page: page || '(home)', width, scheme, scrollWidth: v.sw, clientWidth: v.cw, overflow, bg: v.bg, js: v.scripts, wide: v.wide.join(' '), shot: name });
    }
  }
}

console.log('| 페이지 | 폭 | 모드 | scrollWidth/clientWidth | 가로 스크롤 | 배경색 | JS | 스크린샷 |');
console.log('|---|---|---|---|---|---|---|---|');
for (const r of rows) console.log(`| ${r.page} | ${r.width} | ${r.scheme} | ${r.scrollWidth}/${r.clientWidth} | ${r.overflow ? '있음 ✗ ' + r.wide : '없음'} | ${r.bg} | ${r.js} | ${r.shot} |`);
console.log(`\n${rows.length}개 화면 중 문제 ${bad}개 · 스크린샷: ${OUT}`);

ws.close();
chrome.kill();
server.close();
rmSync(profile, { recursive: true, force: true });
process.exit(bad ? 1 : 0);
