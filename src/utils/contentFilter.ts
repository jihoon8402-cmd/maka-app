const BLOCKED_WORDS = [
  '시발', '씨발', '병신', '지랄', '개새끼', '닥쳐',
  '느금마', '니미', '엠창', '썅', '좆', '씹',
];

const BLOCKED_PATTERNS: RegExp[] = [
  /[ㅅㅆ][ㅂ]/, /[ㅂ][ㅅㅆ]/, /[ㅈ][ㄹ]/, /[ㅁ][ㅊ]/, /ㅄ/,
  /\d{2,3}[-.\s]?\d{3,4}[-.\s]?\d{4}/, // 전화번호
];

export function checkContent(text: string): { ok: boolean; reason?: string } {
  const lower = text.toLowerCase();

  for (const word of BLOCKED_WORDS) {
    if (lower.includes(word)) {
      return { ok: false, reason: '부적절한 표현이 포함되어 있어요.' };
    }
  }

  for (const pattern of BLOCKED_PATTERNS) {
    if (pattern.test(text)) {
      if (pattern.source.includes('\\d')) {
        return { ok: false, reason: '전화번호는 게시할 수 없어요. (개인정보 보호)' };
      }
      return { ok: false, reason: '부적절한 표현이 포함되어 있어요.' };
    }
  }

  return { ok: true };
}
