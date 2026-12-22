// 사이트 전역 설정 — 공개 주소·표시 이름·외부 링크는 이 파일 한 곳에서만 바꾼다.
// 공개 주소(D1)·표시 이름(D2)은 게시 전 확정 대상이다. 바뀌면 이 값만 고치고 다시 빌드한다.

export const SITE = {
  /** 호스트(끝에 / 없음). GitHub Pages 프로젝트 사이트 기본값 */
  origin: 'https://dev-hojung.github.io',
  /** 하위 경로(앞뒤 / 포함). 프로젝트 저장소 이름과 같아야 한다 */
  base: '/portfolio/',
  /** 화면·JSON-LD에 쓰는 표시 이름. 실명·이메일은 넣지 않는다 */
  displayName: 'dev-hojung',
  /** 연락 수단은 GitHub 프로필 하나만 둔다 */
  githubUrl: 'https://github.com/dev-hojung',
  /** 개인정보처리방침 모음 (게시 확인: 200) */
  policiesUrl: 'https://dev-hojung.github.io/app-policies/',
  /**
   * 공용 og:image 경로(base 기준 상대 경로, 예: 'og/default.png').
   * 이미지가 준비되기 전에는 null로 둔다 → og:image 태그를 내보내지 않고 twitter:card는 summary.
   */
  ogImage: null,
  lang: 'ko',
  locale: 'ko_KR',
};

/** base를 포함한 사이트 절대 URL (canonical·sitemap·JSON-LD에 쓴다) */
export function absoluteUrl(path = '') {
  const clean = String(path).replace(/^\/+/, '');
  return `${SITE.origin}${SITE.base}${clean}`;
}

/** base를 포함한 내부 경로 (href에 쓴다) */
export function internalPath(path = '') {
  const clean = String(path).replace(/^\/+/, '');
  return `${SITE.base}${clean}`;
}
