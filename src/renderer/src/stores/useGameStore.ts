import { create } from 'zustand';
import { GameItem, Platform, CompletionStatus, CollectionItem, ActiveGameSession } from '../../../preload/index.d';

interface GameStore {
  games: GameItem[];
  filteredGames: GameItem[];
  platforms: Platform[];
  collections: CollectionItem[];
  selectedPlatform: string;
  selectedCollection: string | null;
  searchQuery: string;
  sortBy: 'title' | 'last_played' | 'play_time' | 'rating';
  onlyFavorites: boolean;
  statusFilter: 'all' | CompletionStatus;
  viewMode: 'grid' | 'list' | 'boxart';
  selectedGame: GameItem | null;
  isLoading: boolean;
  isLaunching: string | null;
  notification: { type: 'success' | 'error' | 'info'; title: string; message: string } | null;
  activeSession: ActiveGameSession | null;

  // Acciones
  setNotification: (notif: { type: 'success' | 'error' | 'info'; title: string; message: string } | null) => void;
  setActiveSession: (session: ActiveGameSession | null) => void;
  killRunningGame: (gameId: string) => Promise<void>;
  fetchPlatforms: () => Promise<void>;
  fetchCollections: () => Promise<void>;
  createCollection: (name: string, description?: string) => Promise<string>;
  deleteCollection: (id: string) => Promise<void>;
  setSelectedCollection: (collectionId: string | null) => Promise<void>;
  fetchGames: () => Promise<void>;
  setSearchQuery: (query: string) => void;
  setSelectedPlatform: (platformId: string) => void;
  setSortBy: (sort: 'title' | 'last_played' | 'play_time' | 'rating') => void;
  toggleFavoriteFilter: () => void;
  setStatusFilter: (status: 'all' | CompletionStatus) => void;
  setViewMode: (mode: 'grid' | 'list' | 'boxart') => void;
  setSelectedGame: (game: GameItem | null) => void;
  toggleFavorite: (gameId: string) => Promise<void>;
  setGameCompletionStatus: (gameId: string, status: CompletionStatus) => Promise<void>;
  setGameTrailerUrl: (gameId: string, trailerUrl: string | null) => Promise<void>;
  setGameRating: (gameId: string, rating: number) => Promise<void>;
  setGameHltbData: (gameId: string, data: { hltbId: number | null; hltbMain: number | null; hltbExtra: number | null; hltbComplete: number | null }) => Promise<void>;
  launchGame: (gameId: string) => Promise<{ success: boolean; message: string }>;
  deleteGame: (gameId: string) => Promise<void>;
  applyFilters: () => void;
}

