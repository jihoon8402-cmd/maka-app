# MAKA D3 Arcade Pixel Design Spec

HTML 디자인 파일에서 추출한 D3 아케이드 픽셀 테마 규격.
RN 화면 변환 시 이 문서를 참고.

---

## 1. D3 아케이드 색상 팔레트 (PIX_THEMES.arcade)

### 메인 컬러
| 역할 | Hex | 용도 |
|---|---|---|
| ink (잉크/외곽선) | `#14243B` | 모든 외곽선, 텍스트, 그림자 |
| bgTop (배경 상단) | `#39A7F0` | 하늘색 그라데이션 시작 |
| bgBot (배경 하단) | `#7CCBFF` | 하늘색 그라데이션 끝 |
| cloud (구름) | `#FFFFFF` | 흰 구름 |
| accent (강조색) | `#E5533C` | 빨간 강조, FAB 버튼, 하트 |
| coin (코인/태그) | `#FFD23F` | 노란 코인, 태그 배경, LV 배지 |
| coinH (코인 하이라이트) | `#FFF0A8` | 코인 밝은 면 |

### 5-톤 팔레트 (tones[0~4])
| Index | Hex | 용도 |
|---|---|---|
| tones[0] | `#5BC8FF` | 밝은 하늘, 카드 배경 |
| tones[1] | `#46C25C` | 초록, 카드 배경 |
| tones[2] | `#F0973C` | 오렌지, 카드 배경 |
| tones[3] | `#FFD23F` | 노랑, 카드 배경 |
| tones[4] | `#8FDBFF` | 연한 하늘, 카드 배경 |

### 지형 컬러
| 역할 | Hex |
|---|---|
| ground (지면) | `#A6552B` |
| groundEdge (지면 테두리) | `#6E3417` |
| grass (잔디) | `#46C25C` |

### 마퀴/밴드
| 역할 | Hex |
|---|---|
| band (카드 하단 밴드) | `rgba(20,36,59,0.82)` |
| bandText | `#FFFFFF` |
| marqueeBar | `#14243B` |
| marqueeText | `#0E2947` |
| fg (전경 텍스트) | `#0E2947` |

### CSS 변수 (.pix scope)
```css
--sky-1:   #6FB7FF
--sky-2:   #A9DBFF
--sky-3:   #CBEBFF
--cloud:   #FFFFFF
--brick:   #C15A2B
--brick-d: #8E3B18
--grass:   #4CC35E
--grass-d: #2F9147
--coin:    #FFD23F
--coin-h:  #FFF0A8
--pipe:    #3FB24B
--pipe-d:  #227A2E
--pink:    #FF6FB5
--orange:  #FF9F2E
--red:     #E5533C
--purple:  #8B5CF6
--ink:     #14142B
```

---

## 2. 홈 화면 레이아웃 규칙

### 전체 구조 (위→아래)
```
┌────────────────────────────┐
│ HEADER (sticky, gradient)  │  배경: bgTop→transparent 그라데이션
│  [Star] MAKA [LV badge]   │  MAKA 타이틀: pixfont-en, 텍스트 스트로크
├────────────────────────────┤
│ HUD Bar                    │  코인×00 · 하트×03 · TIME 999
├────────────────────────────┤
│ 배경: 구름, 코인, 블록     │  PixCloud, IconCoin, PixBlock
│ (absolute, z-index:0)      │  cloud-a, cloud-b 애니메이션
│                            │
│ STAGE CARDS (Shelf rows)   │  z-index:1
│  ┌──────┬─────┐            │
│  │01 만화│02팁 │ flex 2:1  │  Shelf = flexbox row, gap:9
│  └──────┴─────┘            │
│  ┌────────────┐            │
│  │  03 고민    │ flex 1    │  각 Shelf: margin-bottom: 26
│  └────────────┘            │
│  ┌──AD 배너───┐            │  3px dashed border
│  └────────────┘            │
│  ┌──────┬─────┐            │
│  │04패션 │05친구│ flex 1.3:1│
│  └──────┴─────┘            │
│  ... (6개 더) ...           │
│                            │
│  MANITO TREASURE BLOCK     │  풀 너비, 어두운 그라데이션
├────────────────────────────┤
│ GROUND (벽돌 패턴 + 잔디)  │  24px 높이 + 8px 잔디
├────────────────────────────┤
│ BOTTOM MARQUEE (sticky)    │  marqueeBar 배경, 흐르는 태그들
└────────────────────────────┘
```

