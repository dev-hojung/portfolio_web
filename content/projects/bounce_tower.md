---
slug: bounce_tower
title: Bounce Tower
tagline: Three.js 웹 게임을 Flutter WebView로 감싼 원터치 아케이드 게임
summary: 드래그로 타워를 돌려 빈틈으로 공을 떨어뜨리는 아케이드 게임입니다. Three.js로 만든 웹 게임을 Flutter WebView에 담고, JS↔Dart 브리지로 네이티브 광고와 Firebase 랭킹·클라우드 세이브를 연결해 iOS와 Android에 출시했습니다.
category: game
app_category: GameApplication
status: launched
platforms: [ios, android]
released_at: "2026-12-09"
links:
  app_store: https://apps.apple.com/app/id6840293587
  google_play: https://play.google.com/store/apps/details?id=com.bounce.tower
  web: null
  privacy: https://dev-hojung.github.io/bounce_tower/privacy
links_checked_at: "2026-12-22"
stack: [Three.js, Flutter WebView, Firebase, Remote Config, Google AdMob]
order: 2
visibility: public
updated_at: "2026-12-22"
---

## 프로젝트 소개

**드래그 한 번으로 즐기는 3D 낙하 아케이드 게임**입니다. 스토어 표시 이름은 "바운스타워"(App Store)입니다.

- 화면을 드래그해 나선 타워를 돌리고, 빈틈에 공을 맞춰 아래로 떨어뜨립니다. 빨간 위험 발판은 피해야 하고, 연속으로 통과하면 콤보가 쌓입니다.
- 공 스킨·트레일·배경 테마는 플레이로 모은 코인으로 얻고, 출석·일일·주간 미션과 2주 단위 시즌 랭킹이 있습니다.
- 게임 본편은 인터넷 없이도 동작합니다.

## 작업 범위

**1인 개발 — 게임 프로토타입부터 앱 포장, 백엔드 연동, 스토어 출시까지 맡았습니다.**

- 게임 디자인과 Three.js 웹 게임 구현(블룸 후처리 효과 포함)
- Flutter 앱 셸: 로컬 HTTP 서버 + 풀스크린 WebView, JS↔Dart 브리지
- Firebase 연동: 익명 인증·계정 연결(Google·Apple), 랭킹, 클라우드 세이브, Remote Config, Analytics
- 네이티브 광고(전면·보상형)와 광고 동의(UMP), 로컬 알림
- App Store·Google Play 등록과 심사 대응

## 주요 기능

- **원터치 조작**: 드래그로 타워 회전, 콤보 5회 이상이면 무적 상태로 여러 층을 관통
- **수집 요소**: 공 스킨, 트레일 이펙트, 배경 테마, 소모품(부활권·코인 부스터·시작 보호막)
- **전체·시즌 랭킹**: 전체 랭킹과 2주마다 새로 시작하는 시즌 랭킹, 시즌 한정 스킨
- **계정과 클라우드 세이브**: 익명으로 바로 시작하고, 원하면 Google·Apple 계정을 연결해 기기 간 진행 상황 백업·복원, 앱 안 계정 삭제
- **원격 조정**: 게임 밸런스·광고 빈도·시즌 설정을 앱 업데이트 없이 Remote Config로 조정
- **알림**: 출석·복귀·주간 마감 로컬 알림

## 기술적 주안점

- **엔진 이식 대신 WebView 전환**: Unity 정식 이식을 시도했지만, 웹 프로토타입의 블룸·오로라 비주얼을 똑같이 재현하는 데 비용이 너무 컸습니다. 그래서 완성된 웹 게임을 그대로 살리는 WebView 방식으로 방향을 바꿨습니다.
- **오프라인 동작**: CDN에서 불러오던 three.js와 후처리 의존성을 앱 안에 함께 넣고, 앱 안 로컬 HTTP 서버로 게임을 띄워 상대 경로 그대로 동작하게 했습니다.
- **JS↔Dart 브리지 설계**: 광고·랭킹·계정·클라우드 세이브·원격 설정을 브리지 함수로 노출했습니다. 브리지가 없는 일반 브라우저에서는 목업으로 동작해, 게임 로직을 브라우저에서 그대로 시험할 수 있습니다.
- **보상 지급 조건**: 보상형 광고는 시청을 끝까지 마친 경우에만 보상을 주고, 광고가 없거나 중간에 닫으면 지급하지 않도록 결과값을 나눴습니다.
- **광고 노출 규칙**: 첫 세션에는 전면 광고를 띄우지 않고 최소 180초 간격을 두는 정책을 코드로 강제했습니다. 광고 이벤트는 개인정보 없이 형식·위치만 계측합니다.
- **회귀 테스트**: 목 브리지와 헤드리스 Chrome으로 계정 연결 웹 흐름을 자동 시험합니다.

## 기술 스택

| 영역 | 기술 |
|---|---|
| 게임 | Three.js(r128), 블룸 후처리, HTML·JavaScript |
| 앱 | Flutter, flutter_inappwebview, google_mobile_ads, UMP 동의, 로컬 알림 |
| 백엔드 | Firebase Authentication, Cloud Firestore, Remote Config, Analytics, Crashlytics |
| 테스트 | Flutter 테스트, 헤드리스 Chrome 웹 흐름 테스트 |
