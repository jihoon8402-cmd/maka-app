// MAKA 파스텔 테마 — 색상 & 폰트 상수 (2026-12 리뉴얼)
// 예전 픽셀 아케이드 테마(PIX/FONT) 이름은 그대로 두고 값만 파스텔로 바꿨어요.
// 새 코드는 MK 를 쓰세요.

export const MK = {
  bg: '#F4F1FF',        // 화면 배경 (연보라)
  card: '#FFFFFF',
  ink: '#2D2550',       // 기본 글자
  sub: '#5E5780',       // 보조 글자
  faint: '#8A84A8',     // 아주 옅은 글자
  line: '#ECE8F7',      // 구분선
  primary: '#4B3F8C',   // 진보라 (버튼·강조)
  pink: '#FF8FA8',      // 글쓰기 버튼
  pinkInk: '#B0124A',
  danger: '#D93A4A',
  // 카드 파스텔
  yellow: '#FFE9A8',
  blue: '#CFE0FF',
  rose: '#FFD6E0',
  mint: '#D9F2E3',
  lilac: '#E6DBFF',
  peach: '#FFE2C6',
  sky: '#DCEBFF',
  // 배경 흐르는 글씨 색
  flow: ['#FF7FA0', '#6FB6FF', '#FFC23D'] as const,
  radius: 20,
} as const;

// 부드러운 그림자 (iOS/Android 공통으로 펼쳐 쓰기)
export const SHADOW = {
  shadowColor: '#50468C',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.12,
  shadowRadius: 10,
  elevation: 3,
} as const;

export const PIX = {
  ink: MK.ink,
  skyTop: MK.bg,
  skyBot: MK.bg,
  cloud: '#FFFFFF',
  accent: MK.pink,
  coin: '#FFD35C',
  coinH: '#FFF0A8',
  ground: '#C98757',
  groundEdge: '#7A3F14',
  grass: '#7FCF9A',
  band: 'rgba(255,255,255,0.88)',
  bandText: MK.ink,
  marqueeBar: MK.primary,
  marqueeText: MK.ink,
  fg: MK.ink,
  tones: [MK.blue, MK.mint, MK.peach, MK.yellow, MK.sky] as const,
  brick: '#E8A07A',
  brickD: '#C97B52',
  grassD: '#3F9A62',
  pipe: '#7FCF9A',
  pipeD: '#3F9A62',
  pink: MK.pink,
  orange: '#FFB26B',
  red: MK.danger,
  purple: MK.primary,
} as const;

// 폰트: 한글 = Jua(둥근 글씨), 영문 = Fredoka Bold — App.tsx 에서 로딩
export const FONT = {
  pixKR: 'Jua',
  pixEN: 'Fredoka',
  kr: 'Jua',
  en: 'Fredoka',
} as const;

// (예전 픽셀 아이콘용 — 남은 곳이 없어지면 삭제)
export const ICON_MAP: Record<string, string> = {
  k: PIX.ink, w: PIX.cloud, y: PIX.coin, h: PIX.coinH, o: PIX.orange, r: PIX.red,
  g: PIX.grassD, G: PIX.groundEdge, B: PIX.groundEdge, b: '#6FB6FF', p: PIX.pink,
  v: PIX.purple, z: '#6FB6FF', l: MK.sky, s: PIX.coinH, n: PIX.groundEdge,
  d: PIX.ink, u: PIX.groundEdge, c: PIX.grassD,
};