### StageCard 구조
```
┌─────────────────────┐  pixbox deep 클래스
│ no (좌상단 8px)      │  외곽선: 3px solid ink
│           tag (우상단)│  그림자: inset highlight + 5px 5px ink
│                     │
│    [Icon 중앙]       │  bob 애니메이션
│                     │
│ ▓▓▓ titleband ▓▓▓▓  │  반투명 어두운 밴드, 텍스트 그림자
└─────────────────────┘
```

### Shelf (카드 행)
- `display: flex`, `gap: 9px`
- `margin-bottom: 26px` (상하 간격 넓힘 → 배경이 보이게)
- `align-items: stretch`
- 각 카드에 flex 비율 지정 (예: 2:1, 1.3:1, 1:1.7)

---

## 3. Px 컴포넌트 (픽셀 아이콘 렌더러)

### 원리
SVG `<rect>` 기반 픽셀아트 렌더러.
문자열 배열(grid)의 각 문자를 map 딕셔너리로 색상 매핑.

### 사용법 (HTML 원본)
```jsx
<Px grid={['..kkkk..', '.kyyyyk.', 'kyyyyyyk', '..kkkk..']}
   map={{ k: '#14243B', y: '#FFD23F' }}
   s={4}  // scale: 1 pixel = 4px
/>
```

### 아이콘 목록 (모두 grid 문자열 배열)
| 이름 | 크기(대략) | 용도 |
|---|---|---|
| IconCoin | 10x10 | 코인 (coin-spin 애니) |
| IconComic | 11x9 | 4컷 만화 |
| IconController | 11x7 | 게임 팁 |
| IconShirt | 10x8 | 패션 |
| IconChat | 10x9 | 고민 |
| IconFriends | 9x6 | 게임 친구 |
| IconPin | 8x9 | 장소 |
| IconBook | 9x7 | 독후감 |
| IconBulb | 8x9 | 꿀팁 |
| IconTv | 10x8 | 유튜브 |
| IconGift | 10x8 | 마니또 |
| IconStar | 10x9 | 별/레벨 |
| IconHeart | 7x6 | 하트/좋아요 |

### 색상 매핑 (iconMap)
```
k = ink       (외곽선)
w = cloud     (흰색)
y = coin      (노랑)
h = coinH     (밝은 노랑)
o = tones[2]  (오렌지)
r = accent    (빨강)
g = tones[2]
G = groundEdge
b = tones[1]  (초록)
p = accent
```

### 장식 요소
| 이름 | 용도 |
|---|---|
| PixCloud | 12x6 구름 (2종 속도 애니) |
| PixPipe | 10x9 파이프 |
| PixBlock | 8x8 물음표/벽돌 블록 |
| PixBgMarquee | 대각선 24도 회전 MAKA 텍스트 흐름 (opacity 0.16) |

---

## 4. 공통 스타일 클래스

### .pix (루트 스코프)
```css
font-family: 'Galmuri11', 'DungGeunMo', monospace
-webkit-font-smoothing: none  /* 안티앨리어싱 끔 */
```

### .pixfont (한글 픽셀 폰트)
```css
font-family: 'Galmuri11', monospace
```
→ RN에서: `fontFamily: 'NeoDunggeunmo'`

### .pixfont-en (영문 픽셀 폰트)
```css
font-family: 'Press Start 2P', 'Galmuri11', monospace
```
→ RN에서: `fontFamily: 'NeoDunggeunmo-Code'` 또는 별도 영문 픽셀폰트

