// 원고 frontmatter 스키마 — Astro 콘텐츠 컬렉션과 scripts/check-content.mjs가 같이 쓴다(단일 출처).
// zod 인스턴스는 호출하는 쪽이 넘긴다 (Astro: 'astro:content'의 z, Node: 'astro/zod'의 z).

export const CATEGORIES = ['app', 'game', 'web'];
export const STATUSES = ['launched', 'in_development'];
export const PLATFORMS = ['ios', 'android', 'web'];
export const VISIBILITIES = ['public', 'hidden'];
export const LINK_KEYS = ['app_store', 'google_play', 'web', 'privacy'];

/** schema.org applicationCategory 값 (Google 문서 목록 중 이 사이트에서 쓰는 것) */
export const APP_CATEGORIES = [
  'SportsApplication',
  'GameApplication',
  'HealthApplication',
  'FinanceApplication',
  'LifestyleApplication',
  'UtilitiesApplication',
  'EducationalApplication',
  'ReferenceApplication',
];

/** 본문 h2 제목 — 이 순서대로 정확히 있어야 한다 */
export const REQUIRED_HEADINGS = ['프로젝트 소개', '작업 범위', '주요 기능', '기술적 주안점', '기술 스택'];

export const TAGLINE_MAX = 60;
export const SUMMARY_MIN = 80;
export const SUMMARY_MAX = 150;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SLUG_RE = /^[a-z][a-z0-9]*(_[a-z0-9]+)*$/;

/** 문자 수(코드 포인트 기준) */
export function charLength(s) {
  return [...String(s)].length;
}

export function makeProjectSchema(z) {
  const date = z.string().regex(DATE_RE, 'YYYY-MM-DD 형식의 따옴표 문자열이어야 합니다');
  const url = z.string().url().startsWith('https://', 'https URL만 허용합니다');
  return z
    .object({
      slug: z.string().regex(SLUG_RE, 'snake_case여야 합니다'),
      title: z.string().min(1),
      tagline: z.string().min(1).refine((s) => charLength(s) <= TAGLINE_MAX, `tagline은 ${TAGLINE_MAX}자 이내`),
      summary: z
        .string()
        .refine((s) => charLength(s) >= SUMMARY_MIN && charLength(s) <= SUMMARY_MAX, `summary는 ${SUMMARY_MIN}~${SUMMARY_MAX}자`),
      category: z.enum(CATEGORIES),
      app_category: z.enum(APP_CATEGORIES),
      status: z.enum(STATUSES),
      platforms: z.array(z.enum(PLATFORMS)),
      released_at: date.nullable(),
      links: z
        .object({
          app_store: url.nullable(),
          google_play: url.nullable(),
          web: url.nullable(),
          privacy: url.nullable(),
        })
        .strict(),
      links_checked_at: date,
      stack: z.array(z.string().min(1)).min(3),
      order: z.number().int().nonnegative(),
      visibility: z.enum(VISIBILITIES),
      updated_at: date,
    })
    .strict()
    .superRefine((d, ctx) => {
      const issue = (path, message) => ctx.addIssue({ code: 'custom', path, message });
      if (d.status === 'in_development') {
        if (d.links.app_store || d.links.google_play) issue(['links'], '개발 중 프로젝트에는 스토어 링크를 둘 수 없습니다');
        if (d.platforms.length > 0) issue(['platforms'], '개발 중 프로젝트의 platforms는 비워야 합니다(출시 확인된 플랫폼만)');
        if (d.released_at !== null) issue(['released_at'], '개발 중 프로젝트의 released_at은 null이어야 합니다');
      }
      if (d.status === 'launched' && d.platforms.length === 0) issue(['platforms'], '출시 프로젝트는 확인된 플랫폼이 1개 이상 필요합니다');
      if (d.links.app_store && !d.platforms.includes('ios')) issue(['links', 'app_store'], 'App Store 링크가 있으면 platforms에 ios가 있어야 합니다');
      if (d.links.google_play && !d.platforms.includes('android')) issue(['links', 'google_play'], 'Google Play 링크가 있으면 platforms에 android가 있어야 합니다');
      if (d.category === 'web' && d.platforms.some((p) => p !== 'web')) issue(['platforms'], '웹 프로젝트의 플랫폼은 web만 허용합니다');
      if (new Set(d.platforms).size !== d.platforms.length) issue(['platforms'], 'platforms에 중복이 있습니다');
    });
}
