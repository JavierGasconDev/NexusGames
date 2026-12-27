export interface Platform {
  id: string;
  name: string;
  manufacturer: string;
  icon_path?: string;
  console_image_path?: string | null;
  default_emulator_path?: string;
  default_emulator_args?: string;
}

export type CompletionStatus = 'not_played' | 'playing' | 'completed' | 'mastered' | 'abandoned';

export interface CollectionItem {
  id: string;
  name: string;
  description?: string;
  game_count: number;
  created_at: string;
}

export interface GameItem {
  id: string;
  title: string;
  platform_id: string;
  platform_name: string;
  release_date?: string;
  developer?: string;
  publisher?: string;
  description?: string;
  rating: number;
  is_favorite: number;
  play_time_minutes: number;
  last_played_at?: string;
  completion_status?: CompletionStatus;
  completed_at?: string;
  trailer_url?: string;
  hltb_id?: number;
  hltb_main?: number;
  hltb_extra?: number;
  hltb_complete?: number;
  cover_path?: string;
  boxart_path?: string;
  hero_path?: string;
  logo_path?: string;
  icon_path?: string;
  music_path?: string;
  executable_path?: string;
  arguments?: string;
  custom_emulator_path?: string;
  is_emulator?: number;
  tier?: string | null;
  tier_order?: number;
}

export interface CollectionTierItem {
  id: string;
  title: string;
  platform_id: string;
  platform_name?: string;
  tier: string | null;
  tier_order: number;
  cover_path?: string;
}

export interface ActiveGameSession {
  gameId: string;
  title: string;
  platformId: string;
  platformName: string;
  coverPath?: string;
  boxartPath?: string;
  startTime: number;
  pid?: number;
}

export interface ElectronAPI {
  getPlatforms: () => Promise<Platform[]>;
  getConsoleImage: (platformId: string) => Promise<string | null>;
  updatePlatformEmulator: (payload: { platformId: string; emulatorPath: string; emulatorArgs: string }) => Promise<boolean>;

  getGames: (platformId?: string) => Promise<GameItem[]>;
  getGameById: (gameId: string) => Promise<GameItem | null>;
  addGameManual: (payload: {
    title: string;
    platformId: string;
    executablePath: string;
    isEmulator: boolean;
    arguments?: string;
    description?: string;
    releaseDate?: string;
    rating?: number;
    coverImageUrl?: string;
  }) => Promise<{ success: boolean; gameId: string }>;
  deleteGame: (gameId: string) => Promise<boolean>;
  toggleFavorite: (gameId: string) => Promise<boolean>;
  setGameCompletionStatus: (payload: { gameId: string; status: CompletionStatus }) => Promise<boolean>;
  setGameTrailerUrl: (payload: { gameId: string; trailerUrl: string | null }) => Promise<boolean>;
  setGameRating: (payload: { gameId: string; rating: number }) => Promise<boolean>;
  searchGameTrailer: (payload: { title: string; platformName?: string }) => Promise<Array<{ id: string; title: string; thumbnail: string; source: string }>>;
  searchHltb: (payload: { title: string }) => Promise<Array<{
    id: number;
    title: string;
    imageUrl: string;
    mainStory: number | null;
    mainExtra: number | null;
    completionist: number | null;
    url: string;
  }>>;
  setGameHltbData: (payload: {
    gameId: string;
    hltbId: number | null;
    hltbMain: number | null;
    hltbExtra: number | null;
    hltbComplete: number | null;
  }) => Promise<boolean>;

  launchGame: (gameId: string) => Promise<{ success: boolean; message: string }>;
  getActiveGameSession: () => Promise<ActiveGameSession | null>;
  killGame: (gameId: string) => Promise<boolean>;
  onGameSessionChanged: (callback: (session: ActiveGameSession | null) => void) => () => void;

  selectFolder: () => Promise<string | null>;
  selectFile: (extensions?: string[]) => Promise<string | null>;
  scanFolder: (folderPath: string, platformId: string) => Promise<number>;
  importSteamGames: () => Promise<number>;
  importEpicGames: () => Promise<number>;
  importGogGames: () => Promise<number>;
  importAllStores: () => Promise<{ steam: number; epic: number; gog: number; total: number }>;

  updateGameLaunchConfig: (payload: { gameId: string; executablePath: string; arguments?: string; customEmulatorPath?: string; isEmulator?: boolean }) => Promise<boolean>;
  setRawgApiKey: (key: string) => Promise<boolean>;

  getSteamGridDbApiKey: () => Promise<string>;
  setSteamGridDbApiKey: (key: string) => Promise<boolean>;
  searchSteamGridDb: (query: string) => Promise<any[]>;
  getSteamGridDbAssets: (sgdbGameId: number) => Promise<{ grids: any[]; heroes: any[]; logos: any[]; icons: any[] }>;
  applySteamGridDbAsset: (payload: { gameId: string; assetType: 'cover' | 'hero' | 'logo' | 'icon'; imageUrl: string }) => Promise<string | null>;
  removeGameAsset: (payload: { gameId: string; assetType: 'cover' | 'hero' | 'logo' | 'icon' }) => Promise<boolean>;

  getIgdbCredentials: () => Promise<{ clientId: string; clientSecret: string } | null>;
  setIgdbCredentials: (payload: { clientId: string; clientSecret: string }) => Promise<boolean>;

  searchMetadata: (query: string) => Promise<any[]>;
  syncMetadata: (gameId: string, rawgId: number) => Promise<boolean>;
  applyCustomMetadata: (payload: { gameId: string; description?: string; releaseDate?: string; rating?: number; coverImageUrl?: string }) => Promise<boolean>;

  updateGameTitle: (payload: { gameId: string; title: string }) => Promise<boolean>;
  setCustomBoxart: (payload: { gameId: string; filePath?: string; fileBuffer?: ArrayBuffer; fileName?: string }) => Promise<string | null>;
  setCustomMusic: (payload: { gameId: string; filePath?: string; fileBuffer?: ArrayBuffer; fileName?: string; remoteUrl?: string }) => Promise<{ success: boolean; musicPath?: string; error?: string }>;
  removeCustomMusic: (gameId: string) => Promise<{ success: boolean; error?: string }>;
  searchYouTubeMusic: (payload: { gameTitle: string; customQuery?: string; platformName?: string }) => Promise<Array<{ id: string; title: string; thumbnail: string }>>;
  downloadYouTubeMusic: (payload: { gameId: string; videoId: string }) => Promise<{ success: boolean; musicPath?: string; title?: string; error?: string }>;

  openItemFolder: (filePath: string) => Promise<boolean>;
  openUserDataFolder: () => Promise<boolean>;
  exportAllData: () => Promise<{ success: boolean; filePath?: string; canceled?: boolean; error?: string }>;
  getStorageStats: () => Promise<{
    totalGames: number;
    dbSizeBytes: number;
    mediaFileCount: number;
    mediaSizeBytes: number;
  }>;

  getCollections: () => Promise<CollectionItem[]>;
  createCollection: (payload: { name: string; description?: string }) => Promise<string>;
  deleteCollection: (collectionId: string) => Promise<boolean>;
  getGameCollections: (gameId: string) => Promise<string[]>;
  getCollectionGameIds: (collectionId: string) => Promise<string[]>;
  setGameCollections: (payload: { gameId: string; collectionIds: string[] }) => Promise<boolean>;
  getCollectionTierList: (collectionId: string) => Promise<CollectionTierItem[]>;
  saveCollectionTierList: (payload: {
    collectionId: string;
    tiers: Array<{ gameId: string; tier: string | null; tierOrder: number }>;
  }) => Promise<boolean>;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

