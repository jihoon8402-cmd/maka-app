# MAKA 프로젝트 핸드오프 문서

> 마지막 업데이트: 2026-12-08
> 작업 브랜치: `main`
> 최신 커밋(푸시 완료): `4c5e7f7` — 밸런스 게임·토론 추가, 앱 전용 알림/확인 창으로 교체
> 미커밋 변경: 있음 (LineScreen, daily.ts, SQL 2개 — 미트래킹 상태)

---

## 1. 프로젝트 개요

| 항목 | 내용 |
|---|---|
| 앱명 | MAKA (마카) |
| 타겟 | 10대 초등~고등학생 |
| 스택 | React Native + Expo SDK 54 + React 19 + TypeScript |
| 백엔드 | Supabase (Auth, DB, Storage, RPC) |
| 디자인 | **파스텔 테마** (연보라 배경, 둥근 카드) — 2026-12 리뉴얼 |
| 아키텍처 | New Architecture 활성화 (`newArchEnabled: true`) |

---

## 2. 디렉토리 구조

```
src/
├── components/
│   ├── AnimatedBackground.tsx   # 흐르는 MAKA 글씨 + 연보라 배경
│   ├── CardGrid.tsx             # 홈 불규칙 그리드 (마스코트 카드)
│   ├── Dialog.tsx               # 앱 전용 확인/알림 다이얼로그
│   ├── Read.tsx                 # 읽기 전용 콘텐츠 뷰어
│   ├── Toast.tsx                # 토스트 알림
│   └── pixel/
│       ├── PixBox.tsx           # 픽셀 박스 컴포넌트
│       ├── PixIcon.tsx          # 픽셀 아이콘
│       └── index.ts
├── navigation/
│   ├── AppNavigator.tsx         # Auth/Main 분기
│   ├── TabNavigator.tsx         # 하단 탭 (홈/인기/글쓰기/마이)
│   └── types.ts                 # 네비게이션 타입 정의
├── screens/
│   ├── HomeScreen.tsx           # 홈 (마스코트 카드 그리드)
│   ├── PopularScreen.tsx        # 인기 탭
│   ├── ProfileScreen.tsx        # 마이 프로필 (배지/아바타)
│   ├── ComingSoonScreen.tsx     # "준비 중" 범용 화면
│   ├── auth/
│   │   ├── LoginScreen.tsx
│   │   └── SignUpScreen.tsx
│   ├── 게시판 화면 (아래 "게시판 구조" 참조)
│   └── LineScreen.tsx           # (미커밋) 한줄 퀴즈
├── services/
│   ├── supabase.ts              # Supabase 클라이언트
│   ├── balance.ts               # 밸런스 게임 API
│   ├── debate.ts                # 토론 API
│   ├── feed.ts                  # 피드 API
│   ├── profile.ts               # 프로필 API
│   └── daily.ts                 # (미커밋) 데일리 서비스
├── styles/
│   ├── listScreen.ts            # 게시판 공유 스타일 + CAT_COLORS
│   ├── detailScreen.ts          # 상세 화면 공유 스타일
│   └── writeScreen.ts           # 글쓰기 공유 스타일
├── theme/
│   ├── arcade.ts                # MK 파스텔 컬러, FONT, SHADOW
│   ├── badges.ts                # 배지 정의
│   └── mascot.ts                # 마스코트 이미지 매핑
└── utils/
    ├── contentFilter.ts         # 금칙어/유해 콘텐츠 필터
    ├── report.ts                # 신고 유틸
    └── richText.tsx             # 리치 텍스트 렌더링
```

---

## 3. 게시판 구조

### 현재 활성 게시판

| # | 게시판 | 목록 | 상세 | 글쓰기 | 비고 |
|---|---|---|---|---|---|
| 01 | 4컷 만화 | MangaListScreen | MangaViewerScreen | - | 뷰어 전용 |
| 02 | 게임 소식 | GameTipsScreen | GameTipDetailScreen | GameTipWriteScreen | 고정글/공식글 지원 |
| 03 | 자유 이야기 | WorryScreen | WorryDetailScreen | WorryWriteScreen | (구 고민+TMI 통합) |
| 04 | 독후감 & 책 | BookReviewScreen | BookReviewDetailScreen | BookReviewWriteScreen | |
| 05 | 상식·꿀팁 | TipsScreen | TipDetailScreen | TipWriteScreen | |
| 06 | 밸런스 게임 | BalanceScreen | - | - | BalanceAdminScreen (관리자) |
| 07 | 토론 | DebateScreen | DebateReadScreen | DebateWriteScreen | DebateAdminScreen (관리자) |
| 08 | 한줄 퀴즈 | LineScreen | - | - | (미커밋) |

### 삭제된 게시판 (2026-12-03)

패션(미성년자 사진 위험), 게임친구(낯선 어른 접근 통로), 핫플, 유튜브, TMI — 모두 git 기록에 남아있음.
복원 기준 커밋: `d154d8c`. 상세 내역: `_deleted/DELETED_LOG.md`

### 카테고리별 색상 시스템 (CAT_COLORS)

`src/styles/listScreen.ts`에서 중앙 관리. 파스텔 톤으로 리뉴얼됨.
적용 위치: ①탭 알약 ②카드 왼쪽 점 ③말머리 칩

---

## 4. 디자인 시스템 (파스텔 리뉴얼)

### 테마 (`src/theme/arcade.ts`)

