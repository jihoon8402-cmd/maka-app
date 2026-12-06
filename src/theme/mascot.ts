// 마카 마스코트 · 프로필 캐릭터 그림 모음
export const MASCOT = {
  bannerToday: require('../../assets/mascot/banner_today.jpg'),
  eventBoy: require('../../assets/mascot/event_boy.png'),
  comic: require('../../assets/mascot/card_comic.png'),
  game: require('../../assets/mascot/card_game.png'),
  balance: require('../../assets/mascot/card_balance.png'),
  quiz: require('../../assets/mascot/card_quiz.png'),
  line: require('../../assets/mascot/card_line.png'),
  tip: require('../../assets/mascot/card_tip.png'),
  talk: require('../../assets/mascot/card_talk.png'),
};

// 프로필 캐릭터 (첫 출시: 6마리 중 선택)
export const AVATARS = {
  cat: require('../../assets/mascot/avatar_cat.png'),
  dog: require('../../assets/mascot/avatar_dog.png'),
  bear: require('../../assets/mascot/avatar_bear.png'),
  rabbit: require('../../assets/mascot/avatar_rabbit.png'),
  penguin: require('../../assets/mascot/avatar_penguin.png'),
  fox: require('../../assets/mascot/avatar_fox.png'),
} as const;
export type AvatarKey = keyof typeof AVATARS;
export const AVATAR_KEYS = Object.keys(AVATARS) as AvatarKey[];
export const AVATAR_BG: Record<AvatarKey, string> = {
  cat: '#FFF4DC', dog: '#FDEBD9', bear: '#F3E6DA', rabbit: '#FFE8EE', penguin: '#E3ECFF', fox: '#FFE6D6',
};
export function avatarSource(key?: string | null) {
  return AVATARS[(key && key in AVATARS ? key : 'cat') as AvatarKey];
}