### .pixbox (픽셀 카드/박스)
```css
border: 3px solid var(--ink)
border-radius: 0           /* 각진 모서리 */
box-shadow:
  inset 0 3px 0 rgba(255,255,255,.45),   /* 상단 내부 하이라이트 */
  inset 0 -4px 0 rgba(0,0,0,.18),        /* 하단 내부 그림자 */
  4px 4px 0 var(--ink)                    /* 외부 하드 그림자 */
image-rendering: pixelated
```

### .pixbox.deep (강조 박스)
```css
box-shadow:
  inset 0 3px 0 rgba(255,255,255,.4),
  inset 0 -5px 0 rgba(0,0,0,.22),
  5px 5px 0 var(--ink)     /* 더 큰 그림자 */
```

### .titleband (카드 하단 제목 밴드)
```css
font-family: 'Galmuri11', monospace
font-size: 14px
color: #fff
text-shadow: 2px 2px 0 rgba(0,0,0,.55)
```

### 애니메이션
| 클래스 | 효과 |
|---|---|
| `.cloud-a` | 구름 좌우 표류 (9s ease-in-out alternate) |
| `.cloud-b` | 구름 좌우 표류 (13s ease-in-out alternate) |
| `.coin-spin` | 코인 회전 (1.8s steps(1)) |
| `.bob` | 상하 떠다님 (3s ease-in-out) |
| `.bob2` | 상하 떠다님 (4.5s ease-in-out) |
| `.pix-diag` | MAKA 텍스트 대각선 흐름 (60s linear) |
| `.marquee-track` | 하단 마퀴 수평 스크롤 (48s) |

---

## 5. 공통 UI 컴포넌트 (content_pixel.jsx)

### pixCard (카드 스타일)
```js
{ background: '#fff', border: '3px solid ' + ink, boxShadow: '4px 4px 0 ' + ink }
```

### pixScreen (화면 배경)
```js
{
  background: `linear-gradient(180deg, ${bgTop} 0%, ${bgBot} 100%)`,
  isolation: 'isolate',
  color: ink,
}
```

### PixHeaderBar (상단 헤더)
- sticky, z-index:6
- 배경: bgTop → transparent 그라데이션
- 구성: [뒤로 버튼] [제목 pixfont 16px] [우측 액션]

### PixChip (필터 칩)
- active: coin 배경 + 2px 그림자
- inactive: tones[0] 배경, 그림자 없음
- border: 2px solid ink

### PixTag (태그 뱃지)
- 배경: coin (또는 커스텀)
- border: 2px solid ink
- boxShadow: 2px 2px 0 ink
- fontSize: 10px

### PixFab (플로팅 액션 버튼)
- 58x58, pixbox deep
- background: accent (#E5533C)
- 십자 아이콘 (Px 렌더)

### PxLike / PxCmt (좋아요/댓글 아이콘)
- 5x5 그리드, scale 2
- 하트: accent 색, 외곽 ink
- 댓글: 흰색 내부, ink 외곽

---

## 6. RN 변환 매핑 요약

| HTML/CSS | React Native |
|---|---|
| `font-family: 'Galmuri11'` | `fontFamily: 'NeoDunggeunmo'` |
| `font-family: 'Press Start 2P'` | `fontFamily: 'NeoDunggeunmo-Code'` |
| `border: 3px solid #14243B` | `borderWidth: 3, borderColor: '#14243B'` |
| `box-shadow: 4px 4px 0 ink` | `shadowColor/Offset` (iOS) + `elevation` (Android) |
| `border-radius: 0` | `borderRadius: 0` |
| SVG `<Px>` 컴포넌트 | `react-native-svg` `<Svg><Rect/>` |
| CSS animation | `Animated` API 또는 `react-native-reanimated` |
| `linear-gradient` | `expo-linear-gradient` |
| `position: sticky` | 별도 처리 (ScrollView header) |
