# MAKA 프로젝트 핸드오프 문서

> 마지막 업데이트: 2026-07-26
> 작업 브랜치: `main`
> 최신 커밋(푸시 완료): `b8ba192` — D3 디자인 대규모 업데이트
> 미커밋 변경: 없음 (클린 상태)

---

## 1. 프로젝트 개요

| 항목 | 내용 |
|---|---|
| 앱명 | MAKA (마카) |
| 타겟 | 10대 초등~고등학생 |
| 스택 | React Native + Expo SDK 54 + React 19 + TypeScript |
| 백엔드 | Supabase (Auth, DB, Storage, RPC) |
| 디자인 | 픽셀 아케이드 테마 (NeoDunggeunmo 폰트) |
| 아키텍처 | New Architecture 활성화 (`newArchEnabled: true`) |

---

## 2. 디렉토리 구조

```
src/
├── components/
│   ├── AnimatedBackground.tsx   # 대각선 MAKA 마퀴 + 하늘 그라데이션 배경
│   ├── CardGrid.tsx             # 홈 불규칙 그리드 (9개 카드 + 광고 슬롯)
│   ├── MangaCard.tsx            # 만화 카드 컴포넌트
│   └── pixel/
│       ├── PixBox.tsx           # 픽셀 박스 컴포넌트
│       ├── PixIcon.tsx          # 픽셀 아이콘 (9종 카드 + 코인/펜 등)
│       └── index.ts             # 리-익스포트
├── navigation/
│   ├── AppNavigator.tsx         # Auth/Main 분기
│   ├── TabNavigator.tsx         # 하단 탭 (홈/인기/글쓰기/마이)
│   └── types.ts                 # 네비게이션 타입 정의
├── screens/
│   ├── HomeScreen.tsx           # 홈 (HUD + CardGrid + 공지 마퀴)
│   ├── PopularScreen.tsx        # 인기 탭
│   ├── ProfileScreen.tsx        # 마이 프로필
│   ├── auth/
│   │   ├── LoginScreen.tsx
│   │   └── SignUpScreen.tsx
│   ├── [게시판]Screen.tsx       # 목록 화면 (아래 "게시판 구조" 참조)
│   ├── [게시판]DetailScreen.tsx # 상세 화면
│   └── [게시판]WriteScreen.tsx  # 글쓰기 화면
├── services/
│   ├── supabase.ts              # Supabase 클라이언트
│   └── youtube.ts               # YouTube 트렌딩 자동 수집
├── styles/
│   ├── listScreen.ts            # 게시판 공유 스타일 + CAT_COLORS + chipInk()
│   ├── detailScreen.ts          # 상세 화면 공유 스타일
│   └── theme.ts                 # (레거시, arcade.ts로 이전됨)
├── theme/
│   └── arcade.ts                # PIX 컬러팔레트, FONT, ICON_MAP
└── utils/
    ├── contentFilter.ts         # 금칙어/유해 콘텐츠 필터
    └── report.ts                # 신고 유틸
```

---

## 3. 게시판 구조

### 전체 게시판 목록

| # | 게시판 | 목록 | 상세 | 글쓰기 | FAB | 필터 탭 |
|---|---|---|---|---|---|---|
| 01 | 4컷 만화 | MangaListScreen | MangaViewerScreen | - | - | - |
| 02 | 게임 팁 | GameTipsScreen | GameTipDetailScreen | GameTipWriteScreen | O (admin) | 전체/마크/브롤/로블/포트/기타 |
| 03 | 고민 털어놓기 | WorryScreen | WorryDetailScreen | WorryWriteScreen | O | 전체/학교/친구/가족/공부/기타 |
| 04 | 오늘 뭐 입었어 | FashionScreen | FashionDetailScreen | FashionUploadScreen | O | - |
| 05 | 게임 친구 구하기 | GameFriendsScreen | GameFriendDetailScreen | GameFriendWriteScreen | O | 전체/로블/마크/브롤/기타 |
| 06 | 가볼까 (핫플) | HotplaceScreen | HotplaceDetailScreen | - | O (admin) | 전체/서울/충청/경상/전라/제주 |
| 07 | 오늘의 TMI | TMIScreen | - | (인라인 모달) | O | - |
| 08 | 독후감 & 책 | BookReviewScreen | BookReviewDetailScreen | BookReviewWriteScreen | O | - |
| 09 | 흔한 꿀팁 | TipsScreen | TipDetailScreen | TipWriteScreen | O (admin) | 전체/공부/생활/요리/게임/기타 |
| 10 | 유튜브 추천 | YoutubeScreen | - | YoutubeWriteScreen | - | 전체/게임/음악/웃긴영상/공부/기타 |

