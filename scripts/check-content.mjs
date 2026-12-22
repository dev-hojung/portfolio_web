#!/usr/bin/env node
// 원고 검사: npm run check:content [-- --self-test | --links]
//  - 기본: content/projects/*.md 의 frontmatter 스키마, 본문 제목 5개 순서, 공개 금지 패턴, 상태 왜곡 검사
//  - --self-test: 정상 원고를 일부러 틀리게 바꾼 사본(규칙별 1개 이상)이 모두 실패하는지 확인
//  - --links: 원고의 외부 링크 HTTP 상태를 표로 출력 (게시 전 확인용, 네트워크 필요)
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import { z } from 'astro/zod';
import { makeProjectSchema, REQUIRED_HEADINGS, LINK_KEYS } from '../src/lib/schema.mjs';
import { findForbidden, IN_DEV_FORBIDDEN } from '../src/lib/rules.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT_DIR = join(ROOT, 'content', 'projects');
const schema = makeProjectSchema(z);

/** md 원문 → { data, body, bodyStartLine } (frontmatter가 없거나 깨지면 예외) */
export function splitFrontmatter(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) throw new Error('frontmatter(--- ... ---)가 없습니다');
  const data = yaml.load(m[1]) // Astro와 같은 기본 스키마: 따옴표 없는 날짜는 Date가 되어 스키마에서 걸린다;
  const bodyStartLine = m[0].split('\n').length; // 본문 첫 줄 번호 - 1
  return { data, body: raw.slice(m[0].length), bodyStartLine: bodyStartLine - 1, fmText: m[1] };
}

/**
 * 원고 1편 검사. 오류 목록을 돌려준다.
 * @returns {{rule:string, line:number|null, message:string}[]}
 */