export const useGameStore = create<GameStore>((set, get) => ({
  games: [],
  filteredGames: [],
  platforms: [],
  collections: [],
  selectedPlatform: 'all',
  selectedCollection: null,
  searchQuery: '',
  sortBy: 'title',
  onlyFavorites: true,
  statusFilter: 'all',
  viewMode: 'grid',
  selectedGame: null,
  isLoading: false,
  isLaunching: null,
  notification: null,
  activeSession: null,

  setNotification: (notif) => set({ notification: notif }),
  setActiveSession: (session) => {
    const prevSession = get().activeSession;
    set({ activeSession: session });
    if (prevSession && !session) {
      get().fetchGames();
    }
  },

  killRunningGame: async (gameId) => {
    if (window.electronAPI) {
      await window.electronAPI.killGame(gameId);
    }
  },

  fetchPlatforms: async () => {
    try {
      if (window.electronAPI) {
        const platforms = await window.electronAPI.getPlatforms();
        set({ platforms: platforms || [] });
      }
    } catch (err) {
      console.error('Error cargando plataformas:', err);
    }
  },

  fetchCollections: async () => {
    try {
      if (window.electronAPI) {
        const collections = await window.electronAPI.getCollections();
        set({ collections: collections || [] });
      }
    } catch (err) {
      console.error('Error cargando colecciones:', err);
    }
  },

  createCollection: async (name, description) => {
    const id = await window.electronAPI.createCollection({ name, description });
    await get().fetchCollections();
    return id;
  },

  deleteCollection: async (id) => {
    await window.electronAPI.deleteCollection(id);
    if (get().selectedCollection === id) {
      set({ selectedCollection: null });
    }
    await get().fetchCollections();
    await get().applyFilters();
  },

  setSelectedCollection: async (collectionId) => {
    set({ selectedCollection: collectionId, selectedPlatform: 'all' });
    await get().applyFilters();
  },

  fetchGames: async () => {
    set({ isLoading: true });
    try {
      if (window.electronAPI) {
        // Siempre traer la colección completa en `games`
        const allGames = await window.electronAPI.getGames();
        const list = allGames || [];
        set({ games: list });
        get().applyFilters();

        if (get().selectedGame) {
          const updated = list.find((g) => g.id === get().selectedGame?.id);
          if (updated) set({ selectedGame: updated });
        }
      }
    } catch (err) {
      console.error('Error cargando juegos:', err);
    } finally {
      set({ isLoading: false });
    }
  },

  setSearchQuery: (query) => {
    set({ searchQuery: query });
    get().applyFilters();
  },

  setSelectedPlatform: (platformId) => {
    set({ selectedPlatform: platformId, selectedCollection: null });
    get().applyFilters();
  },

  setSortBy: (sortBy) => {
    set({ sortBy });
    get().applyFilters();
  },

  toggleFavoriteFilter: () => {
    set((state) => ({ onlyFavorites: !state.onlyFavorites }));
    get().applyFilters();
  },

  setStatusFilter: (statusFilter) => {
    set({ statusFilter });
    get().applyFilters();
  },

  setViewMode: (viewMode) => set({ viewMode }),

  setSelectedGame: (game) => set({ selectedGame: game }),

  toggleFavorite: async (gameId) => {
    await window.electronAPI.toggleFavorite(gameId);
    set((state) => ({
      games: state.games.map((g) =>
        g.id === gameId ? { ...g, is_favorite: g.is_favorite === 1 ? 0 : 1 } : g
      ),
      selectedGame:
        state.selectedGame?.id === gameId
          ? {
              ...state.selectedGame,
              is_favorite: state.selectedGame.is_favorite === 1 ? 0 : 1
            }
          : state.selectedGame
    }));
    get().applyFilters();
  },

  setGameCompletionStatus: async (gameId, status) => {
    await window.electronAPI.setGameCompletionStatus({ gameId, status });
    const isFinished = status === 'completed' || status === 'mastered';
    const nowIso = isFinished ? new Date().toISOString() : undefined;

    set((state) => ({
      games: state.games.map((g) =>
        g.id === gameId
          ? {
              ...g,
              completion_status: status,
              completed_at: isFinished ? (g.completed_at || nowIso) : undefined
            }
          : g
      ),
      selectedGame:
        state.selectedGame?.id === gameId
          ? {
              ...state.selectedGame,
              completion_status: status,
              completed_at: isFinished ? (state.selectedGame.completed_at || nowIso) : undefined
            }
          : state.selectedGame
    }));
    get().applyFilters();
  },

  setGameRating: async (gameId, rating) => {
    const clamped = Math.max(0, Math.min(5, rating));
    await window.electronAPI.setGameRating({ gameId, rating: clamped });
    set((state) => ({
      games: state.games.map((g) => (g.id === gameId ? { ...g, rating: clamped } : g)),
      selectedGame:
        state.selectedGame?.id === gameId ? { ...state.selectedGame, rating: clamped } : state.selectedGame
    }));
    get().applyFilters();
  },

  setGameTrailerUrl: async (gameId, trailerUrl) => {
    await window.electronAPI.setGameTrailerUrl({ gameId, trailerUrl });
    set((state) => ({
      games: state.games.map((g) =>
        g.id === gameId ? { ...g, trailer_url: trailerUrl || undefined } : g
      ),
      selectedGame:
        state.selectedGame?.id === gameId
          ? { ...state.selectedGame, trailer_url: trailerUrl || undefined }
          : state.selectedGame
    }));
    get().applyFilters();
  },

  setGameHltbData: async (gameId, { hltbId, hltbMain, hltbExtra, hltbComplete }) => {
    await window.electronAPI.setGameHltbData({ gameId, hltbId, hltbMain, hltbExtra, hltbComplete });
    set((state) => ({
      games: state.games.map((g) =>
        g.id === gameId
          ? { ...g, hltb_id: hltbId || undefined, hltb_main: hltbMain || undefined, hltb_extra: hltbExtra || undefined, hltb_complete: hltbComplete || undefined }
          : g
      ),
      selectedGame:
        state.selectedGame?.id === gameId
          ? { ...state.selectedGame, hltb_id: hltbId || undefined, hltb_main: hltbMain || undefined, hltb_extra: hltbExtra || undefined, hltb_complete: hltbComplete || undefined }
          : state.selectedGame
    }));
    get().applyFilters();
  },

  launchGame: async (gameId) => {
    set({ isLaunching: gameId });
    try {
      const res = await window.electronAPI.launchGame(gameId);
      get().fetchGames();
      set({
        notification: {
          type: 'success',
          title: 'Juego Iniciado',
          message: res.message || 'El ejecutable se ha iniciado en segundo plano.'
        }
      });
      setTimeout(() => {
        if (get().notification?.title === 'Juego Iniciado') {
          set({ notification: null });
        }
      }, 5000);
      return res;
    } catch (err: any) {
      console.error('Error al lanzar juego:', err);
      set({
        notification: {
          type: 'error',
          title: 'Error al Lanzar el Juego',
          message: err.message || 'No se pudo iniciar el ejecutable o emulador.'
        }
      });
      throw err;
    } finally {
      set({ isLaunching: null });
    }
  },

  deleteGame: async (gameId) => {
    await window.electronAPI.deleteGame(gameId);
    if (get().selectedGame?.id === gameId) {
      set({ selectedGame: null });
    }
    get().fetchGames();
  },

  applyFilters: async () => {
    const { games, selectedPlatform, selectedCollection, searchQuery, onlyFavorites, statusFilter, sortBy } = get();

    let result = [...games];

    // Filtrar por colección / saga si está seleccionada
    if (selectedCollection) {
      try {
        const tierList = await window.electronAPI.getCollectionTierList(selectedCollection);
        const tierMap = new Map(tierList.map((t) => [t.id, t.tier]));
        result = result
          .filter((g) => tierMap.has(g.id))
          .map((g) => ({ ...g, tier: tierMap.get(g.id) || null }));
      } catch (err) {
        console.error('Error filtrando por colección:', err);
      }
    } else if (selectedPlatform && selectedPlatform !== 'all') {
      // Filtrar por plataforma seleccionada
      result = result.filter((g) => g.platform_id === selectedPlatform);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (g) =>
          g.title.toLowerCase().includes(q) ||
          g.platform_name.toLowerCase().includes(q)
      );
    }

    if (onlyFavorites) {
      result = result.filter((g) => g.is_favorite === 1);
    }

    if (statusFilter !== 'all') {
      result = result.filter((g) => (g.completion_status || 'not_played') === statusFilter);
    }

    result.sort((a, b) => {
      if (sortBy === 'title') {
        const aCompleted = a.completion_status === 'completed' || a.completion_status === 'mastered';
        const bCompleted = b.completion_status === 'completed' || b.completion_status === 'mastered';
        if (aCompleted !== bCompleted) return aCompleted ? 1 : -1;
        return a.title.localeCompare(b.title);
      }
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'play_time') return b.play_time_minutes - a.play_time_minutes;
      if (sortBy === 'last_played') {
        const dateA = a.last_played_at ? new Date(a.last_played_at).getTime() : 0;
        const dateB = b.last_played_at ? new Date(b.last_played_at).getTime() : 0;
        return dateB - dateA;
      }
      return 0;
    });

    set({ filteredGames: result });
  }
}));

