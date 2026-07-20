export type AuthStackParamList = {
  Login: undefined;
  SignUp: undefined;
};

// 하단 탭 네비게이터
export type TabParamList = {
  HomeTab: undefined;
  PopularTab: undefined;
  WriteTab: undefined;   // 가짜 탭 — 모달만 열림
  MyTab: undefined;
};

export type MainStackParamList = {
  MainTabs: undefined;
  Home: undefined;
  Profile: undefined;
  Popular: undefined;
  Comic: undefined;
  GameTip: undefined;
  Worry: undefined;
  Fashion: undefined;
  Hotplace: undefined;
  Roblox: undefined;
  TMI: undefined;
  Food: undefined;
  MoneyTip: undefined;
  Minecraft: undefined;
  Friends: undefined;
  MangaList: undefined;
  MangaViewer: { id: string; title: string };
  GameTips: undefined;
  GameTipDetail: { id: string };
  GameTipWrite: undefined;
  FashionDetail: { id: string };
  FashionUpload: undefined;
  WorryDetail: { id: string };
  WorryWrite: undefined;
  HotplaceDetail: { id: string };
  BookReview: undefined;
  BookReviewDetail: { id: string };
  BookReviewWrite: undefined;
  HoneyTip: undefined;
  TipDetail: { id: string };
  TipWrite: undefined;
  YoutubePick: undefined;
  YoutubeWrite: undefined;
  GameFriendDetail: { id: string };
  GameFriendWrite: undefined;
};

// CardGrid 하위 호환용
export type RootStackParamList = MainStackParamList;
