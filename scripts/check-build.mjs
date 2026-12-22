#!/usr/bin/env node
// 빌드 산출물 검사: npm run check:build (astro build 뒤에 실행)
// 기획 F1·F2·F3·F5 수용 기준을 dist/ 에서 직접 확인한다.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import { SITE, absoluteUrl } from '../site.config.mjs';
import { findForbidden } from '../src/lib/rules.mjs';
import { charLength, SUMMARY_MIN, SUMMARY_MAX } from '../src/lib/schema.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const CONTENT_DIR = join(ROOT, 'content', 'projects');

const failures = [];
const passes = [];
const fail = (msg) => failures.push(msg);
const pass = (msg) => passes.push(msg);

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const attr = (html, re) => html.match(re)?.[1] ?? null;
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");

/** 화면·JSON-LD에 실제로 보이는 텍스트 (style 제거, 태그 제거, 속성 값 제외) */
function visibleText(html) {
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n');
  const metas = [...html.matchAll(/<meta (?:name|property)="(?:description|og:[a-z_:]+|twitter:[a-z]+)" content="([^"]*)"/g)].map((m) => m[1]);
  const title = attr(html, /<title>([^<]*)<\/title>/) ?? '';
  const body = html
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<[^>]+>/g, '\n');
  return decode([title, ...metas, body, ld].join('\n'));
}

if (!existsSync(DIST)) {
  console.error('✗ dist/가 없습니다. 먼저 npm run build');
  process.exit(1);
}

// ----- 원고 목록 (public / hidden) -----
const manuscripts = readdirSync(CONTENT_DIR)
  .filter((f) => f.endsWith('.md'))
  .map((f) => {
    const raw = readFileSync(join(CONTENT_DIR, f), 'utf8');
    return yaml.load(raw.match(/^---\r?\n([\s\S]*?)\r?\n---/)[1]);
  });
const publicOnes = manuscripts.filter((m) => m.visibility === 'public');
const hiddenOnes = manuscripts.filter((m) => m.visibility === 'hidden');

const files = walk(DIST);
const htmlFiles = files.filter((f) => f.endsWith('.html'));
const rel = (f) => relative(DIST, f);

// ----- F1: 정적 파일만, 페이지 수, hidden 제외 -----
const serverish = files.filter((f) => /\.(mjs|cjs|js|ts|map)$/.test(f) || rel(f).startsWith('_worker') || rel(f).startsWith('server'));
serverish.length ? fail(`F1 서버·스크립트 파일이 있습니다: ${serverish.map(rel).join(', ')}`) : pass('F1 dist에 JS·서버 코드 파일 0개');

const detailPages = htmlFiles.filter((f) => /^projects\/[^/]+\/index\.html$/.test(rel(f)));
detailPages.length === publicOnes.length
  ? pass(`F1 public 원고 ${publicOnes.length}개 = 상세 페이지 ${detailPages.length}개`)
  : fail(`F1 public 원고 ${publicOnes.length}개 ≠ 상세 페이지 ${detailPages.length}개`);
for (const m of publicOnes) {
  if (!existsSync(join(DIST, 'projects', m.slug, 'index.html'))) fail(`F1 public 원고의 페이지 없음: ${m.slug}`);
}

const textFiles = files.filter((f) => /\.(html|xml|txt|svg)$/.test(f));
for (const m of hiddenOnes) {
  const leaks = textFiles.filter((f) => {
    const t = readFileSync(f, 'utf8');
    return t.includes(m.slug) || t.includes(m.title);
  });
  leaks.length ? fail(`F1 hidden 원고(${m.slug})가 산출물에 보입니다: ${leaks.map(rel).join(', ')}`) : pass(`F1 hidden 원고 ${m.slug}: 페이지·홈·sitemap·llms 어디에도 없음`);
}

