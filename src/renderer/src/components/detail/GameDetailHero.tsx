import React, { useState, useEffect } from 'react';
import { Play, Star, Calendar, Award, ArrowLeft, Image as ImageIcon, Trash2, Clock, FolderOpen, Sparkles, Settings2, CheckCircle2, Film, Pencil, Save, X, Box, Bookmark, Music, Pause } from 'lucide-react';
import { useGameStore } from '../../stores/useGameStore';
import { useThemeMusicStore } from '../../stores/useThemeMusicStore';
import { GameItem } from '../../../../preload/index.d';
import { ScraperModal } from '../scraper/ScraperModal';
import { ArtworkPickerModal } from '../artwork/ArtworkPickerModal';
import { EditLaunchModal } from './EditLaunchModal';
import { GameCollectionsModal } from './GameCollectionsModal';
import { GameThemeMusicModal } from './GameThemeMusicModal';
import { getCoverUrl } from '../../utils/media';
import { CompletionBadge } from '../common/CompletionBadge';
import { TrailerPanel } from './TrailerPanel';
import { HltbPanel } from './HltbPanel';
import { playSound } from '../../utils/sounds';

interface GameDetailHeroProps {
  game: GameItem;
  onBack: () => void;
}

export const GameDetailHero: React.FC<GameDetailHeroProps> = ({ game, onBack }) => {
  const [isScraperOpen, setIsScraperOpen] = useState(false);
  const [isArtworkPickerOpen, setIsArtworkPickerOpen] = useState(false);
  const [isEditLaunchOpen, setIsEditLaunchOpen] = useState(false);
  const [isCollectionsOpen, setIsCollectionsOpen] = useState(false);
  const [isMusicModalOpen, setIsMusicModalOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isEditingSynopsis, setIsEditingSynopsis] = useState(false);
  const [editDescription, setEditDescription] = useState(game.description || '');
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editTitle, setEditTitle] = useState(game.title || '');
  const [isEditingRating, setIsEditingRating] = useState(false);
  const [editRating, setEditRating] = useState(String(game.rating ?? 4.5));
  const { toggleFavorite, launchGame, deleteGame, isLaunching, fetchGames, setGameRating } = useGameStore();
  const { playGameMusic, stopGameMusic, currentTrackGameId, isPlaying } = useThemeMusicStore();

  const isCurrentPlaying = (currentTrackGameId === game.id || currentTrackGameId === 'preview') && isPlaying;

  // Reproducir música temática al abrir la ficha de detalles
  useEffect(() => {
    if (game.music_path) {
      playGameMusic(game, { immediate: true });
    } else {
      stopGameMusic({ immediate: false });
    }
  }, [game.id, game.music_path]);

  // Reset edit state when the game changes
  useEffect(() => {
    setEditDescription(game.description || '');
    setEditTitle(game.title || '');
    setEditRating(String(game.rating ?? 4.5));
    setIsEditingSynopsis(false);
    setIsEditingTitle(false);
    setIsEditingRating(false);
  }, [game.id, game.description, game.title, game.rating]);

  const handleSaveRating = async () => {
    const parsed = parseFloat(editRating.replace(',', '.'));
    if (!Number.isNaN(parsed)) {
      await setGameRating(game.id, parsed);
    }
    setIsEditingRating(false);
  };

  const handleSaveSynopsis = async () => {
    await window.electronAPI.applyCustomMetadata({
      gameId: game.id,
      description: editDescription
    });
    await fetchGames();
    setIsEditingSynopsis(false);
  };

  const handleSaveTitle = async () => {
    const trimmed = editTitle.trim();
    if (!trimmed) return;
    await window.electronAPI.updateGameTitle({ gameId: game.id, title: trimmed });
    await fetchGames();
    setIsEditingTitle(false);
  };

  const hours = Math.floor(game.play_time_minutes / 60);
  const minutes = game.play_time_minutes % 60;
  const isCurrentLaunching = isLaunching === game.id;

  const handleDelete = async () => {
    await deleteGame(game.id);
    onBack();
  };

  return (
    <div className="relative flex-1 min-h-screen bg-[#0a0a0f] text-neutral-100 flex flex-col overflow-y-auto overflow-x-hidden select-none">
      {/* Fondo Hero Panorámico o Difuminado */}
      <div className="absolute inset-0 h-[65vh] w-full overflow-hidden select-none pointer-events-none">
        {game.hero_path ? (
          <img
            src={getCoverUrl(game.hero_path)}
            alt={game.title}
            className="w-full h-full object-cover object-top opacity-50 filter brightness-95"
          />
        ) : game.cover_path ? (
          <img
            src={getCoverUrl(game.cover_path)}
            alt={game.title}
            className="w-full h-full object-cover filter blur-2xl scale-125 opacity-25"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-b from-indigo-950/20 via-neutral-950/80 to-[#0a0a0f]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0f] via-[#0a0a0f]/75 to-transparent" />
      </div>

      {/* Contenido Superior / Navegación */}
      <div className="relative z-10 p-8 max-w-7xl mx-auto w-full flex-1 flex flex-col">
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={() => { playSound('back'); stopGameMusic(); onBack(); }}
            className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-300 hover:text-white transition px-4 py-2.5 rounded-xl bg-[#141420]/80 backdrop-blur border border-neutral-700/60 shadow-lg"
          >
            <ArrowLeft className="w-4 h-4" />
            Volver a la Biblioteca
          </button>

          <div className="flex items-center gap-3">
            <button
              onClick={() => { playSound('tab'); setIsMusicModalOpen(true); }}
              className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider px-4 py-2.5 rounded-xl transition shadow-lg ${
                game.music_path
                  ? 'bg-gradient-to-r from-purple-600/80 to-pink-600/80 hover:from-purple-500 hover:to-pink-500 border border-purple-400/30 text-white shadow-purple-600/20 active:scale-95'
                  : 'bg-[#141420]/80 border border-neutral-700/60 hover:border-purple-500 text-neutral-200'
              }`}
              title="Configurar música temática (OST) para este juego"
            >
              <Music className="w-4 h-4 text-purple-400" />
              {game.music_path ? 'Música OST' : 'Añadir Música'}
            </button>

            <button
              onClick={() => setIsArtworkPickerOpen(true)}
              className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider bg-gradient-to-r from-indigo-600/80 to-purple-600/80 hover:from-indigo-500 hover:to-purple-500 border border-indigo-400/30 px-4 py-2.5 rounded-xl text-white transition shadow-lg shadow-indigo-600/20 active:scale-95"
              title="Personalizar carátula, fondo hero y logo desde SteamGridDB"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              Arte SteamGridDB
            </button>

            <button
              onClick={() => {
                const input = document.createElement('input');
                input.type = 'file';
                input.accept = 'image/*';
                input.onchange = async () => {
                  if (input.files && input.files[0]) {
                    const file = input.files[0];
                    const buffer = await file.arrayBuffer();
                    await window.electronAPI.setCustomBoxart({
                      gameId: game.id,
                      fileBuffer: buffer,
                      fileName: file.name
                    });
                    playSound('select');
                    await fetchGames();
                  }
                };
                input.click();
              }}
              className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider bg-[#141420]/80 border border-neutral-700/60 hover:border-indigo-500 px-4 py-2.5 rounded-xl text-neutral-200 transition shadow-lg"
              title="Subir carátula con marco/caja física oficial para este juego"
            >
              <Box className="w-4 h-4 text-indigo-400" />
              Subir Boxart
            </button>

            <button
              onClick={() => setIsScraperOpen(true)}
              className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider bg-[#141420]/80 border border-neutral-700/60 hover:border-indigo-500 px-4 py-2.5 rounded-xl text-neutral-200 transition shadow-lg"
            >
              <ImageIcon className="w-4 h-4 text-indigo-400" />
              Obtener Metadatos
            </button>

            <button
              onClick={() => setIsEditLaunchOpen(true)}
              className="p-2.5 rounded-xl bg-[#141420]/80 border border-neutral-700/60 hover:border-indigo-500 text-neutral-200 transition shadow-lg"
              title="Configurar ejecutable, emulador y argumentos"
            >
              <Settings2 className="w-4 h-4 text-neutral-400 hover:text-white" />
            </button>

            <button
              onClick={() => { playSound('tab'); setIsCollectionsOpen(true); }}
              className="p-2.5 rounded-xl bg-[#141420]/80 border border-neutral-700/60 hover:border-purple-500 text-neutral-200 transition shadow-lg"
              title="Gestionar sagas y colecciones"
            >
              <Bookmark className="w-4 h-4 text-purple-400" />
            </button>

            <button
              onClick={() => { playSound('toggle'); toggleFavorite(game.id); }}
              className="p-2.5 rounded-xl bg-[#141420]/80 border border-neutral-700/60 hover:border-neutral-500 text-neutral-200 transition shadow-lg"
              title="Favorito"
            >
              <Star
                className={`w-4 h-4 ${
                  game.is_favorite === 1 ? 'text-amber-400 fill-amber-400' : 'text-neutral-400'
                }`}
              />
            </button>

            {game.executable_path && !game.executable_path.startsWith('steam://') && !game.executable_path.startsWith('com.epicgames') && (
              <button
                onClick={() => window.electronAPI.openItemFolder(game.executable_path!)}
                className="p-2.5 rounded-xl bg-[#141420]/80 border border-neutral-700/60 hover:border-indigo-500 text-neutral-200 transition shadow-lg"
                title="Abrir ubicación en el Explorador"
              >
                <FolderOpen className="w-4 h-4 text-neutral-400 hover:text-white" />
              </button>
            )}

            {confirmDelete ? (
              <div className="flex items-center gap-2 bg-rose-950/80 border border-rose-700/60 px-3 py-1.5 rounded-xl">
                <span className="text-xs text-rose-200">¿Eliminar?</span>
                <button
                  onClick={handleDelete}
                  className="text-xs font-bold text-white bg-rose-600 px-2.5 py-1 rounded-lg"
                >
                  Sí
                </button>
                <button
                  onClick={() => setConfirmDelete(false)}
                  className="text-xs text-neutral-400 hover:text-white"
                >
                  No
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmDelete(true)}
                className="p-2.5 rounded-xl bg-[#141420]/80 border border-neutral-700/60 hover:border-rose-500 hover:text-rose-400 text-neutral-400 transition shadow-lg"
                title="Eliminar de la biblioteca"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Ficha Principal */}
        <div className="flex flex-col md:flex-row gap-8 items-start mb-10">
          {/* Portada */}
          <div
            onClick={() => setIsArtworkPickerOpen(true)}
            className="group/cover relative w-64 aspect-[3/4] rounded-2xl overflow-hidden shadow-2xl border border-neutral-800 hover:border-indigo-500/60 bg-[#141420] flex-shrink-0 cursor-pointer transition duration-300"
            title="Haz clic para cambiar carátula con SteamGridDB"
          >
            {/* Badge de Estado en la Portada */}
            <div className="absolute top-3 left-3 z-20">
              <CompletionBadge
                status={game.completion_status || 'not_played'}
                interactive={true}
                gameId={game.id}
                size="md"
              />
            </div>

            {game.cover_path ? (
              <img
                src={getCoverUrl(game.cover_path)}
                alt={game.title}
                className="w-full h-full object-cover group-hover/cover:scale-105 transition duration-500"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-neutral-600">
                <ImageIcon className="w-12 h-12 mb-3" />
                <span className="text-xs font-bold text-neutral-400">Sin Carátula</span>
              </div>
            )}

            {/* Hover overlay para cambiar arte */}
            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/cover:opacity-100 transition flex items-center justify-center text-center p-4">
              <span className="flex items-center gap-1.5 text-xs font-bold text-white bg-indigo-600/90 backdrop-blur px-3 py-1.5 rounded-xl shadow-lg">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                Cambiar Arte
              </span>
            </div>
          </div>

          {/* Detalles */}
          <div className="flex-1 space-y-4">
            <div className="flex items-center gap-3">
              <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                {game.platform_name}
              </span>
              {game.release_date && (
                <span className="flex items-center gap-1.5 text-xs text-neutral-400 font-mono">
                  <Calendar className="w-3.5 h-3.5" />
                  {game.release_date.split('-')[0]}
                </span>
              )}
            </div>

            {/* Logo oficial ClearArt o Título en texto + edición inline */}
            {isEditingTitle ? (
              <div className="flex items-center gap-2 py-1">
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSaveTitle();
                    if (e.key === 'Escape') { setIsEditingTitle(false); setEditTitle(game.title); }
                  }}
                  className="flex-1 text-3xl md:text-4xl font-black tracking-tight text-white bg-transparent border-b-2 border-indigo-500 outline-none pb-1 min-w-0"
                  autoFocus
                  placeholder="Título del juego..."
                />
                <button
                  onClick={handleSaveTitle}
                  className="p-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition active:scale-95 flex-shrink-0"
                  title="Guardar título"
                >
                  <Save className="w-4 h-4" />
                </button>
                <button
                  onClick={() => { setIsEditingTitle(false); setEditTitle(game.title); }}
                  className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white transition active:scale-95 flex-shrink-0"
                  title="Cancelar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-1 py-1">
                {/* Logo si existe */}
                {game.logo_path && (
                  <div className="max-w-lg mb-1">
                    <img
                      src={getCoverUrl(game.logo_path)}
                      alt={game.title}
                      className="max-h-24 max-w-full object-contain filter drop-shadow-[0_10px_20px_rgba(0,0,0,0.8)]"
                    />
                  </div>
                )}
                {/* Título en texto + botón editar (siempre visible) */}
                <div className="flex items-center gap-3">
                  {!game.logo_path && (
                    <h1 className="text-4xl md:text-5xl font-black tracking-tight text-white">{game.title}</h1>
                  )}
                  <button
                    onClick={() => { setEditTitle(game.title); setIsEditingTitle(true); }}
                    className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-neutral-400 hover:text-indigo-400 transition px-2.5 py-1.5 rounded-lg bg-neutral-800/70 hover:bg-neutral-700 border border-neutral-700/40 hover:border-indigo-500/40 flex-shrink-0"
                    title="Editar título del juego"
                  >
                    <Pencil className="w-3 h-3" />
                    {game.logo_path ? game.title : 'Renombrar'}
                  </button>
                </div>
              </div>
            )}

            {/* Cápsulas de estadísticas estilo consola */}
            <div className="flex flex-wrap items-center gap-3 py-2 text-xs">
              {/* Estado de Progreso Interactivo */}
              <div className="flex items-center gap-2 bg-[#141424]/90 backdrop-blur border border-white/[0.08] px-3.5 py-1.5 rounded-xl text-neutral-300 font-mono shadow-sm">
                <span className="text-neutral-400">Estado:</span>
                <CompletionBadge
                  status={game.completion_status || 'not_played'}
                  interactive={true}
                  gameId={game.id}
                  size="sm"
                />
              </div>

              {game.completed_at && (game.completion_status === 'completed' || game.completion_status === 'mastered') && (
                <div className="flex items-center gap-2 bg-emerald-500/10 backdrop-blur border border-emerald-500/20 px-3.5 py-2 rounded-xl text-emerald-300 font-mono shadow-sm">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span className="text-neutral-400">Completado el:</span>
                  <span className="font-bold text-white">
                    {new Date(game.completed_at).toLocaleDateString()}
                  </span>
                </div>
              )}

              <div className="flex items-center gap-2 bg-[#141424]/90 backdrop-blur border border-white/[0.08] px-3.5 py-2 rounded-xl text-neutral-300 font-mono shadow-sm">
                <Clock className="w-4 h-4 text-indigo-400" />
                <span className="text-neutral-400">Jugado:</span>
                <span className="font-bold text-white">{hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`}</span>
              </div>

              <div className="flex items-center gap-2 bg-[#141424]/90 backdrop-blur border border-white/[0.08] px-3.5 py-2 rounded-xl text-neutral-300 font-mono shadow-sm">
                <Award className="w-4 h-4 text-amber-400" />
                <span className="text-neutral-400">Puntuación:</span>
                {isEditingRating ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={0}
                      max={5}
                      step={0.1}
                      value={editRating}
                      onChange={(e) => setEditRating(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSaveRating();
                        if (e.key === 'Escape') {
                          setEditRating(String(game.rating ?? 4.5));
                          setIsEditingRating(false);
                        }
                      }}
                      autoFocus
                      className="w-16 bg-black/50 border border-amber-400/50 rounded px-1.5 py-0.5 text-amber-400 font-bold focus:outline-none"
                    />
                    <button
                      onClick={handleSaveRating}
                      className="text-emerald-400 hover:text-emerald-300 transition"
                      title="Guardar puntuación"
                    >
                      <Save className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        setEditRating(String(game.rating ?? 4.5));
                        setIsEditingRating(false);
                      }}
                      className="text-neutral-400 hover:text-white transition"
                      title="Cancelar"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setEditRating(String(game.rating ?? 4.5));
                      setIsEditingRating(true);
                    }}
                    className="flex items-center gap-1.5 font-bold text-amber-400 hover:text-amber-300 transition group"
                    title="Editar puntuación"
                  >
                    <span>{game.rating > 0 ? `${game.rating.toFixed(1)} / 5` : 'Sin puntuar'}</span>
                    <Pencil className="w-3 h-3 opacity-60 group-hover:opacity-100 transition" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 bg-[#141424]/90 backdrop-blur border border-white/[0.08] px-3.5 py-2 rounded-xl text-neutral-300 font-mono shadow-sm">
                <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400" />
                <span className="text-neutral-400">Última partida:</span>
                <span className="font-bold text-white">
                  {game.last_played_at ? new Date(game.last_played_at).toLocaleDateString() : 'Nunca'}
                </span>
              </div>

              {game.music_path && (
                <button
                  onClick={() => {
                    if (isCurrentPlaying) {
                      stopGameMusic({ immediate: false });
                    } else {
                      playGameMusic(game, { immediate: true });
                    }
                  }}
                  className="flex items-center gap-2 bg-purple-500/10 hover:bg-purple-500/20 backdrop-blur border border-purple-500/30 px-3.5 py-1.5 rounded-xl text-purple-300 font-mono shadow-sm transition active:scale-95"
                  title={isCurrentPlaying ? 'Pausar música OST' : 'Reproducir música OST'}
                >
                  {isCurrentPlaying ? (
                    <Pause className="w-3.5 h-3.5 text-purple-400 fill-current" />
                  ) : (
                    <Play className="w-3.5 h-3.5 text-purple-400 fill-current" />
                  )}
                  <span className="text-neutral-400">OST:</span>
                  <span className="font-bold text-white flex items-center gap-1.5">
                    {isCurrentPlaying ? 'Sonando' : 'Pausada'}
                    {isCurrentPlaying && (
                      <span className="flex items-end gap-0.5 h-3">
                        <span className="w-0.5 bg-purple-400 rounded-full animate-bounce [animation-delay:0ms] h-full" />
                        <span className="w-0.5 bg-pink-400 rounded-full animate-bounce [animation-delay:150ms] h-2/3" />
                        <span className="w-0.5 bg-purple-300 rounded-full animate-bounce [animation-delay:300ms] h-full" />
                      </span>
                    )}
                  </span>
                </button>
              )}
            </div>

            {/* Botón de Lanzar y acciones */}
            <div className="pt-4 flex flex-wrap items-center gap-4">
              <button
                onClick={() => { playSound('launch'); launchGame(game.id); }}
                disabled={isCurrentLaunching}
                className="bg-gradient-to-r from-indigo-500 via-indigo-600 to-purple-600 hover:from-indigo-400 hover:to-purple-500 active:scale-95 text-white font-black px-10 py-4 rounded-2xl shadow-2xl shadow-indigo-600/40 hover:shadow-indigo-500/60 flex items-center gap-3 text-lg transition duration-200 tracking-wide disabled:opacity-50"
              >
                <Play className="w-5 h-5 fill-current" />
                {isCurrentLaunching ? 'INICIANDO PROCESO...' : 'JUGAR'}
              </button>

              <button
                onClick={() => setIsEditLaunchOpen(true)}
                className="flex items-center gap-2 bg-[#131322] hover:bg-neutral-800 text-neutral-300 hover:text-white px-5 py-4 rounded-2xl border border-white/10 hover:border-white/20 text-sm font-bold transition shadow-lg active:scale-95"
              >
                <Settings2 className="w-4 h-4 text-neutral-400" />
                Configurar Ejecución
              </button>
            </div>
          </div>
        </div>

        {/* Sinopsis y Datos Adicionales */}
        <div className="bg-[#12121a]/90 border border-neutral-800 rounded-2xl p-6 backdrop-blur space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-md font-bold uppercase tracking-wider text-neutral-200">
              Sinopsis
            </h3>
            {!isEditingSynopsis && (
              <button
                onClick={() => { setEditDescription(game.description || ''); setIsEditingSynopsis(true); }}
                className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-neutral-400 hover:text-indigo-400 transition px-3 py-1.5 rounded-lg bg-neutral-800/60 hover:bg-neutral-800 border border-neutral-700/40 hover:border-indigo-500/40"
                title="Editar sinopsis manualmente"
              >
                <Pencil className="w-3.5 h-3.5" />
                Editar
              </button>
            )}
          </div>

          {isEditingSynopsis ? (
            <div className="space-y-3">
              <textarea
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                className="w-full min-h-[160px] bg-[#0a0a14] border border-neutral-700 focus:border-indigo-500 rounded-xl p-4 text-sm text-neutral-200 leading-relaxed resize-y outline-none transition placeholder-neutral-600"
                placeholder="Escribe aquí la sinopsis del juego..."
                autoFocus
              />
              <div className="flex items-center gap-3">
                <button
                  onClick={handleSaveSynopsis}
                  className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-xl transition active:scale-95"
                >
                  <Save className="w-3.5 h-3.5" />
                  Guardar
                </button>
                <button
                  onClick={() => { setIsEditingSynopsis(false); setEditDescription(game.description || ''); }}
                  className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-400 hover:text-white px-4 py-2 rounded-xl bg-neutral-800/60 hover:bg-neutral-800 border border-neutral-700/40 transition active:scale-95"
                >
                  <X className="w-3.5 h-3.5" />
                  Cancelar
                </button>
              </div>
            </div>
          ) : game.description ? (
            <p className="text-neutral-400 text-sm leading-relaxed whitespace-pre-line">
              {game.description}
            </p>
          ) : (
            <p className="text-xs text-neutral-500">
              No hay sinopsis disponible. Pulsa "Editar" para escribirla manualmente o "Obtener Metadatos" arriba para descargarla.
            </p>
          )}
        </div>

        {/* Sección de Tráiler Oficial */}
        <div className="bg-[#12121a]/90 border border-neutral-800 rounded-2xl p-6 backdrop-blur space-y-4">
          <h3 className="text-md font-bold uppercase tracking-wider text-neutral-200 flex items-center gap-2">
            <Film className="w-4 h-4 text-indigo-400" />
            Tráiler Oficial
          </h3>
          <TrailerPanel
            gameId={game.id}
            gameTitle={game.title}
            platformName={game.platform_name}
            savedTrailerUrl={game.trailer_url}
          />
        </div>

        {/* Sección HowLongToBeat */}
        <div className="bg-[#12121a]/90 border border-neutral-800 rounded-2xl p-6 backdrop-blur space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-md font-bold uppercase tracking-wider text-neutral-200 flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-400" />
              HowLongToBeat
            </h3>
            {game.hltb_id && (
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 bg-neutral-800/60 px-2 py-0.5 rounded-md">
                HLTB #{game.hltb_id}
              </span>
            )}
          </div>
          <HltbPanel
            gameId={game.id}
            gameTitle={game.title}
            hltbMain={game.hltb_main}
            hltbExtra={game.hltb_extra}
            hltbComplete={game.hltb_complete}
            hltbId={game.hltb_id}
          />
        </div>
      </div>

      {/* Modal de búsqueda en RAWG */}
      <ScraperModal
        gameId={game.id}
        currentTitle={game.title}
        isOpen={isScraperOpen}
        onClose={() => setIsScraperOpen(false)}
        onSuccess={async () => {
          await fetchGames();
        }}
      />

      {/* Modal de galería y selección de arte SteamGridDB */}
      <ArtworkPickerModal
        game={game}
        isOpen={isArtworkPickerOpen}
        onClose={() => setIsArtworkPickerOpen(false)}
      />

      {/* Modal de edición de ruta y parámetros de ejecución */}
      <EditLaunchModal
        game={game}
        isOpen={isEditLaunchOpen}
        onClose={() => setIsEditLaunchOpen(false)}
      />

      {/* Modal de Sagas / Colecciones */}
      <GameCollectionsModal
        game={game}
        isOpen={isCollectionsOpen}
        onClose={() => setIsCollectionsOpen(false)}
        onSaved={() => fetchGames()}
      />

      {/* Modal de Música Temática / OST */}
      <GameThemeMusicModal
        game={game}
        isOpen={isMusicModalOpen}
        onClose={() => setIsMusicModalOpen(false)}
      />
    </div>
  );
};

