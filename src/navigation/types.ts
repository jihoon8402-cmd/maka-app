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
  MainTabs: { screen?: keyof TabParamList } | undefined;
  MangaList: undefined;
  MangaViewer: { id: string; title: string };
  GameTips: undefined;
  GameTipDetail: { id: string };
  GameTipWrite: undefined;
  Worry: undefined;
  WorryDetail: { id: string };
  WorryWrite: undefined;
  BookReview: undefined;
  BookReviewDetail: { id: string };
  BookReviewWrite: undefined;
  HoneyTip: undefined;
  TipDetail: { id: string };
  TipWrite: undefined;
  ComingSoon: { title: string };
  Balance: { id?: string } | undefined;
  BalanceAdmin: undefined;
  Debate: { id?: string } | undefined;
  DebateRead: { id: string };
  DebateWrite: { topicId: string };
  DebateAdmin: undefined;
  Line: { id?: string } | undefined;
  Quiz: undefined;
  LineAdmin: undefined;
  MangaUpload: undefined;
  GameNewsPaste: undefined;
  BookMonthAdmin: undefined;
};

// CardGrid 하위 호환용
export type RootStackParamList = MainStackParamList;