- **MK**: 파스텔 컬러 팔레트 (bg=#F4F1FF 연보라, primary=#4B3F8C 진보라, pink=#FF8FA8 등)
- **FONT**: NeoDunggeunmo (픽셀 폰트, 타이틀에만 사용)
- **SHADOW**: iOS/Android 공통 부드러운 그림자

### 주요 디자인 변경점 (파스텔 리뉴얼)

- 배경: 연보라(#F4F1FF) + 흐르는 MAKA 글씨
- 카드: 둥근 흰 카드 (radius 20) + 부드러운 그림자
- 홈: 마스코트 일러스트 카드 그리드
- 탭바: 글쓰기 버튼 → 모달 (자유 이야기 / 독후감 선택)
- 로그인/회원가입: 파스텔 톤 리디자인
- 프로필: 아바타 선택 (곰/고양이/강아지/여우/펭귄/토끼) + 배지 시스템
- 알림/확인 창: 시스템 Alert → 앱 전용 Dialog 컴포넌트로 교체

### 마스코트 에셋 (`assets/mascot/`)

- 아바타: avatar_bear/cat/dog/fox/penguin/rabbit.png
- 카드: card_balance/comic/game/line/quiz/talk/tip.png
- 기타: banner_today.jpg, event_boy.png

---

## 5. 최근 완료 작업

### 4c5e7f7 — 밸런스 게임·토론 추가 (2026-12)

- 밸런스 게임 화면 + 관리자 화면 (BalanceScreen, BalanceAdminScreen)
- 토론 화면 (DebateScreen, DebateReadScreen, DebateWriteScreen, DebateAdminScreen)
- 시스템 Alert → 앱 전용 Dialog/Toast 컴포넌트로 전면 교체
- Supabase: balance_topics, balance_votes, debate_topics, debate_posts 테이블

### 72f9977 — 파스텔 리뉴얼 pastel-v1 (2026-12)

- 픽셀 아케이드 → 파스텔 테마 전면 교체 (MK 컬러)
- 안 쓰는 화면 6개 삭제 (패션/게임친구/핫플/유튜브/TMI)
- 프로필에 아바타 선택 + 배지 시스템 추가
- 마스코트 일러스트 에셋 추가
- ComingSoonScreen 범용 화면 추가

### d154d8c — 게임팁 고정글/공식글 기능 추가

---

## 6. 다른 PC에서 이어받기 절차

```bash
git pull origin main
cd maka-app
npm install
npm start               # Expo 개발 서버

# Claude Code에서
# "HANDOFF.md 읽고 컨텍스트 파악해줘" 라고 하면 됨
```

---

## 7. 알려진 이슈 & TODO

### 미커밋 파일 (작업 중)
- `src/screens/LineScreen.tsx` — 한줄 퀴즈 화면
- `src/services/daily.ts` — 데일리 서비스
- `supabase/add_line_quiz.sql` — 한줄 퀴즈 테이블
- `supabase/seed_examples.sql` — 시드 데이터

### 향후 작업
- [ ] 한줄 퀴즈 기능 완성 및 커밋
- [ ] 공지 마퀴 → Supabase `notices` 테이블 연동 (현재 더미 데이터)
- [ ] 광고 슬롯 → 실제 광고 SDK 연동 (현재 플레이스홀더)
- [ ] 만화 게시판 글쓰기/업로드 기능 없음
- [ ] 테스트 스크립트 없음 (lint/test 미설정)

### DB 참고
- 삭제된 화면의 테이블(fashion_posts, game_friends, hotplaces, tmis, youtube_videos)은 Supabase에 그대로 남아있음

---

## 8. Supabase 테이블 참조

| 테이블 | 용도 |
|---|---|
| `profiles` | 유저 프로필 (nickname, level, is_admin, avatar_url, badges) |
| `safe_worries` | 자유 이야기 (뷰 — worries + content filter) |
| `game_tips` | 게임 소식 (고정글/공식글 지원) |
| `book_reviews` | 독후감 |
| `tips` | 상식·꿀팁 |
| `mangas` | 4컷 만화 |
| `balance_topics` | 밸런스 게임 주제 |
| `balance_votes` | 밸런스 게임 투표 |
| `debate_topics` | 토론 주제 |
| `debate_posts` | 토론 의견 |
| `reports` | 신고 |

RPC 함수: `add_points`, `increment_counter`, `admin_delete_post`

---

## 9. 커밋 히스토리

```
4c5e7f7 밸런스 게임·토론 추가, 앱 전용 알림/확인 창으로 교체
72f9977 파스텔 리뉴얼 (pastel-v1): 새 홈·게시판·마이·로그인, 배지/캐릭터, 안 쓰는 화면 정리
d154d8c 게임팁 고정글/공식글 기능 추가
b8ba192 D3 디자인 대규모 업데이트 - 홈배경/탭바/픽셀아이콘/카테고리색상/FAB
5459452 기능 안정화 - FK 관계 수정, 사진 업로드, TMI 리액션 제한, 목록 자동 새로고침
e81c349 출시 전 보안 점검 완료 - RLS 재정비, 신고/금칙어/포인트 RPC, 프로필 조회 안정화
d261eb7 카드 이미지 전체 적용 - 치비 카툰 스타일 통일, 게임팁 디자인 개선
362d6af 3-4단계 진행 - 카드기능 완성, 불규칙그리드, TOP3마퀴, 내가쓴글
74ee76b 2단계 완료 - 프로필/친구/만화/게임팁/패션/고민 기능 추가
cf9e80e MAKA 초기 개발 - 홈화면, 네비게이션, Supabase 연결, 로그인/회원가입 완성
a7f73af Initial commit
```
