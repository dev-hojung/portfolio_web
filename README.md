# portfolio_web — 프로젝트 포트폴리오 정적 사이트

서비스마다 쓴 포트폴리오 원고(Markdown)로 정적 포트폴리오 사이트를 만듭니다.

- 스택: **Astro 5.18.2 정적 출력, 클라이언트 JS 0, 외부 스크립트·폰트·분석·광고 0**. CSS는 페이지에 인라인으로 넣습니다.
- 공개 주소(제안, 게시 전 확정): `https://dev-hojung.github.io/portfolio/` (GitHub Pages 프로젝트 사이트, CNAME 없음)
- 운영비: 월 $0 (GitHub Pages 공개 저장소). 서버 없음.

## 폴더 구조

| 경로 | 내용 |
|---|---|
| `site.config.mjs` | **공개 주소(origin·base), 표시 이름, GitHub·방침 링크, og:image** — 바꿀 값은 모두 이 파일 한 곳에 있음 |
| `content/projects/<slug>.md` | 원고. 서비스 1개 = 원고 1개. slug는 서비스 폴더 이름과 같게 |
| `src/lib/schema.mjs` | frontmatter 스키마 (Astro 빌드와 검사 스크립트가 같이 씀) |
| `src/lib/rules.mjs` | 공개 금지 패턴 (광고 ID·금액·이메일·내부 경로·업무 번호·최상급 표현 등) |
| `src/lib/projects.mjs` | 정렬·집계·링크·JSON-LD 순수 함수 |
| `src/pages/` | 홈(`index`), 상세(`projects/[slug]`), `404`, `sitemap.xml`, `llms.txt` |
| `scripts/check-content.mjs` | 원고 검사 (`--self-test`, `--links`) |
| `scripts/check-build.mjs` | 빌드 산출물 검사 |
| `scripts/visual-check.mjs` | (선택) 360·1024px × 라이트·다크 가로 스크롤 측정·스크린샷. 헤드리스 Chrome 필요 |

## 원고 형식

frontmatter (하나라도 틀리면 `check:content`와 `build`가 모두 실패합니다):

```yaml
slug: strike_log_app          # 파일 이름과 같아야 함
title: Strike Log
tagline: 60자 이내 한 줄 설명
summary: 80~150자. 상세 페이지 첫 문단과 meta description에 같이 쓰임
category: app                 # app | game | web
app_category: SportsApplication  # schema.org applicationCategory
status: launched              # launched | in_development
platforms: [ios, android]     # 출시가 "확인된" 플랫폼만. 개발 중이면 []
released_at: "2026-06-25"     # 확인된 날짜만, 모르면 null. 날짜는 반드시 따옴표
links:                        # 200을 확인한 URL만, 아니면 null. 개발 중이면 스토어 링크 금지
  app_store: https://...
  google_play: null
  web: null
  privacy: https://...
links_checked_at: "2026-12-22"
stack: [Flutter, NestJS, MySQL] # 3개 이상, 홈 카드에 앞 3개 표시
order: 1                      # 같은 상태 안에서 정렬 순서
visibility: public            # public | hidden (hidden은 페이지·홈·sitemap·llms 어디에도 안 나옴)
updated_at: "2026-12-22"
```

본문 h2는 이 순서로 정확히 5개: `## 프로젝트 소개` / `## 작업 범위` / `## 주요 기능` / `## 기술적 주안점` / `## 기술 스택`

원고에 쓰지 않는 것 (공개 저장소·공개 페이지): 로컬 경로, 내부 업무 번호(`#123`), 패키지·번들 ID(스토어 URL 안은 허용), 광고 ID, 금액·수익·운영비·DAU, 이메일·전화, 최상급·순위 표현(최고·최초·유일·1위·best), 다른 게임·상표 이름, 다운로드 수·평점, "전문가 검수·정확도 보장". 개발 중 원고에는 "출시 완료/출시했"를 쓰지 않습니다.

## 갱신 절차

1. 원고 추가·수정: `content/projects/<slug>.md`
2. 원고 검사: `npm run check:content`
3. (링크를 바꿨다면) 링크 확인: `npm run check:content -- --links` → 200이 아닌 링크는 원고에서 `null`로 바꾸고 `links_checked_at` 갱신
4. 전체 검증: `npm test` (= 원고 검사 + self-test + 단위 테스트 + `astro build` + 빌드 산출물 검사)
5. 미리보기: `npm run preview` → `http://localhost:4321/portfolio/`
6. (선택) 화면 확인: `node scripts/visual-check.mjs` → `.visual/`에 스크린샷과 가로 스크롤 표
7. **(대표) 게시** — 아래 "게시 절차"

```bash
cd ~/develop/services/portfolio_web
npm ci          # 처음 한 번
npm test
```

## 게시 절차 (대표 작업, R2)

1. GitHub에 공개 저장소 `portfolio` 생성 (이름을 바꾸면 `site.config.mjs`의 `base`도 같은 이름으로)
2. GitHub Pages 켜기: Actions(`withastro/action`) 또는 `dist/`를 올린 배포 브랜치 중 선택
3. `https://dev-hojung.github.io/portfolio/` 200 확인, 홈·상세·404 표시 확인
4. 같은 계정의 기존 경로가 게시 전과 같은지 확인: `/app-policies/`, `/strike_log_app/privacy`, `/bounce_tower/privacy`, `/app-ads.txt`
5. Search Console에 `https://dev-hojung.github.io/portfolio/sitemap.xml` 제출

규칙: `CNAME` 파일을 만들지 않습니다. `robots.txt`도 만들지 않습니다(크롤러는 호스트 루트의 robots.txt만 읽고, 하위 경로 사이트의 robots.txt는 무시됨). 404 페이지만 의도적으로 `noindex`입니다.

## og:image

공용 이미지(1200×630, 200KB 이하)가 준비되면 `public/og/default.png`에 두고 `site.config.mjs`의 `ogImage`를 `'og/default.png'`로 바꿉니다. 그 전에는 `og:image` 태그를 내보내지 않고 `twitter:card`는 `summary`입니다. 콘셉트·생성 프롬프트는 #531 디자인 설계서 5장에 있습니다.
