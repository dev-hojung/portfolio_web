---
slug: calm_pour_sort
title: Calm Pour Sort
tagline: 광고가 퍼즐을 끊지 않는 미니멀 액체 정렬 퍼즐
summary: 광고가 퍼즐을 끊지 않는 미니멀 액체 정렬 퍼즐 게임입니다. 모든 판이 풀린다는 것을 보장하고, 되돌리기와 다시 시작을 언제나 무료로 제공하도록 Flutter로 구현하고 있습니다.
category: game
app_category: GameApplication
status: in_development
platforms: []
released_at: null
links:
  app_store: null
  google_play: null
  web: null
  privacy: null
links_checked_at: "2026-12-22"
stack: [Flutter, shared_preferences, Flutter intl]
order: 4
visibility: hidden
updated_at: "2026-12-22"
---

## 프로젝트 소개

**플레이 화면에 광고가 없는 미니멀 액체 정렬 퍼즐**입니다. 앱 이름은 가칭이며 공개 목록에서는 숨겨 둡니다.

## 작업 범위

- 기획, 레벨 생성 규칙, Flutter 앱 구현

## 주요 기능

- **항상 풀리는 판**: 모든 레벨이 풀릴 수 있도록 보장
- **되돌리기·다시 시작**: 언제나 무료

## 기술적 주안점

- **플레이 화면 광고 0건**: 플레이 중에는 광고 요청을 보내지 않습니다.
- **기기 안 기록**: 진행 상태와 최소 이동 기록을 기기에만 저장합니다.

## 기술 스택

| 영역 | 기술 |
|---|---|
| 앱 | Flutter, shared_preferences |
| 다국어 | Flutter intl / ARB (영어·한국어) |