### 카테고리별 색상 시스템 (CAT_COLORS)

`src/styles/listScreen.ts`에서 중앙 관리. 각 게시판의 탭 밑줄, 카드 좌측 3px 띠, 말머리 칩 배경에 적용.

```
worry:      전체(#B8A9E8) 학교(#3B82F6) 친구(#00C853) 가족(#FF9800) 공부(#9C27B0) 기타(#9E9E9E)
game:       전체(#7FC8A9) 마크(#4DD0E1) 브롤(#FFD54F) 로블(#FF7043) 포트(#7E57C2) 발로(#EF5350) 롤(#42A5F5) 배그(#8D6E63) 기타(#A5D6A7)
tip:        전체(#7FB6E8) 공부(#4DD0E1) 생활(#AED581) 요리(#FFCC80) 게임(#80CBC4) 기타(#CE93D8)
gameFriend: 전체(#7FC8A9) 로블(#FF7043) 마크(#4DD0E1) 브롤(#FFD54F) 기타(#A5D6A7)
hotplace:   전체(#2E86C1) 서울(#E74C3C) 충청(#27AE60) 경상(#F39C12) 전라(#8E44AD) 제주(#16A085)
youtube:    전체(#FF5252) 게임(#FF7043) 음악(#BA68C8) 웃긴영상(#FFD54F) 공부(#4DD0E1) 기타(#A5D6A7)
```

`chipInk(hex)` 함수로 배경 밝기에 따라 자동 텍스트 색상(흰/검) 반환.

---

## 4. 디자인 시스템

### 테마 (`src/theme/arcade.ts`)

- **PIX**: 컬러 팔레트 (ink, cloud, coin, skyTop, skyBot, tones[], accent 등)
- **FONT**: `pixEN` = NeoDunggeunmo, `pixKR` = NeoDunggeunmo
- **ICON_MAP**: 픽셀 아이콘 문자→색상 매핑 (k=ink, w=cloud, y=coin, r=accent 등)

### 홈 화면 배경 (`AnimatedBackground.tsx`)

- L1: 하늘 그라데이션 (skyTop → skyBot)
- L2: "MAKA" 텍스트 대각선 마퀴 (24도 회전, 체커보드 패턴, 0.16 투명도, 36초 루프)
- 건물/구름 없음 (HTML PixBgMarquee 디자인 반영)

### 하단 탭바 (`TabNavigator.tsx`)

- 흰 배경 + 시스템 고딕 라벨
- SVG 라인 아이콘 (home/flame/user)
- 중앙: 코인색 픽셀 글쓰기 버튼 (GRID_PEN)
- 활성: `#E5533C` (빨강), 비활성: `#8A96A6` (회색)
- 글쓰기 누르면 하단 시트 모달 (5개 게시판 선택)

### 공유 게시판 스타일 (`src/styles/listScreen.ts`)

- 픽셀 헤더 (유일한 아케이드 접점) + 시스템 고딕 리스트
- `LIST_COLORS`: bg, card, border, title, meta, accent, ink
- `BOARD_SIG`: 보드별 대표색 (레거시, CAT_COLORS로 대체 중)
- `CAT_COLORS`: 옵션별 개별 색상
- `listStyles`: header, tab, item, fab 등 공유 StyleSheet

---

## 5. 최근 완료 작업 (커밋 완료)

### b8ba192 — D3 디자인 대규모 업데이트 (2026-07-20)

**홈 화면**
- 배경: 건물/구름 제거 → MAKA 대각선 마퀴
- 광고 배너: 높이 96, 흰 배경 + 코인 AD 배지
- 공지 마퀴: TOP3 제거 → 공지 전용 (Notice 인터페이스)
- 탭바: 흰 배경 + SVG 라인 아이콘 + 코인 글쓰기 버튼

