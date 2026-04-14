export type AuthStackParamList = {
  Login: undefined;
  SignUp: undefined;
};

export type MainStackParamList = {
  Home: undefined;
  Profile: undefined;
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
};

// CardGrid 하위 호환용
export type RootStackParamList = MainStackParamList;
