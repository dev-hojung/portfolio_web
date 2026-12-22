---
slug: plain_cards
title: Plain Cards
tagline: 가입 없이 30초 안에 만드는 오프라인 플래시카드 앱
summary: 가입 없이 30초 안에 카드를 만들고, 탭해서 뒤집으며 외우는 오프라인 플래시카드 앱입니다. 덱과 카드를 sqflite에 저장하고, 복습 화면에서는 광고 요청을 보내지 않도록 Flutter로 구현하고 있습니다.
category: app
app_category: EducationalApplication
status: in_development
platforms: []
released_at: null
links:
  app_store: null
  google_play: null
  web: null
  privacy: null
links_checked_at: "2026-12-22"
stack: [Flutter, sqflite, shared_preferences, Flutter intl]
order: 3
visibility: hidden
updated_at: "2026-12-22"
---

## 프로젝트 소개

**가입 없이 바로 카드를 만들어 외우는 오프라인 플래시카드 앱**입니다. 앱 이름은 가칭이며 공개 목록에서는 숨겨 둡니다.

## 작업 범위

- 기획, 화면 설계, Flutter 앱 구현

## 주요 기능

- **빠른 카드 만들기**: 덱을 만들고 앞·뒷면을 입력
- **탭해서 뒤집기 복습**: 복습 중 광고 없음

## 기술적 주안점

- **조용한 구역**: 복습 화면에서는 광고 요청을 보내지 않도록 화면 단위로 막았습니다.
- **권한 최소화**: 인터넷 외 권한을 선언하지 않습니다.

## 기술 스택

| 영역 | 기술 |
|---|---|
| 앱 | Flutter, sqflite, shared_preferences |
| 다국어 | Flutter intl / ARB (영어·한국어) |