// ----- 페이지별 검사 -----
const titles = new Map();
const descs = new Map();
for (const f of htmlFiles) {
  const name = rel(f);
  const html = readFileSync(f, 'utf8');
  const is404 = name === '404.html';

  // F1: 외부 스크립트·폰트·스타일시트·분석·광고 0건, 클라이언트 JS 0건
  const scripts = [...html.matchAll(/<script\b([^>]*)>/g)].map((m) => m[1]);
  const nonLd = scripts.filter((a) => !/type="application\/ld\+json"/.test(a));
  if (nonLd.length) fail(`F1 ${name}: JSON-LD 외 <script> ${nonLd.length}개`);
  if (/<link[^>]+rel="(?:stylesheet|preload|modulepreload|preconnect|dns-prefetch)"/.test(html)) fail(`F1 ${name}: 외부 리소스 <link> 있음`);
  if (/\b(?:src|srcset)="https?:/.test(html) || /@import|url\(\s*['"]?https?:/.test(html)) fail(`F1 ${name}: 외부 src/url 리소스 있음`);
  if (/googletagmanager|google-analytics|gtag\(|adsbygoogle|googlesyndication|doubleclick/i.test(html)) fail(`F1 ${name}: 분석·광고 코드 흔적`);
  if (/\son[a-z]+="/i.test(html)) fail(`F1 ${name}: 인라인 이벤트 핸들러(JS) 있음`);

  // F1: 내부 링크는 base 포함
  for (const m of html.matchAll(/\bhref="(\/[^"]*)"/g)) {
    if (!m[1].startsWith(SITE.base)) fail(`F1 ${name}: base 없는 내부 링크 ${m[1]}`);
    else {
      const target = m[1].slice(SITE.base.length).split('#')[0];
      const path = target === '' ? 'index.html' : target.endsWith('/') ? `${target}index.html` : target;
      if (!existsSync(join(DIST, path))) fail(`F1 ${name}: 깨진 내부 링크 ${m[1]}`);
    }
  }
  // F3: 외부 링크 rel="noopener"
  for (const m of html.matchAll(/<a\b[^>]*href="https?:[^"]*"[^>]*>/g)) {
    if (!/rel="[^"]*noopener/.test(m[0])) fail(`F3 ${name}: noopener 없는 외부 링크 ${m[0]}`);
  }

  // F5: lang, viewport, title, description, canonical, og, twitter
  if (!/<html lang="ko"/.test(html)) fail(`F5 ${name}: <html lang="ko"> 없음`);
  if (!/<meta name="viewport" content="width=device-width, initial-scale=1">/.test(html)) fail(`F5 ${name}: viewport 없음`);
  const title = decode(attr(html, /<title>([^<]*)<\/title>/) ?? '');
  const tl = charLength(title);
  if (tl < 30 || tl > 60) fail(`F5 ${name}: title ${tl}자 (30~60) "${title}"`);
  if (titles.has(title)) fail(`F5 ${name}: title 중복 (${titles.get(title)})`);
  titles.set(title, name);
  const desc = decode(attr(html, /<meta name="description" content="([^"]*)"/) ?? '');
  const dl = charLength(desc);
  if (dl < SUMMARY_MIN || dl > SUMMARY_MAX) fail(`F5 ${name}: description ${dl}자 (80~150)`);
  if (descs.has(desc)) fail(`F5 ${name}: description 중복 (${descs.get(desc)})`);
  descs.set(desc, name);
  for (const p of ['og:title', 'og:description', 'og:url', 'og:type']) {
    if (!html.includes(`property="${p}"`)) fail(`F5 ${name}: ${p} 없음`);
  }
  if (!html.includes('name="twitter:card"')) fail(`F5 ${name}: twitter:card 없음`);
  if (SITE.ogImage && !html.includes('property="og:image"')) fail(`F5 ${name}: og:image 없음`);

  const robots = attr(html, /<meta name="robots" content="([^"]*)"/);
  const canonical = attr(html, /<link rel="canonical" href="([^"]*)"/);
  if (is404) {
    if (!robots?.includes('noindex')) fail('F5 404.html: noindex가 있어야 합니다(의도된 유일한 noindex)');
  } else {
    if (robots?.includes('noindex')) fail(`F5 ${name}: 의도치 않은 noindex`);
    const expected = absoluteUrl(name.replace(/index\.html$/, ''));
    if (canonical !== expected) fail(`F5 ${name}: canonical ${canonical} ≠ ${expected}`);
    const ogUrl = attr(html, /<meta property="og:url" content="([^"]*)"/);
    if (ogUrl !== expected) fail(`F5 ${name}: og:url ${ogUrl} ≠ ${expected}`);
  }

  // F5: JSON-LD 파싱 + 화면에 없는 값(평점·가격·다운로드) 금지
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      const ld = JSON.parse(m[1]);
      const s = JSON.stringify(ld);
      if (/aggregateRating|"offers"|"price"|interactionStatistic|downloadCount|ratingValue/.test(s)) fail(`F5 ${name}: JSON-LD에 화면에 없는 값(평점·가격·다운로드)`);
    } catch (e) {
      fail(`F5 ${name}: JSON-LD 파싱 실패 ${e.message}`);
    }
  }

  // 공개 금지 패턴 (보이는 텍스트 + 메타 + JSON-LD, URL 제외)
  for (const hit of findForbidden(visibleText(html))) fail(`금지 ${name}: ${hit.label} — "${hit.match}"`);
}
pass(`F5 HTML ${htmlFiles.length}개: lang·viewport·title(30~60, 고유)·description(80~150, 고유)·canonical·OG·twitter 검사`);

