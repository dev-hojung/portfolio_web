---
slug: saju_web
title: 담백사주(가칭)
tagline: 계산 기준을 공개하는 가입 없는 사주 원국 계산 웹
summary: 가입·저장 없이 쓰는 사주 원국 계산기와 용어·가이드 사전 웹입니다. Astro 5로 콘텐츠 103페이지를 정적 생성하고, 계산 API만 Cloudflare Workers 무료 플랜에서 처리해 서버 DB 없이 운영합니다.
category: web
app_category: LifestyleApplication
status: launched
platforms: [web]
released_at: null
links:
  app_store: null
  google_play: null
  web: https://saju.strikelog.xyz/
  privacy: https://saju.strikelog.xyz/privacy
links_checked_at: "2026-12-22"
stack: [Astro 5, Preact, Cloudflare Workers, TypeScript, pnpm workspace]
order: 4
visibility: public
updated_at: "2026-12-22"
---

## 프로젝트 소개

**가입·저장 없이 쓰는 사주 원국 계산기와 60일주·용어·가이드 사전**입니다. 서비스 이름은 아직 가칭입니다.

- 생년월일시를 넣으면 원국을 계산하고, 계산 기준(절입 시각·경도 보정·자시 처리)을 화면에 공개합니다.
- 계산 결과가 기준 경계에 걸리면 두 결과를 나란히 보여 줍니다.
- 입력값은 서버에 저장하지 않습니다.

## 작업 범위

**1인 개발 — 기획, 계산 엔진, 웹 프런트엔드, API, 배포 설정을 맡았습니다.**

- 역법·원국 계산 엔진 패키지 설계와 구현
- Astro 정적 사이트: 페이지 틀, 콘텐츠 페이지 생성, SEO(메타·구조화 데이터·sitemap·OG 이미지)
- Cloudflare Workers API: 계산 요청 처리, 레이트 리밋, 보안 헤더
- 원고·빌드 산출물·개인정보 노출 자동 검사 도구

## 주요 기능

- **원국 계산기**: 계산 기준을 함께 보여 주는 사주 원국 계산
- **경계 사례 표시**: 절입·자시 경계에 걸리면 두 해석을 나란히 비교
- **사전 콘텐츠**: 60일주, 용어집, 가이드 등 정적 콘텐츠 페이지
- **공유**: 결과 공유 시트와 페이지별 OG 이미지

## 기술적 주안점

- **정적 생성 + 최소 API**: 콘텐츠 페이지는 모두 빌드 때 정적으로 만들고, 정적 파일은 Worker를 거치지 않게 했습니다. Worker는 계산 API와 404만 처리합니다.
- **서버 저장소 0**: DB·KV·유료 API 없이 무료 플랜 안에서 동작하도록 설계했습니다.
- **런타임 간 결과 대조**: 계산 엔진에서 Node 전용 API를 빼고, 같은 입력을 workerd(로컬 Workers 런타임)와 Node에서 실행해 결과가 같은지 자동으로 대조합니다.
- **엔진 교차 검증**: 대체 계산 기준과 결과를 비교하는 크로스체크 스크립트를 두었습니다.
- **배포 전 자동 검사**: 원고 frontmatter·분량·금칙어·중복률 검사, 빌드 산출물의 sitemap·색인 설정 검사, 개인정보 노출 정적 검사를 빌드 파이프라인에 넣었습니다.
- **요청 비용 측정**: 요청 1건의 CPU 시간 분포를 측정하는 스크립트로 무료 플랜 한도 안에 있는지 확인합니다.

## 기술 스택

| 영역 | 기술 |
|---|---|
| 프런트엔드 | Astro 5, Preact, TypeScript |
| API·호스팅 | Cloudflare Workers + Static Assets |
| 엔진 | TypeScript 계산 엔진 패키지(워크스페이스) |
| 도구 | pnpm workspace, workerd 대조 테스트, 원고·빌드 검사 스크립트 |