export function checkManuscript(raw, fileName = 'manuscript.md') {
  const errors = [];
  const add = (rule, line, message) => errors.push({ rule, line, message });
  let parsed;
  try {
    parsed = splitFrontmatter(raw);
  } catch (e) {
    add('frontmatter', 1, e.message);
    return errors;
  }
  const { data, body, bodyStartLine, fmText } = parsed;

  // 1) 스키마
  const result = schema.safeParse(data);
  if (!result.success) {
    for (const issue of result.error.issues) add('schema', null, `${issue.path.join('.') || '(root)'}: ${issue.message}`);
  }
  if (data && typeof data === 'object' && data.slug && `${data.slug}.md` !== fileName) {
    add('schema', null, `slug(${data.slug})와 파일 이름(${fileName})이 다릅니다`);
  }

  // 2) 본문 제목 5개: 정확히 이 순서, 그 밖의 h1·h2 없음
  const h2 = [];
  body.split('\n').forEach((line, i) => {
    if (/^#\s/.test(line)) add('headings', bodyStartLine + i + 1, `본문에 h1(#)을 쓰지 않습니다(제목은 title): ${line}`);
    const m = line.match(/^##\s+(.+?)\s*$/);
    if (m) h2.push(m[1]);
  });
  if (JSON.stringify(h2) !== JSON.stringify(REQUIRED_HEADINGS)) {
    add('headings', null, `본문 h2는 [${REQUIRED_HEADINGS.join(' / ')}] 순서여야 합니다. 현재: [${h2.join(' / ')}]`);
  }

  // 3) 원시 HTML·스크립트 금지 (공개 페이지에 그대로 들어감)
  body.split('\n').forEach((line, i) => {
    if (/<\s*(script|iframe|style|img|link)\b/i.test(line)) add('raw-html', bodyStartLine + i + 1, `원고에 HTML 태그를 넣지 않습니다: ${line.trim()}`);
  });

  // 4) 공개 금지 패턴 (frontmatter의 links 값은 검증된 URL이라 stripUrls로 제외됨)
  for (const hit of findForbidden(fmText, { lineOffset: 1 })) add(`forbidden:${hit.id}`, hit.line, `${hit.label} — "${hit.match}"`);
  for (const hit of findForbidden(body, { lineOffset: bodyStartLine })) add(`forbidden:${hit.id}`, hit.line, `${hit.label} — "${hit.match}"`);

  // 5) 상태 왜곡: 개발 중 원고의 출시 표현
  if (data?.status === 'in_development') {
    `${fmText}\n${body}`.split('\n').forEach((line, i) => {
      const m = line.match(IN_DEV_FORBIDDEN);
      if (m) add('status', null, `개발 중 원고에 출시 표현이 있습니다: "${m[0]}" (${line.trim().slice(0, 40)})`);
    });
  }
  return errors;
}

function listManuscripts() {
  return readdirSync(CONTENT_DIR)
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map((f) => ({ file: f, path: join(CONTENT_DIR, f), raw: readFileSync(join(CONTENT_DIR, f), 'utf8') }));
}

function runCheck() {
  const files = listManuscripts();
  let failed = 0;
  const slugs = new Map();
  const orders = new Map();
  for (const { file, raw } of files) {
    const errors = checkManuscript(raw, file);
    try {
      const { data } = splitFrontmatter(raw);
      if (slugs.has(data.slug)) errors.push({ rule: 'schema', line: null, message: `slug 중복: ${slugs.get(data.slug)}` });
      slugs.set(data.slug, file);
      if (data.visibility === 'public') {
        const key = `${data.status}:${data.order}`;
        if (orders.has(key)) errors.push({ rule: 'schema', line: null, message: `같은 상태 안 order 중복: ${orders.get(key)}` });
        orders.set(key, file);
      }
    } catch {
      /* frontmatter 오류는 이미 보고됨 */
    }
    if (errors.length) {
      failed++;
      for (const e of errors) console.error(`✗ content/projects/${file}${e.line ? `:${e.line}` : ''} [${e.rule}] ${e.message}`);
    } else {
      console.log(`✓ content/projects/${file}`);
    }
  }
  if (files.length === 0) {
    console.error('✗ 원고가 0개입니다');
    process.exit(1);
  }
  console.log(`\n원고 ${files.length}개 중 실패 ${failed}개`);
  process.exit(failed ? 1 : 0);
}

// ----- self-test: 정상 원고에서 규칙별로 하나씩 망가뜨린 사본이 모두 실패해야 한다 -----
function mutateFm(raw, from, to) {
  if (!raw.includes(from)) throw new Error(`self-test 준비 실패: "${from}"이 기준 원고에 없습니다`);
  return raw.replace(from, to);
}
function appendBody(raw, text) {
  return raw.replace('## 기술 스택', `${text}\n\n## 기술 스택`);
}

export function selfTestCases(launchedRaw, devRaw) {
  return [
    // 스키마
    ['schema: 필수 필드 누락(summary)', 'schema', launchedRaw.replace(/^summary:.*\n/m, '')],
    ['schema: 알 수 없는 필드', 'schema', mutateFm(launchedRaw, 'order: 1\n', 'order: 1\nrevenue_note: x\n')],
    ['schema: 잘못된 status', 'schema', mutateFm(launchedRaw, 'status: launched', 'status: released')],
    ['schema: 형식이 틀린 날짜', 'schema', mutateFm(launchedRaw, 'updated_at: "2026-12-22"', 'updated_at: 2026/12/22')],
    ['schema: 따옴표 없는 ISO 날짜', 'schema', mutateFm(launchedRaw, 'updated_at: "2026-12-22"', 'updated_at: 2026-12-22')],
    ['schema: tagline 60자 초과', 'schema', launchedRaw.replace(/^tagline:.*$/m, `tagline: ${'가'.repeat(61)}`)],
    ['schema: summary 80자 미만', 'schema', launchedRaw.replace(/^summary:.*$/m, 'summary: 너무 짧은 요약입니다.')],
    ['schema: http 링크', 'schema', mutateFm(launchedRaw, 'https://apps.apple.com/', 'http://apps.apple.com/')],
    ['schema: 스토어 링크 있는데 플랫폼 없음', 'schema', mutateFm(launchedRaw, 'platforms: [ios, android]', 'platforms: [android]')],
    ['schema: slug와 파일 이름 불일치', 'schema', mutateFm(launchedRaw, 'slug: strike_log_app', 'slug: other_app')],
    // 제목
    ['headings: 제목 누락', 'headings', launchedRaw.replace('## 기술적 주안점', '## 고민한 점')],
    ['headings: 제목 순서 바뀜', 'headings', launchedRaw.replace('## 작업 범위', '## __TMP__').replace('## 주요 기능', '## 작업 범위').replace('## __TMP__', '## 주요 기능')],
    ['headings: 본문 h1', 'headings', appendBody(launchedRaw, '# 큰 제목')],
    ['raw-html: script 태그', 'raw-html', appendBody(launchedRaw, '<script>alert(1)</script>')],
    // 공개 금지 패턴 (패턴별)
    ['forbidden: 광고 ID', 'forbidden:ad-id', appendBody(launchedRaw, '광고 단위 ca-app-pub-0000000000000000/0000000000')],
    ['forbidden: 퍼블리셔 번호', 'forbidden:ad-publisher', appendBody(launchedRaw, '계정 pub-1234567890123456')],
    ['forbidden: 금액', 'forbidden:money-dollar', appendBody(launchedRaw, '월 $12 벌었습니다')],
    ['forbidden: eCPM', 'forbidden:money-ecpm', appendBody(launchedRaw, 'eCPM 개선')],
    ['forbidden: DAU', 'forbidden:money-dau', appendBody(launchedRaw, 'DAU 1,000')],
    ['forbidden: 수익', 'forbidden:money-revenue', appendBody(launchedRaw, '광고 수익화')],
    ['forbidden: 매출', 'forbidden:money-sales', appendBody(launchedRaw, '매출 증가')],
    ['forbidden: 운영비', 'forbidden:money-cost', appendBody(launchedRaw, '월 운영비 절감')],
    ['forbidden: 이메일', 'forbidden:pii-email', appendBody(launchedRaw, '문의 someone@example.com')],
    ['forbidden: 전화번호', 'forbidden:pii-phone', appendBody(launchedRaw, '연락처 010-1234-5678')],
    ['forbidden: 로컬 경로', 'forbidden:internal-path', appendBody(launchedRaw, '경로 /Users/someone/develop')],
    ['forbidden: 업무 번호', 'forbidden:internal-ticket', appendBody(launchedRaw, '관련 업무 #441 참고')],
    ['forbidden: 패키지 ID(본문)', 'forbidden:internal-package', appendBody(launchedRaw, '패키지 com.example.app')],
    ['forbidden: 내부 호칭', 'forbidden:internal-owner', appendBody(launchedRaw, '대표 승인 후 진행')],
    ['forbidden: 사내 시스템', 'forbidden:internal-company', appendBody(launchedRaw, 'AI 컴퍼니가 만들었습니다')],
    ['forbidden: 비밀 파일', 'forbidden:internal-secret', appendBody(launchedRaw, 'key.properties 설정')],
    ['forbidden: 최고', 'forbidden:claim-best-ko', appendBody(launchedRaw, '최고의 앱')],
    ['forbidden: 1위', 'forbidden:claim-rank', appendBody(launchedRaw, '스토어 1위')],
    ['forbidden: 최초', 'forbidden:claim-first', appendBody(launchedRaw, '국내 최초')],
    ['forbidden: 유일', 'forbidden:claim-only', appendBody(launchedRaw, '유일한 앱')],
    ['forbidden: best', 'forbidden:claim-best-en', appendBody(launchedRaw, 'The best timer')],
    ['forbidden: No.1', 'forbidden:claim-no1', appendBody(launchedRaw, 'No.1 앱')],
    ['forbidden: 다른 게임 이름', 'forbidden:claim-trademark', appendBody(launchedRaw, 'Helix Jump 스타일')],
    ['forbidden: 다운로드 수', 'forbidden:claim-downloads', appendBody(launchedRaw, '다운로드 10만')],
    ['forbidden: 평점', 'forbidden:claim-rating', appendBody(launchedRaw, '평점 4.9')],
    ['forbidden: 검수 주장', 'forbidden:claim-expert', appendBody(launchedRaw, '전문가 검수 완료')],
    ['forbidden: frontmatter 안 금지어', 'forbidden:claim-best-ko', launchedRaw.replace(/^tagline:.*$/m, 'tagline: 최고의 볼링 기록 앱')],
    // 상태 왜곡
    ['status: 개발 중인데 스토어 링크', 'schema', mutateFm(devRaw, '  app_store: null', '  app_store: https://apps.apple.com/app/id1')],
    ['status: 개발 중인데 플랫폼', 'schema', mutateFm(devRaw, 'platforms: []', 'platforms: [ios]')],
    ['status: 개발 중인데 출시일', 'schema', mutateFm(devRaw, 'released_at: null', 'released_at: "2026-12-01"')],
    ['status: 개발 중 원고의 출시 표현', 'status', appendBody(devRaw, 'App Store에 출시했습니다.')],
    ['frontmatter: 구분선 없음', 'frontmatter', launchedRaw.replace(/^---\n/, '')],
  ];
}

function runSelfTest() {
  const launchedRaw = readFileSync(join(CONTENT_DIR, 'strike_log_app.md'), 'utf8');
  const devRaw = readFileSync(join(CONTENT_DIR, 'hiit_interval_timer.md'), 'utf8');
  // 기준 원고는 통과해야 한다
  const baseErrors = [...checkManuscript(launchedRaw, 'strike_log_app.md'), ...checkManuscript(devRaw, 'hiit_interval_timer.md')];
  if (baseErrors.length) {
    console.error('✗ self-test 기준 원고가 이미 실패합니다:', baseErrors);
    process.exit(1);
  }
  const cases = selfTestCases(launchedRaw, devRaw);
  let bad = 0;
  for (const [name, expectRule, raw] of cases) {
    const file = name.startsWith('status:') ? 'hiit_interval_timer.md' : 'strike_log_app.md';
    const errors = checkManuscript(raw, file);
    const ok = errors.some((e) => e.rule === expectRule);
    if (ok) console.log(`✓ 기대대로 실패: ${name} [${expectRule}]`);
    else {
      bad++;
      console.error(`✗ 실패해야 하는데 통과/다른 규칙: ${name} (기대 ${expectRule}, 실제 ${errors.map((e) => e.rule).join(',') || '없음'})`);
    }
  }
  console.log(`\nself-test ${cases.length}건 중 기대대로 실패 ${cases.length - bad}건`);
  process.exit(bad ? 1 : 0);
}

// ----- --links: 외부 링크 상태표 -----
async function runLinks() {
  const { SITE } = await import('../site.config.mjs');
  const rows = [];
  const targets = [
    ['(사이트)', 'github', SITE.githubUrl],
    ['(사이트)', 'policies', SITE.policiesUrl],
  ];
  for (const { file, raw } of listManuscripts()) {
    const { data } = splitFrontmatter(raw);
    for (const k of LINK_KEYS) if (data.links?.[k]) targets.push([basename(file, '.md'), k, data.links[k]]);
  }
  for (const [slug, key, url] of targets) {
    let status = 'ERR';
    let title = '';
    try {
      const res = await fetch(url, { redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 (portfolio-link-check)' }, signal: AbortSignal.timeout(20000) });
      status = String(res.status);
      const html = await res.text();
      title = (html.match(/<title[^>]*>([^<]*)/i)?.[1] ?? '').trim().replace(/\s+/g, ' ').slice(0, 60);
    } catch (e) {
      status = `ERR ${e.name}`;
    }
    rows.push({ slug, key, status, url, title });
  }
  console.log('| 원고 | 링크 | HTTP | 페이지 제목 | URL |');
  console.log('|---|---|---|---|---|');
  for (const r of rows) console.log(`| ${r.slug} | ${r.key} | ${r.status} | ${r.title.replace(/\|/g, '/')} | ${r.url} |`);
  const bad = rows.filter((r) => r.status !== '200');
  console.log(`\n링크 ${rows.length}개 중 200 아님 ${bad.length}개${bad.length ? ' → 원고에서 null로 바꾸세요' : ''}`);
  process.exit(bad.length ? 1 : 0);
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const arg = process.argv[2];
  if (arg === '--self-test') runSelfTest();
  else if (arg === '--links') await runLinks();
  else runCheck();
}
