// 화면·SEO에 쓰는 순수 함수 (Astro 페이지와 node:test가 같이 쓴다).
import { SITE, absoluteUrl } from '../../site.config.mjs';

export const CATEGORY_LABEL = { app: '모바일 앱', game: '모바일 게임', web: '웹 서비스' };
export const STATUS_LABEL = { launched: '출시', in_development: '개발 중' };
export const PLATFORM_LABEL = { ios: 'iOS', android: 'Android', web: 'Web' };
export const LINK_LABEL = {
  app_store: 'App Store에서 보기',
  google_play: 'Google Play에서 보기',
  web: '웹사이트 열기',
  privacy: '개인정보처리방침',
};
const LINK_ORDER = ['app_store', 'web', 'google_play', 'privacy'];

/** 공개 원고만, 출시 → 개발 중, 그 안은 order 순 */
export function publicProjects(items) {
  const rank = { launched: 0, in_development: 1 };
  return items
    .filter((p) => p.visibility === 'public')
    .sort((a, b) => rank[a.status] - rank[b.status] || a.order - b.order || a.slug.localeCompare(b.slug));
}

export function groupByStatus(items) {
  const list = publicProjects(items);
  return {
    launched: list.filter((p) => p.status === 'launched'),
    inDevelopment: list.filter((p) => p.status === 'in_development'),
  };
}

/** 홈 요약 줄 — 손으로 쓴 숫자 없이 원고에서 계산 */
export function inventory(items) {
  const { launched, inDevelopment } = groupByStatus(items);
  const dates = publicProjects(items).map((p) => p.updated_at).sort();
  return { launched: launched.length, inDevelopment: inDevelopment.length, asOf: dates.at(-1) ?? null };
}

export function platformText(p) {
  return p.platforms.map((k) => PLATFORM_LABEL[k]).join(' · ');
}

/** null이 아닌 링크만, 주 버튼(앱스토어 또는 웹) 먼저. 개발 중이면 빈 배열 */
export function visibleLinks(p) {
  if (p.status !== 'launched') return [];
  const out = [];
  for (const key of LINK_ORDER) {
    const href = p.links[key];
    if (href) out.push({ key, href, label: LINK_LABEL[key] });
  }
  return out.map((l, i) => ({ ...l, primary: i === 0 && (l.key === 'app_store' || l.key === 'web') }));
}

/** 다른 프로젝트 1~3개: 자기 자신 제외, 출시작 우선 */
export function relatedProjects(items, slug, max = 3) {
  return publicProjects(items)
    .filter((p) => p.slug !== slug)
    .slice(0, max);
}

export function projectPath(slug) {
  return `projects/${slug}/`;
}

const OS_LABEL = { ios: 'iOS', android: 'Android' };

/** 상세 페이지 JSON-LD — 화면에 보이는 값만 넣는다(평점·가격·다운로드 수 없음) */
export function projectJsonLd(p) {
  const pageUrl = absoluteUrl(projectPath(p.slug));
  const author = { '@type': 'Person', name: SITE.displayName, url: SITE.githubUrl };
  const sameAs = [p.links.app_store, p.links.google_play].filter(Boolean);
  const base = {
    '@context': 'https://schema.org',
    name: p.title,
    description: p.summary,
    applicationCategory: p.app_category,
    author,
    mainEntityOfPage: pageUrl,
  };
  if (p.category === 'web') {
    return {
      ...base,
      '@type': 'WebApplication',
      url: p.links.web ?? pageUrl,
      operatingSystem: 'Web browser',
      ...(p.released_at ? { datePublished: p.released_at } : {}),
    };
  }
  const os = p.platforms.filter((k) => OS_LABEL[k]).map((k) => OS_LABEL[k]);
  return {
    ...base,
    '@type': p.category === 'game' ? ['MobileApplication', 'VideoGame'] : 'MobileApplication',
    url: pageUrl,
    ...(os.length ? { operatingSystem: os.join(', ') } : {}),
    ...(sameAs.length ? { sameAs } : {}),
    ...(p.released_at ? { datePublished: p.released_at } : {}),
    ...(p.status === 'in_development' ? { creativeWorkStatus: 'InDevelopment' } : {}),
  };
}

/** 홈 JSON-LD — ProfilePage(Person) + 프로젝트 ItemList */
export function homeJsonLd(items, { description }) {
  const list = publicProjects(items);
  const person = { '@type': 'Person', name: SITE.displayName, url: SITE.githubUrl, sameAs: [SITE.githubUrl] };
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: absoluteUrl(''),
    description,
    inLanguage: SITE.lang,
    dateModified: inventory(items).asOf ?? undefined,
    mainEntity: person,
    hasPart: {
      '@type': 'ItemList',
      name: '프로젝트 목록',
      numberOfItems: list.length,
      itemListElement: list.map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: p.title,
        url: absoluteUrl(projectPath(p.slug)),
      })),
    },
  };
}

/** JSON을 <script>에 안전하게 넣기 위한 이스케이프 */
export function jsonForScript(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}