**픽셀 아이콘**
- HTML 디자인 기반 9종 카드 아이콘 + PEN/TMI/COIN
- `pixel/` 컴포넌트 디렉토리 신규

**게시판 색상 차별화**
- `CAT_COLORS` 6개 보드 옵션별 개별 색상 (탭 밑줄/카드 띠/칩)
- 게임팁: 발로란트(#EF5350), 롤(#42A5F5), 배그(#8D6E63) 추가
- 핫플: 지역별 색상 (서울=빨강, 충청=초록, 경상=주황, 전라=보라, 제주=청록)

**FAB 글쓰기 버튼 추가**
- 고민/패션/독후감/게임친구 4개 화면에 `+` FAB 추가

**기타**
- 상세/목록 화면 공유 스타일 분리 (listScreen.ts, detailScreen.ts)
- 로그인/회원가입 디자인 업데이트
- react-native-svg, expo-linear-gradient 패키지 추가

---

## 6. 다른 PC에서 이어받기 절차

```bash
# 다른 PC에서
git pull origin main    # 또는 git clone <repo-url>
cd maka-app
npm install
npm start               # Expo 개발 서버

# Claude Code에서
# "HANDOFF.md 읽고 컨텍스트 파악해줘" 라고 하면 됨
```

---

## 7. 알려진 이슈 & TODO

### 시각 확인 필요
- [ ] MAKA 배경 마퀴 애니메이션 정상 동작 확인
- [ ] 각 게시판 FAB 버튼 → 글쓰기 화면 이동 확인
- [ ] 카테고리별 색상 (탭/카드/칩) 시각 확인

### 향후 작업
- [ ] 공지 마퀴 → Supabase `notices` 테이블 연동 (현재 더미 데이터)
- [ ] 광고 슬롯 → 실제 광고 SDK 연동 (현재 플레이스홀더)
- [ ] 핫플 게시판 글쓰기 화면 없음 (admin FAB만 존재, 연결 안됨)
- [ ] 만화 게시판 글쓰기/업로드 기능 없음
- [ ] 유튜브 게시판 FAB/글쓰기 버튼 없음 (YoutubeWriteScreen은 존재)
- [ ] `BOARD_SIG` / `BOARD_CHIP_INK` 레거시 상수 → 완전 CAT_COLORS 전환
- [ ] 테스트 스크립트 없음 (lint/test 미설정)
- [ ] 디자인 참조 파일: `design/MAKA (standalone)1.html` (30MB, .gitignore 처리됨 — 로컬에만 존재)

---

## 8. Supabase 테이블 참조

| 테이블 | 용도 |
|---|---|
| `profiles` | 유저 프로필 (nickname, level, is_admin, avatar_url) |
| `safe_worries` | 고민 (뷰 — worries + content filter) |
| `game_tips` | 게임 팁 |
| `game_friends` | 게임 친구 모집 |
| `fashion_posts` | 패션 사진 |
| `hotplaces` | 핫플/여행 |
| `book_reviews` | 독후감 |
| `tmis` | TMI |
| `tmi_reactions` | TMI 리액션 (중복 방지) |
| `tips` | 꿀팁 |
| `mangas` | 4컷 만화 |
| `youtube_videos` | 유튜브 추천 |
| `reports` | 신고 |

RPC 함수: `add_points`, `increment_counter`, `admin_delete_post`

---

## 9. 커밋 히스토리

```
b8ba192 D3 디자인 대규모 업데이트 - 홈배경/탭바/픽셀아이콘/카테고리색상/FAB
5459452 기능 안정화 - FK 관계 수정, 사진 업로드, TMI 리액션 제한, 목록 자동 새로고침
e81c349 출시 전 보안 점검 완료 - RLS 재정비, 신고/금칙어/포인트 RPC, 프로필 조회 안정화
d261eb7 카드 이미지 전체 적용 - 치비 카툰 스타일 통일, 게임팁 디자인 개선
362d6af 3-4단계 진행 - 카드기능 완성, 불규칙그리드, TOP3마퀴, 내가쓴글
74ee76b 2단계 완료 - 프로필/친구/만화/게임팁/패션/고민 기능 추가
cf9e80e MAKA 초기 개발 - 홈화면, 네비게이션, Supabase 연결, 로그인/회원가입 완성
a7f73af Initial commit
```
