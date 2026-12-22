import { test } from 'node:test';
import assert from 'node:assert/strict';
import { z } from 'astro/zod';
import {
  publicProjects,
  groupByStatus,
  inventory,
  visibleLinks,
  relatedProjects,
  projectJsonLd,
  homeJsonLd,
  jsonForScript,
  platformText,
} from '../src/lib/projects.mjs';
import { makeProjectSchema } from '../src/lib/schema.mjs';
import { findForbidden, stripUrls } from '../src/lib/rules.mjs';

const base = {
  tagline: 't',
  summary: 's',
  category: 'app',
  app_category: 'UtilitiesApplication',
  links: { app_store: null, google_play: null, web: null, privacy: null },
  links_checked_at: '2026-12-22',
  stack: ['A', 'B', 'C', 'D'],
};
const P = (o) => ({ ...base, ...o, links: { ...base.links, ...(o.links ?? {}) } });
const items = [
  P({ slug: 'dev_b', title: 'DevB', status: 'in_development', platforms: [], released_at: null, order: 2, visibility: 'public', updated_at: '2026-12-01' }),
  P({ slug: 'live_b', title: 'LiveB', status: 'launched', platforms: ['ios'], released_at: '2026-01-01', order: 2, visibility: 'public', updated_at: '2026-12-20',
    links: { app_store: 'https://apps.apple.com/app/id1', privacy: 'https://example.org/p' } }),
  P({ slug: 'hidden_a', title: 'HiddenA', status: 'in_development', platforms: [], released_at: null, order: 1, visibility: 'hidden', updated_at: '2026-12-31' }),
  P({ slug: 'live_a', title: 'LiveA', status: 'launched', platforms: ['ios', 'android'], released_at: null, order: 1, visibility: 'public', updated_at: '2026-12-10',
    links: { google_play: 'https://play.google.com/store/apps/details?id=x', app_store: 'https://apps.apple.com/app/id2' } }),
  P({ slug: 'dev_a', title: 'DevA', status: 'in_development', platforms: [], released_at: null, order: 1, visibility: 'public', updated_at: '2026-12-05',
    links: { app_store: 'https://apps.apple.com/app/id9' } }),
];

test('publicProjects: hidden 제외, 출시 → 개발 중, order 순', () => {
  assert.deepEqual(publicProjects(items).map((p) => p.slug), ['live_a', 'live_b', 'dev_a', 'dev_b']);
});

test('inventory: 개수와 기준일을 public 원고에서 계산 (hidden 날짜 무시)', () => {
  assert.deepEqual(inventory(items), { launched: 2, inDevelopment: 2, asOf: '2026-12-20' });
  const g = groupByStatus(items);
  assert.equal(g.launched.length, 2);
  assert.equal(g.inDevelopment.length, 2);
});

test('visibleLinks: null 제외, 앱스토어가 주 버튼, 개발 중이면 0개', () => {
  const live = items.find((p) => p.slug === 'live_a');
  const links = visibleLinks(live);
  assert.deepEqual(links.map((l) => l.key), ['app_store', 'google_play']);
  assert.equal(links[0].primary, true);
  assert.equal(links[1].primary, false);
  assert.deepEqual(visibleLinks(items.find((p) => p.slug === 'dev_a')), []);
});

test('relatedProjects: 자기 자신 제외, 최대 3개, 출시작 우선, hidden 제외', () => {
  const r = relatedProjects(items, 'live_a');
  assert.deepEqual(r.map((p) => p.slug), ['live_b', 'dev_a', 'dev_b']);
  assert.ok(r.length >= 1 && r.length <= 3);
});

test('platformText', () => {
  assert.equal(platformText(items.find((p) => p.slug === 'live_a')), 'iOS · Android');
  assert.equal(platformText(items.find((p) => p.slug === 'dev_b')), '');
});

test('projectJsonLd: 화면에 있는 값만, 평점·가격 없음', () => {
  const ld = projectJsonLd(items.find((p) => p.slug === 'live_b'));
  assert.equal(ld['@type'], 'MobileApplication');
  assert.equal(ld.operatingSystem, 'iOS');
  assert.deepEqual(ld.sameAs, ['https://apps.apple.com/app/id1']);
  assert.equal(ld.datePublished, '2026-01-01');
  const s = JSON.stringify(ld);
  assert.ok(!/aggregateRating|offers|price/.test(s));
  const dev = projectJsonLd(items.find((p) => p.slug === 'dev_b'));
  assert.equal(dev.creativeWorkStatus, 'InDevelopment');
  assert.equal(dev.operatingSystem, undefined);
  const web = projectJsonLd(P({ slug: 'w', title: 'W', category: 'web', status: 'launched', platforms: ['web'], released_at: null, order: 1, visibility: 'public', updated_at: '2026-12-22', links: { web: 'https://example.org/' } }));
  assert.equal(web['@type'], 'WebApplication');
  assert.equal(web.url, 'https://example.org/');
});

test('homeJsonLd: ProfilePage + ItemList(public만)', () => {
  const ld = homeJsonLd(items, { description: 'd' });
  assert.equal(ld['@type'], 'ProfilePage');
  assert.equal(ld.mainEntity['@type'], 'Person');
  assert.equal(ld.hasPart.numberOfItems, 4);
  assert.ok(!JSON.stringify(ld).includes('hidden_a'));
});

test('jsonForScript: </script> 탈출 방지', () => {
  assert.ok(!jsonForScript({ a: '</script><script>' }).includes('<'));
});

test('schema: 정상 통과, 개발 중 스토어 링크·플랫폼은 실패', () => {
  const schema = makeProjectSchema(z);
  const ok = { ...items[1], summary: '가'.repeat(90) };
  assert.equal(schema.safeParse(ok).success, true);
  const bad = { ...items[4], summary: '가'.repeat(90) };
  assert.equal(schema.safeParse(bad).success, false);
  assert.equal(schema.safeParse({ ...ok, extra: 1 }).success, false);
});

test('rules: URL 안 패키지 ID는 허용, 본문 패키지 ID·금지어는 걸림', () => {
  assert.deepEqual(findForbidden('https://play.google.com/store/apps/details?id=com.foo.bar'), []);
  assert.equal(findForbidden('패키지 com.foo.bar')[0].id, 'internal-package');
  assert.equal(findForbidden('광고 수익')[0].id, 'money-revenue');
  assert.equal(findForbidden('a\nb 최고')[0].line, 2);
  assert.equal(stripUrls('x https://a.b/c y'), 'x <URL> y');
  // 색 값 같은 # 뒤 영문은 업무 번호로 보지 않음, &#39; 같은 엔티티도 제외
  assert.deepEqual(findForbidden('색 #1B4FD8, 따옴표 &#39;'), []);
});
