// MAKA D3 Arcade Pixel — 색상 & 폰트 상수
// design/D3_ARCADE_SPEC.md 기반

export const PIX = {
  // 메인 컬러
  ink: '#14243B',
  skyTop: '#39A7F0',
  skyBot: '#7CCBFF',
  cloud: '#FFFFFF',
  accent: '#E5533C',
  coin: '#FFD23F',
  coinH: '#FFF0A8',

  // 지형
  ground: '#A6552B',
  groundEdge: '#6E3417',
  grass: '#46C25C',

  // 밴드 / 마퀴
  band: 'rgba(20,36,59,0.82)',
  bandText: '#FFFFFF',
  marqueeBar: '#14243B',
  marqueeText: '#0E2947',
  fg: '#0E2947',

  // 5-톤 팔레트 (카드 배경)
  tones: ['#5BC8FF', '#46C25C', '#F0973C', '#FFD23F', '#8FDBFF'] as const,

  // CSS 변수 매핑 보조색
  brick: '#C15A2B',
  brickD: '#8E3B18',
  grassD: '#2F9147',
  pipe: '#3FB24B',
  pipeD: '#227A2E',
  pink: '#FF6FB5',
  orange: '#FF9F2E',
  red: '#E5533C',
  purple: '#8B5CF6',
} as const;

// 폰트
export const FONT = {
  pixKR: 'NeoDunggeunmo',      // 한글 픽셀
  pixEN: 'NeoDunggeunmo-Code', // 영문/코드 픽셀
} as const;

// 아이콘 grid → 색 매핑 딕셔너리
export const ICON_MAP: Record<string, string> = {
  k: PIX.ink,
  w: PIX.cloud,
  y: PIX.coin,
  h: PIX.coinH,
  o: PIX.tones[2],  // 오렌지
  r: PIX.accent,    // 빨강
  g: PIX.tones[1],  // 초록
  G: PIX.groundEdge,
  B: PIX.groundEdge,
  b: PIX.skyTop,    // 파랑
  p: PIX.pink,
  v: PIX.purple,
  z: PIX.tones[0],  // 스카이 블루
  l: PIX.tones[4],  // 라이트 스카이
  s: PIX.coinH,     // 하이라이트/섀도
  n: PIX.groundEdge, // 어두운 디테일
  d: PIX.ink,        // 잉크 (k 동의어)
  u: PIX.groundEdge,
  c: PIX.tones[1],   // 그린 (g 동의어)
};
