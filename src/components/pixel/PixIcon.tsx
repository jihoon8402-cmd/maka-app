import React, { memo } from 'react';
import Svg, { Rect } from 'react-native-svg';
import { ICON_MAP } from '../../theme/arcade';

interface Props {
  grid: readonly string[];
  map?: Record<string, string>;
  s?: number; // scale: 1 pixel = s px (default 4)
}

/**
 * 문자열 배열 grid의 각 문자를 map 딕셔너리로 색상 매핑하여
 * SVG <Rect> 기반 픽셀아트를 렌더링합니다.
 * '.' 또는 ' '은 투명(skip).
 */
function PixIconInner({ grid, map = ICON_MAP, s = 4 }: Props) {
  const rows = grid.length;
  const cols = Math.max(...grid.map(r => r.length));
  const w = cols * s;
  const h = rows * s;

  const rects: React.ReactElement[] = [];
  for (let y = 0; y < rows; y++) {
    const row = grid[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const fill = map[ch] ?? '#FF00FF'; // 매핑 누락 시 마젠타(디버그)
      rects.push(
        <Rect key={`${y}-${x}`} x={x * s} y={y * s} width={s} height={s} fill={fill} />
      );
    }
  }

  return (
    <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      {rects}
    </Svg>
  );
}

export const PixIcon = memo(PixIconInner);

// ─── 아이콘 grid 데이터 ─────────────────────────────────────────

// 1. Coin (10x10)
export const GRID_COIN: readonly string[] = [
  '...kkkk...',
  '..kyyyyk..',
  '.kyhhyyyk.',
  'kyhyyyyyyk',
  'kyhyyyyyyk',
  'kyhyyyyyyk',
  'kyyyyyyyyk',
  '.kyyyyyyk.',
  '..kyyyyk..',
  '...kkkk...',
];

// 2. 4컷 만화 — 2x2 만화 프레임 (명암 있는 프레임 + 컷 내용)
export const GRID_COMIC: readonly string[] = [
  'kkkkkkkkkkkkk',
  'kwwwwwkhhhhhk',
  'kwzzwwkhwyywk',
  'kwzwwwkhyywwk',
  'kwwwwskhwwwsk',
  'kkkkkkkkkkkkk',
  'kwwwwwkhhhhhk',
  'kwrrwwkhwggwk',
  'kwrwwskhggwsk',
  'kwwwsskhwwssk',
  'kkkkkkkkkkkkk',
];

// 3. 게임 팁 — 게임패드 (십자키 + A/B 버튼)
export const GRID_CONTROLLER: readonly string[] = [
  '.kkkkkkkkkkkkk.',
  'koooooooooooook',
  'koowoooooyyoook',
  'kowwwoooooorrok',
  'koowooooooooook',
  'koooooooooooook',
  '.kkkkkkkkkkkkk.',
  '..kk.......kk..',
];

// 4. 오늘 뭐 입었어 — 티셔츠 (소매 명암 + 하이라이트)
export const GRID_SHIRT: readonly string[] = [
  'kkk....kkk',
  'krnkkkkrnk',
  'krrnkknrrrk',
  'krrrrrrrrrnk',
  '.krrrrrrrnk.',
  '.krhhrrrrk.',
  '.krhrrrrrk.',
  '.krrrrrrrk.',
  '.kkkkkkkkk.',
];

// 5. 고민 털어놓기 — 말풍선 (하이라이트 + 점 3개)
export const GRID_CHAT: readonly string[] = [
  '.kkkkkkkkkk.',
  'kwwwwwwwwhhk',
  'kwwwwwwwwhhk',
  'kwkwkwkwwhhk',
  'kwwwwwwwwhhk',
  'kwwwwwwwwhhk',
  '.kkkkkwwhhk.',
  '....kkkwhk..',
  '......kkk...',
];

// 6. 게임 친구 구하기 — 두 사람(듀오, 명암)
export const GRID_FRIENDS: readonly string[] = [
  '.kk....kk.',
  'kzzk..kggk',
  'kzznk.kggnk',
  '.kk....kk.',
  'kzzznkkggggk',
  'kzzznkkggggk',
  'kzzznkkggggk',
  'kkkkk.kkkkkk',
];

// 7. 가볼까 — 지도 핀 (하이라이트 + 그림자)
export const GRID_PIN: readonly string[] = [
  '..kkkk..',
  '.krhhrk.',
  'krwwwrrk',
  'krwkkwrk',
  'krwwwwrk',
  'krrrrrrk',
  '.krrrrk.',
  '..krrk..',
  '...kk...',
];

