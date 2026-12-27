import React, { useState, useEffect } from 'react';
import {
  Gamepad2,
  Star,
  Disc,
  Layers,
  RefreshCw,
  Settings,
  Tv,
  Trophy,
  Bookmark,
  Plus,
  Trash2,
  Check,
  X,
  ChevronDown,
  Square
} from 'lucide-react';
import { useGameStore } from '../../stores/useGameStore';
import { getCoverUrl } from '../../utils/media';
import { playSound } from '../../utils/sounds';

interface SidebarProps {
  onOpenSettingsModal: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onOpenSettingsModal }) => {
  const {
    platforms,
    collections,
    selectedPlatform,
    selectedCollection,
    setSelectedPlatform,
    setSelectedCollection,
    createCollection,
    deleteCollection,
    onlyFavorites,
    toggleFavoriteFilter,
    statusFilter,
    setStatusFilter,
    games,
    fetchGames,
    activeSession,
    setActiveSession,
    killRunningGame
  } = useGameStore();

  const [isCreatingCollection, setIsCreatingCollection] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [isCollectionsExpanded, setIsCollectionsExpanded] = useState(false);

  // Auto-expandir si hay una colección activa
  useEffect(() => {
    if (selectedCollection) setIsCollectionsExpanded(true);
  }, [selectedCollection]);

  // Suscribirse a sesiones de juego en ejecución
  useEffect(() => {
    if (window.electronAPI?.getActiveGameSession) {
      window.electronAPI.getActiveGameSession().then(setActiveSession).catch(console.error);
    }
    const unsubscribe = window.electronAPI?.onGameSessionChanged((session) => {
      setActiveSession(session);
    });
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  // Contador de tiempo transcurrido para la sesión activa
  const [elapsedMs, setElapsedMs] = useState(0);
  useEffect(() => {
    if (!activeSession) {
      setElapsedMs(0);
      return;
    }
    const start =
      typeof activeSession.startTime === 'number'
        ? activeSession.startTime
        : new Date(activeSession.startTime).getTime();
    const tick = () => setElapsedMs(Math.max(0, Date.now() - start));
    const interval = setInterval(tick, 1000);
    tick();
    return () => clearInterval(interval);
  }, [activeSession]);

  const formatTime = (ms: number) => {
    const totalSec = Math.floor(ms / 1000);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60)
      .toString()
      .padStart(2, '0');
    const secs = (totalSec % 60).toString().padStart(2, '0');
    if (hrs > 0) {
      return `${hrs}:${mins}:${secs}`;
    }
    return `${mins}:${secs}`;
  };

  const handleCreateCollection = async () => {
    if (!newCollectionName.trim()) return;
    try {
      const id = await createCollection(newCollectionName.trim());
      setNewCollectionName('');
      setIsCreatingCollection(false);
      setIsCollectionsExpanded(true);
      playSound('select');
      setSelectedCollection(id);
    } catch (err) {
      console.error('Error al crear colección:', err);
    }
  };

  const getGameCount = (platformId?: string) => {
    if (!platformId || platformId === 'all') return games.length;
    return games.filter((g) => g.platform_id === platformId).length;
  };

  const favoriteCount = games.filter((g) => g.is_favorite === 1).length;
  const completedCount = games.filter((g) => g.completion_status === 'completed' || g.completion_status === 'mastered').length;

  const sessionImage = activeSession?.coverPath || activeSession?.boxartPath;
  const sessionImageUrl = sessionImage ? getCoverUrl(sessionImage) : null;

  return (
    <aside className="w-64 bg-[#0a0a14] border-r border-white/[0.06] flex flex-col h-screen select-none z-30">
      {/* Brand Logo Header */}
      <div className="p-6 border-b border-white/[0.06] flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-500 via-indigo-600 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/30">
          <Gamepad2 className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-lg font-black tracking-wider text-white">Nexus</h1>
          <span className="text-[10px] font-bold text-indigo-400 tracking-widest uppercase block -mt-0.5">
            Launcher & Hub
          </span>
        </div>
      </div>

      {/* Menú de Navegación */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-6 custom-scrollbar">
        <div>
          <div className="text-[10px] font-black text-neutral-400 uppercase tracking-widest px-3 mb-2.5">
            Colección
          </div>
          <div className="space-y-1">
            <button
              onClick={() => {
                playSound('tab');
                if (onlyFavorites) toggleFavoriteFilter();
                if (statusFilter !== 'all') setStatusFilter('all');
                setSelectedCollection(null);
                setSelectedPlatform('all');
              }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition duration-200 ${
                selectedPlatform === 'all' && !onlyFavorites && statusFilter === 'all' && !selectedCollection
                  ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-lg shadow-indigo-600/30'
                  : 'text-neutral-400 hover:text-neutral-200 hover:bg-white/[0.04]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Layers className="w-4 h-4" />
                <span>Todos los Juegos</span>
              </div>
              <span
                className={`text-[11px] px-2 py-0.5 rounded-md font-mono ${
                  selectedPlatform === 'all' && !onlyFavorites && statusFilter === 'all' && !selectedCollection
                    ? 'bg-black/30 text-white'
                    : 'bg-white/[0.06] text-neutral-400'
                }`}
              >
                {getGameCount('all')}
              </span>
            </button>

            <button
              onClick={() => {
                playSound('tab');
                if (selectedCollection) setSelectedCollection(null);
                if (statusFilter === 'completed') {
                  setStatusFilter('all');
                } else {
                  if (onlyFavorites) toggleFavoriteFilter();
                  setStatusFilter('completed');
                }
              }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition duration-200 ${
                statusFilter === 'completed'
                  ? 'bg-gradient-to-r from-emerald-600 to-emerald-500 text-white shadow-lg shadow-emerald-600/30'
                  : 'text-neutral-400 hover:text-neutral-200 hover:bg-white/[0.04]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Trophy className="w-4 h-4 text-emerald-400" />
                <span>Completados</span>
              </div>
              <span
                className={`text-[11px] px-2 py-0.5 rounded-md font-mono ${
                  statusFilter === 'completed' ? 'bg-black/30 text-white' : 'bg-white/[0.06] text-neutral-400'
                }`}
              >
                {completedCount}
              </span>
            </button>

            <button
              onClick={() => {
                playSound('tab');
                if (selectedCollection) setSelectedCollection(null);
                if (statusFilter !== 'all') setStatusFilter('all');
                if (!onlyFavorites) toggleFavoriteFilter();
              }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition duration-200 ${
                onlyFavorites
                  ? 'bg-gradient-to-r from-amber-500 to-amber-400 text-neutral-950 shadow-lg shadow-amber-500/20'
                  : 'text-neutral-400 hover:text-neutral-200 hover:bg-white/[0.04]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Star className="w-4 h-4 fill-current" />
                <span>Favoritos</span>
              </div>
              <span
                className={`text-[11px] px-2 py-0.5 rounded-md font-mono ${
                  onlyFavorites ? 'bg-black/30 text-neutral-950 font-bold' : 'bg-white/[0.06] text-neutral-400'
                }`}
              >
                {favoriteCount}
              </span>
            </button>
          </div>
        </div>

        {/* Sagas y Colecciones — sección colapsable */}
        <div>
          {/* Cabecera clicable para colapsar/expandir */}
          <button
            onClick={() => {
              playSound('tab');
              setIsCollectionsExpanded((v) => !v);
            }}
            className="w-full flex items-center justify-between px-3 mb-1 group"
          >
            <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest flex items-center gap-1.5 group-hover:text-neutral-200 transition">
              <Bookmark className="w-3.5 h-3.5 text-purple-400" />
              Sagas / Colecciones
              {/* Badge con total cuando está colapsado */}
              {!isCollectionsExpanded && collections.length > 0 && (
                <span className="ml-1 px-1.5 py-0.5 rounded-md bg-purple-500/20 text-purple-300 font-mono text-[10px]">
                  {collections.length}
                </span>
              )}
              {/* Punto activo cuando hay colección seleccionada y está colapsado */}
              {!isCollectionsExpanded && selectedCollection && (
                <span className="w-1.5 h-1.5 rounded-full bg-purple-400 shadow-sm shadow-purple-400 ml-1" />
              )}
            </span>
            <div className="flex items-center gap-1">
              {/* Botón + independiente: no colapsa, solo abre el input */}
              <span
                role="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsCollectionsExpanded(true);
                  setIsCreatingCollection(true);
                }}
                className="p-1 rounded-md text-neutral-500 hover:text-white hover:bg-white/[0.08] transition"
                title="Crear nueva saga"
              >
                <Plus className="w-3.5 h-3.5" />
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-neutral-500 transition-transform duration-200 ${
                  isCollectionsExpanded ? 'rotate-180' : 'rotate-0'
                }`}
              />
            </div>
          </button>

          {/* Contenido colapsable */}
          <div
            className={`overflow-hidden transition-all duration-200 ease-in-out ${
              isCollectionsExpanded ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'
            }`}
          >
            <div className="pt-1 space-y-1">
              {/* Formulario de nueva saga */}
              {isCreatingCollection && (
                <div className="mb-2 px-2.5 py-2 bg-[#141426] rounded-xl border border-purple-500/40 flex items-center gap-1.5 shadow-lg">
                  <input
                    type="text"
                    value={newCollectionName}
                    onChange={(e) => setNewCollectionName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCreateCollection();
                      if (e.key === 'Escape') {
                        setIsCreatingCollection(false);
                        setNewCollectionName('');
                      }
                    }}
                    placeholder="Nombre de la saga..."
                    className="w-full bg-transparent text-xs text-white placeholder-neutral-500 px-1 py-0.5 outline-none font-medium"
                    autoFocus
                  />
                  <button
                    onClick={handleCreateCollection}
                    disabled={!newCollectionName.trim()}
                    className="p-1 rounded-lg bg-purple-600 hover:bg-purple-500 text-white disabled:opacity-40 transition flex-shrink-0"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => {
                      setIsCreatingCollection(false);
                      setNewCollectionName('');
                    }}
                    className="p-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white transition flex-shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Lista de colecciones */}
              {collections.length === 0 && !isCreatingCollection && (
                <div className="px-3 py-2 text-[11px] text-neutral-500 italic">
                  Sin sagas. Pulsa + para crear una.
                </div>
              )}
              {collections.map((col) => {
                const isSelected = selectedCollection === col.id;
                return (
                  <div
                    key={col.id}
                    className={`group relative flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition duration-200 cursor-pointer ${
                      isSelected
                        ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold shadow-md shadow-purple-600/30'
                        : 'text-neutral-400 hover:text-neutral-200 hover:bg-white/[0.04]'
                    }`}
                    onClick={() => {
                      playSound('tab');
                      if (onlyFavorites) toggleFavoriteFilter();
                      if (statusFilter !== 'all') setStatusFilter('all');
                      setSelectedCollection(col.id);
                    }}
                  >
                    <div className="flex items-center gap-2.5 truncate flex-1 min-w-0 pr-2">
                      <Bookmark
                        className={`w-3.5 h-3.5 flex-shrink-0 ${
                          isSelected ? 'text-white fill-white/30' : 'text-purple-400'
                        }`}
                      />
                      <span className="truncate">{col.name}</span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <span
                        className={`text-[11px] px-1.5 py-0.5 rounded font-mono ${
                          isSelected ? 'bg-black/30 text-white' : 'bg-white/[0.04] text-neutral-400'
                        }`}
                      >
                        {col.game_count || 0}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm(`¿Eliminar "${col.name}"? Los juegos no se borrarán.`)) {
                            deleteCollection(col.id);
                          }
                        }}
                        className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-white/10 text-neutral-400 hover:text-rose-400 transition"
                        title="Eliminar"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Lista de Plataformas / Consolas */}
        <div>
          <div className="text-[10px] font-black text-neutral-400 uppercase tracking-widest px-3 mb-2.5 flex items-center justify-between">
            <span>Plataformas</span>
            <Disc className="w-3.5 h-3.5 text-neutral-400" />
          </div>
          <div className="space-y-1">
            {platforms.map((plat) => {
              const count = getGameCount(plat.id);
              const isSelected = selectedPlatform === plat.id && !onlyFavorites && !selectedCollection;
              const consoleThumb = plat.console_image_path ? getCoverUrl(plat.console_image_path) : null;

              return (
                <button
                  key={plat.id}
                  onClick={() => {
                    playSound('tab');
                    if (onlyFavorites) toggleFavoriteFilter();
                    if (selectedCollection) setSelectedCollection(null);
                    setSelectedPlatform(plat.id);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition duration-200 group ${
                    isSelected
                      ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30'
                      : 'text-neutral-400 hover:text-neutral-200 hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    {consoleThumb ? (
                      <img
                        src={consoleThumb}
                        alt=""
                        className="w-5 h-5 object-contain flex-shrink-0 drop-shadow-sm filter brightness-105 group-hover:scale-110 transition-transform"
                      />
                    ) : plat.id === 'pc' || plat.id === 'pc_steam' ? (
                      <Tv className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                    ) : (
                      <Disc className="w-4 h-4 text-neutral-400 flex-shrink-0" />
                    )}
                    <span className="truncate">{plat.name}</span>
                  </div>
                  <span
                    className={`text-[11px] px-1.5 py-0.5 rounded font-mono ${
                      isSelected ? 'bg-black/30 text-white' : 'bg-white/[0.04] text-neutral-400'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Indicador de Juego Activo en Ejecución */}
      {activeSession && (
        <div className="px-3 pb-2">
          <div className="relative overflow-hidden p-3 bg-gradient-to-br from-indigo-950/70 via-slate-900/90 to-purple-950/70 border border-indigo-500/30 rounded-2xl shadow-xl shadow-black/40 backdrop-blur-md">
            {/* Header con estado activo pulsante */}
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-400">
                  Jugando ahora
                </span>
              </div>
              <span className="text-[11px] font-mono font-bold text-indigo-300 bg-indigo-500/10 px-1.5 py-0.5 rounded-md border border-indigo-500/20">
                {formatTime(elapsedMs)}
              </span>
            </div>

            {/* Información del juego */}
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-12 rounded-lg bg-black/40 border border-white/10 overflow-hidden flex-shrink-0 flex items-center justify-center">
                {sessionImageUrl ? (
                  <img
                    src={sessionImageUrl}
                    alt={activeSession.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Gamepad2 className="w-5 h-5 text-indigo-400/70" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-white truncate" title={activeSession.title}>
                  {activeSession.title}
                </p>
                <p className="text-[10px] text-neutral-400 uppercase font-mono tracking-wider truncate">
                  {activeSession.platformId}
                </p>
              </div>

              {/* Botón para detener el proceso */}
              <button
                onClick={() => killRunningGame(activeSession.gameId)}
                className="p-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/25 border border-rose-500/30 text-rose-400 hover:text-rose-300 transition-colors flex-shrink-0"
                title="Detener juego"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer Actions */}
      <div className="p-4 border-t border-white/[0.06] space-y-2">
        <button
          onClick={() => fetchGames()}
          className="w-full flex items-center justify-center gap-2 bg-transparent hover:bg-white/[0.04] text-neutral-400 hover:text-neutral-200 text-xs py-2 px-3 rounded-xl transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Actualizar Biblioteca
        </button>
        <button
          onClick={onOpenSettingsModal}
          className="w-full flex items-center justify-center gap-2 bg-transparent hover:bg-white/[0.04] text-neutral-400 hover:text-neutral-200 text-xs py-2 px-3 rounded-xl transition"
        >
          <Settings className="w-3.5 h-3.5 text-neutral-400" />
          Ajustes y Datos
        </button>
      </div>
    </aside>
  );
};
