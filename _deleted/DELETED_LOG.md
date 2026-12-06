# 삭제 기록 (MAKA)

삭제한 파일은 모두 git 기록에 남아 있어서 언제든 되살릴 수 있어요.
되살리는 방법 (터미널에서):

```
cd ~/maka-app
git show d154d8c:<파일 경로> > <파일 경로>
```

예: `git show d154d8c:src/screens/FashionScreen.tsx > src/screens/FashionScreen.tsx`

`d154d8c` = 삭제 직전 마지막 커밋 (2026-09-16 "게임팁 고정글/공식글 기능 추가")

---

## 2026-12-03 — 새 디자인 리뉴얼 전 정리

| 파일 | 이유 |
|---|---|
| src/screens/FashionScreen.tsx | "오늘 뭐 입었어?" 삭제 결정 (본인 사진 → 미성년자 위험) |
| src/screens/FashionDetailScreen.tsx | 위와 같음 |
| src/screens/FashionUploadScreen.tsx | 위와 같음 |
| src/screens/GameFriendsScreen.tsx | "게임 친구 구하기" 삭제 결정 (낯선 어른 접근 통로) |
| src/screens/GameFriendDetailScreen.tsx | 위와 같음 |
| src/screens/GameFriendWriteScreen.tsx | 위와 같음 |
| src/screens/HotplaceScreen.tsx | "가볼까?(지역 핫플)" 삭제 결정 |
| src/screens/HotplaceDetailScreen.tsx | 위와 같음 |
| src/screens/YoutubeScreen.tsx | 유튜브 추천 카드 없음 (안 쓰던 코드) |
| src/screens/YoutubeWriteScreen.tsx | 위와 같음 |
| src/services/youtube.ts | 유튜브 화면 전용 |
| src/screens/TMIScreen.tsx | TMI → "자유 이야기"(고민 게시판)로 합침. TMI 글은 테스트 글이라 옮기지 않음 |
| src/screens/PlaceholderScreens.tsx | "준비 중" 임시 화면 6개 (만화/게임팁/맛집/용돈/마인크래프트/친구). 새 ComingSoonScreen으로 대체 |
| src/components/MangaCard.tsx | 어디서도 안 쓰던 코드 |
| src/styles/theme.ts | 어디서도 안 쓰던 옛 테마 |
| 1.png (루트, 9MB) | 어디서도 안 쓰던 이미지 |

- 친구 관리 기능: 첫 출시에서 제외 (프로필의 "친구 관리" 버튼 삭제). 진짜 친구 화면 원본은 옛 ~/MAKA 폴더에 있었는데 그 폴더도 없음 → 나중에 새로 만들 것.
- DB 표(fashion_posts, game_friends, hotplaces, tmis, youtube_videos)는 지우지 않았음. Supabase에 그대로 있음.