// 8. 독후감 & 책 — 펼친 책 (페이지 명암 + 책갈피)
export const GRID_BOOK: readonly string[] = [
  '.kkkkkkkkkk.',
  'kzzzkkggggk',
  'kzwwzkgwwgk',
  'kzwhzkgwhgk',
  'kzwwzkgwwgk',
  'kzwhzkgwhgk',
  'kzznkkggnnk',
  '.kkkkkkkkk.',
];

// 9. 흔한 꿀팁 — 전구 (유리 하이라이트 + 소켓)
export const GRID_BULB: readonly string[] = [
  '..kkkk..',
  '.khhyyk.',
  'khyyyyrk',
  'khyyyyrk',
  'khyyyyrk',
  '.kyyyrk.',
  '.knnnnk.',
  '..kkkk..',
  '..knnk..',
];

// 10. 오늘의 TMI — 말풍선 + 느낌표 (강조색 느낌표)
export const GRID_TMI: readonly string[] = [
  '.kkkkkkkk.',
  'kyyyyyyhhk',
  'kyyrkyyhhk',
  'kyyrkyyhhk',
  'kyyyyyyhhk',
  'kyyrkyyhhk',
  '.kkkkkkhk.',
  '..kkk.....',
  '.kk.......',
];

// 11. Tv (12x9)
export const GRID_TV: readonly string[] = [
  '..k......k..',
  '...k....k...',
  'kkkkkkkkkkkk',
  'kzzzzzzzzzzk',
  'kzwkzzzzzzzk',
  'kzwwkzzzzrzk',
  'kzwkzzzzzzzk',
  'kzzzzzzzzzzk',
  'kkkkkkkkkkkk',
];

// 12. Gift (10x8)
export const GRID_GIFT: readonly string[] = [
  '..k.kk.k..',
  '.kykkkkyk.',
  'kkkkyykkkk',
  'krrkyykrrk',
  'krrkyykrrk',
  'kookyykook',
  'kookyykook',
  'kkkkkkkkkk',
];

// 13. Star (10x9)
export const GRID_STAR: readonly string[] = [
  '....kk....',
  '...kyyk...',
  '...kyyk...',
  'kkkkyykkkk',
  'kyyyyyyyyk',
  '.kyyyyyyk.',
  '.kyykkyyk.',
  'kykk..kkyk',
  'kk......kk',
];

// 14. Heart (7x6)
export const GRID_HEART: readonly string[] = [
  '.kk.kk.',
  'krrkrrk',
  'krrrrrk',
  '.krrrk.',
  '..krk..',
  '...k...',
];

// 15. Pen — 글쓰기 탭바 아이콘 (8x8 대각선 펜)
export const GRID_PEN: readonly string[] = [
  '......kk',
  '.....kkk',
  '....kkk.',
  '...kkk..',
  '..kkk...',
  '.kkk....',
  'kkk.....',
  'kk......',
];

// ─── 장식 요소 ────────────────────────────────────

// Cloud (12x6)
export const GRID_CLOUD: readonly string[] = [
  '....kkkk....',
  '..kkwwwwkk..',
  '.kwwwwwwwwk.',
  'kkwwwwwwwwkk',
  'kwwwwwwwwwwk',
  '.kkkkkkkkkk.',
];

// Pipe (10x9)
export const GRID_PIPE: readonly string[] = [
  'kkkkkkkkkk',
  'kggggggggk',
  'kgkggggkgk',
  'kkkkkkkkkk',
  '..kggggk..',
  '..kgkggk..',
  '..kggggk..',
  '..kggggk..',
  '..kkkkkk..',
];

// Block — question mark block (8x8)
export const GRID_BLOCK: readonly string[] = [
  'kkkkkkkk',
  'kooooooo',
  'ko.yy.ok',
  'ko...yok',
  'ko..yook',
  'ko..yook',
  'ko...ook',
  'kkkkkkkk',
];

// ─── 편의용 전체 내보내기 ────────────────────────────────

export const ICONS = {
  coin:       GRID_COIN,
  comic:      GRID_COMIC,
  controller: GRID_CONTROLLER,
  shirt:      GRID_SHIRT,
  chat:       GRID_CHAT,
  friends:    GRID_FRIENDS,
  pin:        GRID_PIN,
  book:       GRID_BOOK,
  bulb:       GRID_BULB,
  tmi:        GRID_TMI,
  tv:         GRID_TV,
  gift:       GRID_GIFT,
  star:       GRID_STAR,
  heart:      GRID_HEART,
  pen:        GRID_PEN,
  cloud:      GRID_CLOUD,
  pipe:       GRID_PIPE,
  block:      GRID_BLOCK,
} as const;