// ----- F2: 홈 -----
const home = readFileSync(join(DIST, 'index.html'), 'utf8');
const launchedIdx = home.indexOf('id="launched"');
const devIdx = home.indexOf('id="in-development"');
const launched = publicOnes.filter((m) => m.status === 'launched').sort((a, b) => a.order - b.order);
const dev = publicOnes.filter((m) => m.status === 'in_development').sort((a, b) => a.order - b.order);
if (launchedIdx < 0) fail('F2 홈: 출시 섹션 없음');
if (dev.length && !(devIdx > launchedIdx)) fail('F2 홈: 개발 중 섹션이 출시 섹션 뒤에 없음');
if (!dev.length && devIdx >= 0) fail('F2 홈: 개발 중 0건인데 섹션이 있음');
const order = [...home.matchAll(/class="project-title"><a href="[^"]*projects\/([^/]+)\//g)].map((m) => m[1]);
const expectedOrder = [...launched, ...dev].map((m) => m.slug);
JSON.stringify(order) === JSON.stringify(expectedOrder)
  ? pass(`F2 홈 카드 순서 = 출시 → 개발 중, order 순 (${order.join(', ')})`)
  : fail(`F2 홈 카드 순서 ${order.join(',')} ≠ ${expectedOrder.join(',')}`);
const inv = home.match(/<dt>출시<\/dt>\s*<dd>(\d+)건<\/dd>/);
inv && Number(inv[1]) === launched.length ? pass(`F2 요약 줄 출시 ${launched.length}건(원고에서 계산)`) : fail('F2 요약 줄 출시 개수 불일치');
if (dev.length) {
  const invDev = home.match(/<dt>개발 중<\/dt>\s*<dd>(\d+)건<\/dd>/);
  invDev && Number(invDev[1]) === dev.length ? pass(`F2 요약 줄 개발 중 ${dev.length}건(원고에서 계산)`) : fail('F2 요약 줄 개발 중 개수 불일치');
}
// 개발 중 섹션에 스토어 링크 없음 (홈 카드 전체에 스토어 링크가 없어야 함)
if (/apps\.apple\.com|play\.google\.com/.test(home.replace(/<script[\s\S]*?<\/script>/g, ''))) fail('F2 홈 화면에 스토어 링크가 있습니다(상세에서만 노출)');
else pass('F2 홈 카드에 스토어 링크 0건');
const faqCount = (home.match(/class="faq-item"/g) ?? []).length;
faqCount === 3 ? pass('F2 FAQ 3개') : fail(`F2 FAQ ${faqCount}개 (3개여야 함)`);

// ----- F3: 상세 -----
const H = ['프로젝트 소개', '작업 범위', '주요 기능', '기술적 주안점', '기술 스택'];
for (const m of publicOnes) {
  const html = readFileSync(join(DIST, 'projects', m.slug, 'index.html'), 'utf8');
  const body = html.split('class="article-body"')[1]?.split('</article>')[0] ?? '';
  const h2 = [...body.matchAll(/<h2[^>]*>([^<]*)<\/h2>/g)].map((x) => x[1]);
  if (JSON.stringify(h2) !== JSON.stringify(H)) fail(`F3 ${m.slug}: 본문 제목 ${h2.join('/')}`);
  // summary가 헤더 바로 다음 첫 문단
  const afterHeader = (html.split('class="detail-header"')[1] ?? '').split('</header>').slice(1).join('</header>');
  const firstP = afterHeader.match(/<p class="lead-summary">([^<]*)<\/p>/);
  if (!firstP || decode(firstP[1]) !== m.summary || afterHeader.indexOf('lead-summary') > afterHeader.indexOf('article-body')) fail(`F3 ${m.slug}: summary가 첫 문단이 아님`);
  // 링크 버튼 = null 아닌 링크만, 개발 중이면 0개
  const btns = [...html.matchAll(/<a class="btn [^"]*" href="([^"]+)"/g)].map((x) => decode(x[1]));
  const expected = m.status === 'launched' ? Object.values(m.links).filter(Boolean) : [];
  if (btns.length !== expected.length || !expected.every((u) => btns.includes(u))) fail(`F3 ${m.slug}: 링크 버튼 ${btns.length}개, 기대 ${expected.length}개`);
  // 출시일: null이면 숨김
  const hasReleased = /첫 출시<\/dt>/.test(html);
  if (Boolean(m.released_at) !== hasReleased) fail(`F3 ${m.slug}: 출시일 표시(${hasReleased})가 released_at(${m.released_at})과 다름`);
  // 다른 프로젝트 1~3
  const rel3 = (html.split('id="related-title"')[1] ?? '').match(/class="related-card"/g)?.length ?? 0;
  if (rel3 < 1 || rel3 > 3) fail(`F3 ${m.slug}: 다른 프로젝트 ${rel3}개`);
  // 이미지: 있으면 alt 필수
  for (const img of html.matchAll(/<img\b[^>]*>/g)) if (!/\balt="[^"]+"/.test(img[0])) fail(`F3 ${m.slug}: alt 없는 이미지`);
}
pass(`F3 상세 ${publicOnes.length}개: 제목 5개 순서·summary 첫 문단·링크 버튼·출시일·다른 프로젝트 1~3·이미지 alt 검사`);

// 이미지 200KB 이하
for (const f of files.filter((x) => /\.(png|jpe?g|webp|gif|avif)$/i.test(x))) {
  if (statSync(f).size > 200 * 1024) fail(`F3 이미지 200KB 초과: ${rel(f)}`);
}

// ----- F5: sitemap, robots, llms -----
const sitemap = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).sort();
const expectLocs = [absoluteUrl(''), ...publicOnes.map((m) => absoluteUrl(`projects/${m.slug}/`))].sort();
JSON.stringify(locs) === JSON.stringify(expectLocs) ? pass(`F5 sitemap.xml = 홈 + public 상세 ${publicOnes.length}개 (base 포함 절대 URL)`) : fail(`F5 sitemap 불일치: ${locs.join(', ')}`);
existsSync(join(DIST, 'robots.txt')) ? fail('F5 robots.txt가 있습니다(하위 경로 사이트는 만들지 않음)') : pass('F5 robots.txt 없음(하위 경로 사이트 규칙)');
existsSync(join(DIST, 'CNAME')) ? fail('CNAME 파일이 있습니다(금지)') : pass('CNAME 없음');
const llms = existsSync(join(DIST, 'llms.txt')) ? readFileSync(join(DIST, 'llms.txt'), 'utf8') : '';
llms && publicOnes.every((m) => llms.includes(absoluteUrl(`projects/${m.slug}/`))) ? pass('F5 llms.txt에 public 페이지 전부') : fail('F5 llms.txt 누락');
for (const hit of findForbidden(llms)) fail(`금지 llms.txt: ${hit.label} — "${hit.match}"`);
for (const hit of findForbidden(sitemap)) fail(`금지 sitemap.xml: ${hit.label} — "${hit.match}"`);

// ----- 결과 -----
for (const p of passes) console.log(`✓ ${p}`);
for (const f of failures) console.error(`✗ ${f}`);
console.log(`\n빌드 검사: 통과 ${passes.length}항목, 실패 ${failures.length}건`);
process.exit(failures.length ? 1 : 0);
