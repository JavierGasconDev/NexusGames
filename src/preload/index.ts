import { contextBridge, ipcRenderer } from 'electron';

export const electronAPI = {
  getPlatforms: () => ipcRenderer.invoke('platforms:getAll'),
  getConsoleImage: (platformId: string) => ipcRenderer.invoke('platforms:getConsoleImage', platformId),
  updatePlatformEmulator: (payload: { platformId: string; emulatorPath: string; emulatorArgs: string }) =>
    ipcRenderer.invoke('platforms:updateEmulator', payload),

  getGames: (platformId?: string) => ipcRenderer.invoke('games:getAll', platformId),
  getGameById: (gameId: string) => ipcRenderer.invoke('games:getById', gameId),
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
  }) => ipcRenderer.invoke('games:addManual', payload),
  deleteGame: (gameId: string) => ipcRenderer.invoke('games:delete', gameId),
  toggleFavorite: (gameId: string) => ipcRenderer.invoke('games:toggleFavorite', gameId),
  setGameCompletionStatus: (payload: { gameId: string; status: string }) =>
    ipcRenderer.invoke('games:setCompletionStatus', payload),
  setGameTrailerUrl: (payload: { gameId: string; trailerUrl: string | null }) =>
    ipcRenderer.invoke('games:setTrailerUrl', payload),
  setGameRating: (payload: { gameId: string; rating: number }) =>
    ipcRenderer.invoke('games:setRating', payload),
  searchGameTrailer: (payload: { title: string; platformName?: string }) =>
    ipcRenderer.invoke('games:searchTrailer', payload),
  searchHltb: (payload: { title: string }) =>
    ipcRenderer.invoke('games:searchHltb', payload),
  setGameHltbData: (payload: { gameId: string; hltbId: number | null; hltbMain: number | null; hltbExtra: number | null; hltbComplete: number | null }) =>
    ipcRenderer.invoke('games:setHltbData', payload),

  launchGame: (gameId: string) => ipcRenderer.invoke('launcher:start', gameId),
  getActiveGameSession: () => ipcRenderer.invoke('launcher:getActiveSession'),
  killGame: (gameId: string) => ipcRenderer.invoke('launcher:killGame', gameId),
  onGameSessionChanged: (callback: (session: any) => void) => {
    const handler = (_event: any, session: any) => callback(session);
    ipcRenderer.on('games:session-changed', handler);
    return () => {
      ipcRenderer.removeListener('games:session-changed', handler);
    };
  },

  selectFolder: () => ipcRenderer.invoke('dialog:selectFolder'),
  selectFile: (extensions?: string[]) => ipcRenderer.invoke('dialog:selectFile', extensions),
  scanFolder: (folderPath: string, platformId: string) =>
    ipcRenderer.invoke('scanner:run', { folderPath, platformId }),
  importSteamGames: () => ipcRenderer.invoke('steam:import'),
  importEpicGames: () => ipcRenderer.invoke('epic:import'),
  importGogGames: () => ipcRenderer.invoke('gog:import'),
  importAllStores: () => ipcRenderer.invoke('stores:importAll'),

  updateGameLaunchConfig: (payload: { gameId: string; executablePath: string; arguments?: string; customEmulatorPath?: string }) =>
    ipcRenderer.invoke('games:updateLaunchConfig', payload),
  setRawgApiKey: (key: string) => ipcRenderer.invoke('settings:setRawgKey', key),

  getSteamGridDbApiKey: () => ipcRenderer.invoke('steamgriddb:getApiKey'),
  setSteamGridDbApiKey: (key: string) => ipcRenderer.invoke('steamgriddb:setApiKey', key),
  searchSteamGridDb: (query: string) => ipcRenderer.invoke('steamgriddb:search', query),
  getSteamGridDbAssets: (sgdbGameId: number) => ipcRenderer.invoke('steamgriddb:getAssets', sgdbGameId),
  applySteamGridDbAsset: (payload: { gameId: string; assetType: 'cover' | 'hero' | 'logo' | 'icon'; imageUrl: string }) =>
    ipcRenderer.invoke('steamgriddb:applyAsset', payload),
  removeGameAsset: (payload: { gameId: string; assetType: 'cover' | 'hero' | 'logo' | 'icon' }) =>
    ipcRenderer.invoke('steamgriddb:removeAsset', payload),

  getIgdbCredentials: () => ipcRenderer.invoke('igdb:getCredentials'),
  setIgdbCredentials: (payload: { clientId: string; clientSecret: string }) =>
    ipcRenderer.invoke('igdb:setCredentials', payload),

  searchMetadata: (query: string) => ipcRenderer.invoke('metadata:search', query),
  syncMetadata: (gameId: string, rawgId: number) =>
    ipcRenderer.invoke('metadata:sync', { gameId, rawgId }),
  applyCustomMetadata: (payload: { gameId: string; description?: string; releaseDate?: string; rating?: number; coverImageUrl?: string }) =>
    ipcRenderer.invoke('metadata:applyCustom', payload),

  updateGameTitle: (payload: { gameId: string; title: string }) =>
    ipcRenderer.invoke('games:updateTitle', payload),

  setCustomBoxart: (payload: { gameId: string; filePath?: string; fileBuffer?: ArrayBuffer; fileName?: string }) =>
    ipcRenderer.invoke('games:setCustomBoxart', payload),

  setCustomMusic: (payload: { gameId: string; filePath?: string; fileBuffer?: ArrayBuffer; fileName?: string; remoteUrl?: string }) =>
    ipcRenderer.invoke('games:setCustomMusic', payload),
  removeCustomMusic: (gameId: string) =>
    ipcRenderer.invoke('games:removeCustomMusic', gameId),
  searchYouTubeMusic: (payload: { gameTitle: string; customQuery?: string; platformName?: string }) =>
    ipcRenderer.invoke('games:searchYouTubeMusic', payload),
  downloadYouTubeMusic: (payload: { gameId: string; videoId: string }) =>
    ipcRenderer.invoke('games:downloadYouTubeMusic', payload),

  openItemFolder: (filePath: string) => ipcRenderer.invoke('shell:openItemFolder', filePath),
  openUserDataFolder: () => ipcRenderer.invoke('shell:openUserDataFolder'),
  exportAllData: () => ipcRenderer.invoke('shell:exportAllData'),
  getStorageStats: () => ipcRenderer.invoke('storage:getStats'),

  getCollections: () => ipcRenderer.invoke('collections:getAll'),
  createCollection: (payload: { name: string; description?: string }) =>
    ipcRenderer.invoke('collections:create', payload),
  deleteCollection: (collectionId: string) =>
    ipcRenderer.invoke('collections:delete', collectionId),
  getGameCollections: (gameId: string) =>
    ipcRenderer.invoke('collections:getGameCollections', gameId),
  getCollectionGameIds: (collectionId: string) =>
    ipcRenderer.invoke('collections:getGameIds', collectionId),
  setGameCollections: (payload: { gameId: string; collectionIds: string[] }) =>
    ipcRenderer.invoke('collections:setGameCollections', payload),
  getCollectionTierList: (collectionId: string) =>
    ipcRenderer.invoke('collections:getTierList', collectionId),
  saveCollectionTierList: (payload: {
    collectionId: string;
    tiers: Array<{ gameId: string; tier: string | null; tierOrder: number }>;
  }) => ipcRenderer.invoke('collections:saveTierList', payload)
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);

