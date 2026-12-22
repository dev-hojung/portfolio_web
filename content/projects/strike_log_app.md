---
slug: strike_log_app
title: Strike Log
tagline: 볼링 점수 기록과 클럽 정기전을 함께 관리하는 커뮤니티 앱
summary: 볼링 동호인을 위한 점수 기록·클럽 커뮤니티 앱입니다. Flutter 앱, NestJS·MySQL API 서버, Socket.IO 실시간 게임룸을 기획부터 App Store·Google Play 출시와 운영까지 혼자 개발했습니다.
category: app
app_category: SportsApplication
status: launched
platforms: [ios, android]
released_at: "2026-06-25"
links:
  app_store: https://apps.apple.com/app/id6782319771
  google_play: https://play.google.com/store/apps/details?id=com.strikelog.app
  web: null
  privacy: https://dev-hojung.github.io/strike_log_app/privacy
links_checked_at: "2026-12-22"
stack: [Flutter, NestJS, MySQL, Socket.IO, TypeORM, Firebase Cloud Messaging, Railway, Shorebird]
order: 1
visibility: public
updated_at: "2026-12-22"
---

## 프로젝트 소개

**볼링 동호인·취미 볼러를 위한 기록 & 클럽 커뮤니티 앱**입니다. 스토어 표시 이름은 "스트라이크 로그"입니다.

- 서비스 분야: 스포츠·취미 기록 + 커뮤니티 모바일 앱
- 주요 사용자: 볼링 동호회(클럽) 멤버와 개인 볼러
- 개인 점수 기록·통계에서 시작해, **클럽이 정기전을 열어 함께 경기하고 기록이 쌓이는 커뮤니티**로 넓혔습니다.
- App Store에는 2026-06-25에 처음 공개됐고, Google Play에서도 내려받을 수 있습니다.

## 작업 범위

**1인 풀스택 개발 — 기획부터 스토어 출시·운영까지 전 과정을 혼자 맡았습니다.**

- 서비스 기획, UX/UI 디자인
- **앱**: Flutter 모바일 앱 (Android · iOS)
- **API 서버**: NestJS REST API
- **실시간 서버**: Socket.IO 기반 게임룸(멀티플레이) 게이트웨이
- **DB**: MySQL 스키마 설계와 TypeORM 마이그레이션
- 인증·푸시·광고 등 외부 연동, 인프라·배포·CI, 스토어 심사 대응

## 주요 기능

- **볼링 점수 기록 엔진**: 10프레임 입력, 스트라이크·스페어 보너스 룩어헤드, 10프레임 특수 규칙, 누적 점수 실시간 계산
- **게임 모드**: 개인 / 시리즈(합계·평균) / 클럽(실시간 공유) / 내기(핸디캡)
- **실시간 멀티플레이 게임룸**: 방 코드로 참여, 점수 실시간 동기화, 내기 핸디캡·순위 자동 집계
- **클럽 커뮤니티와 3단계 권한(RBAC)**: 클럽장·운영진·일반 멤버, 가입 승인제, 임명·해제·이양·추방
- **정기전(모임)**: 이벤트 생성, 멤버 참석 응답(RSVP), 레인 자동 배치(랜덤·에버리지 균형·팀전), 순위·평균 자동 집계, 결과 이미지 공유
- **통계·랭킹·배지**: 종합·개인·클럽 에버리지, 월별 통계, 출석 스트릭, 클럽 랭킹, 배지 25종
- **계정·인증**: 이메일·비밀번호 로그인과 JWT 자동 로그인, 이메일 OTP 인증(회원가입·비밀번호 재설정)
- **푸시 알림(FCM)**: 가입 신청·공지·배지 획득 알림, iOS 추적 동의(ATT) 흐름
- **운영 기능**: AdMob 광고 연동, 클럽 구독·체험 게이팅, 공지·1:1 문의·약관 관리, 최소 지원 버전 강제 업데이트

## 기술적 주안점

- **점수 계산의 정확성**: 보너스 룩어헤드와 10프레임 예외를 처리하고, 프레임을 다시 입력해도 데이터가 깨지지 않도록 누적 점수를 반응형으로 다시 계산했습니다.
- **실시간 동기화 정합성**: Socket.IO 게임룸에서 여러 참가자의 점수를 동기화하고, 방 단위로 기록을 묶어 저장했습니다.
- **권한 모델 확장**: 2단계에서 3단계 권한으로 넓힐 때 기존 데이터를 마이그레이션으로 손실 없이 변환하고, 소유권 이양은 트랜잭션으로 한 번에 처리했습니다.
- **인증 보안**: 이메일 OTP는 5분 동안만 유효하고 한 번 쓰면 사라집니다. 확인과 소비를 조건부 쿼리 한 문장으로 처리해 동시 요청에도 재사용되지 않게 했고, 가입 여부가 드러나지 않도록 오류 응답을 통일했습니다.
- **기존 흐름을 건드리지 않는 확장**: 정기전 집계는 기존 게임 저장 경로에 이벤트 식별자만 붙여 연결해, 실시간 로직을 바꾸지 않았습니다.
- **배포 효율**: Shorebird 코드 푸시로 Dart 코드 수정분을 스토어 재심사 없이 배포할 수 있게 했고, 앱 시작 시 최소 지원 버전을 확인하는 강제 업데이트 장치를 넣었습니다(실패 시 통과하는 fail-open 방식).

## 기술 스택

| 영역 | 기술 |
|---|---|
| 앱 | Flutter, Dio, socket_io_client, firebase_messaging, flutter_local_notifications, google_mobile_ads, fl_chart |
| 서버 | NestJS, TypeORM, MySQL, Socket.IO, JWT, Resend(이메일 OTP), firebase-admin, Swagger |
| 인프라 | Railway(API·MySQL), Cloudflare(도메인·DNS), GitHub Actions(CI), Shorebird(코드 푸시) |
