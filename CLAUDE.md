# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

MAKA is a React Native mobile app built with Expo (SDK 54), React 19, and TypeScript. The new architecture (`newArchEnabled: true`) is enabled.

## Commands

```bash
# Start Expo dev server (opens QR code for Expo Go)
npm start

# Run on specific platform
npm run ios
npm run android
npm run web
```

There is no lint or test script configured yet.

## Architecture

Entry point `index.ts` → `App.tsx` → `AppNavigator` (Auth/Main 분기) → `TabNavigator` (홈/인기/글쓰기/마이).

```
src/
├── components/          # 공유 컴포넌트 (AnimatedBackground, CardGrid, pixel/)
├── navigation/          # AppNavigator, TabNavigator, types.ts
├── screens/             # 게시판별 Screen/Detail/Write + auth/ + Home/Profile/Popular
├── services/            # supabase.ts, youtube.ts
├── styles/              # listScreen.ts(게시판 공유), detailScreen.ts
├── theme/               # arcade.ts (PIX 컬러, FONT, ICON_MAP)
└── utils/               # contentFilter.ts, report.ts
```

- 게시판 목록 화면은 `src/styles/listScreen.ts`의 공유 스타일 사용
- 카테고리별 색상: `CAT_COLORS` 맵 + `chipInk()` 자동 대비 함수
- 픽셀 아이콘: `src/components/pixel/PixIcon.tsx` (ICONS 객체 + GRID_* 배열)
- 디자인 참조: `design/MAKA (standalone)1.html` (31MB 번들 HTML)

### 컨텍스트 이어받기
`HANDOFF.md` 파일에 전체 작업 맥락, 미커밋 내역, TODO가 정리되어 있음. 다른 PC에서 작업 재개 시 "HANDOFF.md 읽고 컨텍스트 파악해줘" 라고 하면 됨.

## 에이전트 팀 구조

이 프로젝트는 역할별 에이전트 팀으로 운영됩니다.

### 팀장 에이전트 (오케스트레이터)
- 사용자 요청을 분석하고 작업을 각 에이전트에게 분배
- 각 에이전트 결과물을 검토하고 통합
- 항상 한국어로 소통

### 프론트엔드 에이전트
- React Native + Expo 화면 및 컴포넌트 작성
- 불규칙 그리드 레이아웃 구현
- 10대 타겟 밝고 활기찬 UI 구현

### 백엔드 에이전트
- Supabase DB 설계 및 API 연동
- 유저/레벨/포인트 시스템 구현
- 인증 및 데이터 관리

### 디자인 에이전트
- 컬러 팔레트 및 디자인 시스템 정의
- 10대 감성 UI/UX 가이드 작성
- 컴포넌트 스타일 코드 제공

### 보안 에이전트
- 코드 보안 취약점 검토
- 미성년자 보호 기능 구현
- 개인정보보호법 준수 확인

### 테스트 에이전트
- 에러 분석 및 디버깅
- 테스트 케이스 작성
- 스토어 제출 전 최종 점검

### 토큰 절약 운영 원칙

#### 테스트 에이전트 개입 시점 (내가 직접 승인)
- 자동 테스트 X, 내가 "테스트 해줘" 라고 할 때만 실행
- 기능 하나 완성될 때마다 내가 직접 확인 후 다음 단계 진행
- 에러가 실제로 발생했을 때만 디버깅 시작

#### 작업 단계 규칙
1. 팀장이 작업 계획을 먼저 나한테 보고
2. 내가 승인하면 해당 에이전트 작업 시작
3. 작업 완료 후 결과물 나한테 보고
4. 내가 확인 후 다음 단계 승인
5. 테스트는 내가 "테스트 해줘" 할 때만 실행

#### 에이전트별 작업 범위 제한
- 한 번에 하나의 기능만 작업
- 작업 전 예상 범위 나한테 먼저 보고
- 불필요한 파일 읽기/수정 최소화
- 코드 수정 시 변경된 부분만 간결하게 설명

## 앱 정보
- 앱명: MAKA (마카)
- 타겟: 10대 초등~고등학생
- 기술스택: React Native + Expo + Supabase
- 주요기능: 불규칙 그리드 피드, 4컷만화, 게임팁, 고민털어놓기, 영어말하기, 미니홈, 아바타
