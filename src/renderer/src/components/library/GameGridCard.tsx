import React, { memo } from 'react';
import { Play, Star, Clock, Gamepad2, Music } from 'lucide-react';
import { GameItem } from '../../../../preload/index.d';
import { getCoverUrl } from '../../utils/media';
import { CompletionBadge } from '../common/CompletionBadge';
import { playSound } from '../../utils/sounds';
import { useThemeMusicStore } from '../../stores/useThemeMusicStore';

interface GameGridCardProps {
  game: GameItem;
  isLaunching: boolean;
  selectedCollection: string | null;
  onSelect: (game: GameItem) => void;
  onToggleFavorite: (gameId: string) => void;
  onLaunch: (gameId: string) => void;
}

const getTierBadgeStyle = (tier?: string | null) => {
  switch (tier) {
    case 'S':
      return 'bg-[#ff7f7f] text-neutral-950 border-[#ff7f7f]';
    case 'A':
      return 'bg-[#ffbf7f] text-neutral-950 border-[#ffbf7f]';
    case 'B':
      return 'bg-[#ffdf7f] text-neutral-950 border-[#ffdf7f]';
    case 'C':
      return 'bg-[#ffff7f] text-neutral-950 border-[#ffff7f]';
    case 'D':
      return 'bg-[#bfff7f] text-neutral-950 border-[#bfff7f]';
    case 'F':
      return 'bg-[#7fbfff] text-neutral-950 border-[#7fbfff]';
    default:
      return 'bg-neutral-800 text-neutral-300 border-neutral-700';
  }
};

const getPlatformBadgeStyle = (platformId: string) => {
  switch (platformId) {
    case 'switch':
      return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
    case 'ps1':
    case 'ps2':
    case 'ps3':
    case 'psp':
      return 'bg-blue-500/15 text-blue-300 border-blue-500/30';
    case 'snes':
    case 'n64':
    case 'gba':
    case 'nds':
    case '3ds':
    case 'n3ds':
    case 'gamecube_wii':
    case 'wiiu':
      return 'bg-purple-500/15 text-purple-300 border-purple-500/30';
    case 'pc':
    case 'pc_steam':
      return 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30';
    default:
      return 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30';
  }
};

const getCardStatusClasses = (st: string) => {
  switch (st) {
    case 'completed':
      return 'border-emerald-500/35 hover:border-emerald-400 hover:shadow-emerald-500/25';
    case 'mastered':
      return 'border-amber-500/40 hover:border-amber-400 hover:shadow-amber-500/30';
    case 'playing':
      return 'border-cyan-500/35 hover:border-cyan-400 hover:shadow-cyan-500/25';
    case 'abandoned':
      return 'border-rose-500/25 hover:border-rose-400/50';
    default:
      return 'border-white/[0.07] hover:border-indigo-500/60 hover:shadow-indigo-500/20';
  }
};

export const GameGridCard: React.FC<GameGridCardProps> = memo(({
  game,
  isLaunching,
  selectedCollection,
  onSelect,
  onToggleFavorite,
  onLaunch
}) => {
  const hours = Math.floor(game.play_time_minutes / 60);
  const minutes = game.play_time_minutes % 60;
  const status = game.completion_status || 'not_played';
  const { playGameMusic, cancelPendingHover, currentTrackGameId, isPlaying } = useThemeMusicStore();
  const isMusicPlaying = currentTrackGameId === game.id && isPlaying;

  return (
    <div
      onClick={() => {
        playSound('select');
        onSelect(game);
      }}
      onMouseEnter={() => {
        playSound('hover');
        playGameMusic(game, { debounceMs: 1500 });
      }}
      onMouseLeave={() => {
        cancelPendingHover(game.id);
      }}
      className={`group relative bg-[#13131f] rounded-2xl overflow-hidden border ${getCardStatusClasses(
        status
      )} hover:-translate-y-1.5 hover:shadow-2xl transition-all duration-300 ease-out flex flex-col cursor-pointer`}
    >
      {/* Contenedor de Carátula con brillo superior y hover zoom */}
      <div className="relative aspect-[3/4] bg-[#1a1a2b] overflow-hidden">
        {/* Badge de Estado en la Carátula */}
        <div
          className={`absolute top-2.5 left-2.5 z-20 transition-opacity duration-200 ${
            status === 'not_played'
              ? 'opacity-0 group-hover:opacity-100'
              : 'opacity-100'
          }`}
        >
          <CompletionBadge
            status={status}
            interactive={true}
            gameId={game.id}
            size="sm"
          />
        </div>

        {/* Badge de Tier si estamos viendo una colección / saga */}
        {selectedCollection && game.tier && (
          <div className="absolute top-2.5 right-2.5 z-20 shadow-lg pointer-events-none group-hover:opacity-0 transition-opacity">
            <span className={`text-[10px] font-black px-2 py-0.5 rounded-md border font-mono shadow-md ${getTierBadgeStyle(game.tier)}`}>
              {game.tier}
            </span>
          </div>
        )}

        {game.cover_path ? (
          <img
            src={getCoverUrl(game.cover_path)}
            alt={game.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
            loading="lazy"
            onError={(e) => {
              (e.target as HTMLElement).style.display = 'none';
            }}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-gradient-to-b from-[#1c1c30] to-[#12121f] text-center">
            <Gamepad2 className="w-10 h-10 text-neutral-600 mb-2 group-hover:scale-110 transition duration-300" />
            <span className="text-xs font-bold text-neutral-400 line-clamp-3">
              {game.title}
            </span>
          </div>
        )}

        {/* Sombra de viñeta suave */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 pointer-events-none" />

        {/* Overlay con Botón de Jugar y Favoritos */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0f]/95 via-[#0a0a0f]/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col justify-between p-3.5 z-10">
          <div className="flex justify-between items-center">
            {game.music_path ? (
              <div
                className={`p-1.5 rounded-xl backdrop-blur-md transition flex items-center gap-1 text-[10px] font-mono border ${
                  isMusicPlaying
                    ? 'bg-purple-950/80 border-purple-400/60 text-purple-200 shadow-md shadow-purple-600/30'
                    : 'bg-black/60 border-white/10 text-neutral-300'
                }`}
                title={isMusicPlaying ? 'Reproduciendo tema principal (OST)' : 'Tiene tema musical configurado'}
              >
                {isMusicPlaying ? (
                  <div className="flex items-end gap-0.5 h-3 px-1">
                    <span className="w-0.5 bg-purple-400 rounded-full animate-bounce [animation-delay:0ms] h-full" />
                    <span className="w-0.5 bg-pink-400 rounded-full animate-bounce [animation-delay:150ms] h-2/3" />
                    <span className="w-0.5 bg-purple-300 rounded-full animate-bounce [animation-delay:300ms] h-full" />
                  </div>
                ) : (
                  <Music className="w-3.5 h-3.5 text-purple-400" />
                )}
              </div>
            ) : <div />}

            <button
              onClick={(e) => {
                e.stopPropagation();
                playSound('toggle');
                onToggleFavorite(game.id);
              }}
              className="p-2 rounded-xl bg-black/70 hover:bg-black/90 text-neutral-200 backdrop-blur-md transition border border-white/10 active:scale-95"
              title="Marcar como favorito"
            >
              <Star
                className={`w-4 h-4 transition ${
                  game.is_favorite === 1
                    ? 'text-amber-400 fill-amber-400'
                    : 'text-neutral-400 hover:text-white'
                }`}
              />
            </button>
          </div>

          <div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                playSound('launch');
                onLaunch(game.id);
              }}
              disabled={isLaunching}
              className="w-full bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-500 hover:to-purple-500 active:scale-95 text-white font-black py-2.5 px-3 rounded-xl flex items-center justify-center gap-2 shadow-xl shadow-indigo-600/40 transition text-xs tracking-wider"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {isLaunching ? 'INICIANDO...' : 'JUGAR'}
            </button>
          </div>
        </div>
      </div>

      {/* Ficha descriptiva inferior */}
      <div className="p-3.5 flex flex-col justify-between flex-1 bg-gradient-to-b from-[#13131f] to-[#0f0f18]">
        <div>
          <span
            className={`text-[10px] tracking-wider uppercase px-2 py-0.5 rounded-md font-bold border ${getPlatformBadgeStyle(
              game.platform_id
            )}`}
          >
            {game.platform_name}
          </span>
          <h3 className="font-bold text-sm truncate mt-2 text-neutral-200 group-hover:text-white transition">
            {game.title}
          </h3>
        </div>

        <div className="flex items-center justify-between mt-3 text-xs text-neutral-400 border-t border-white/[0.06] pt-2.5 font-mono">
          <span className="flex items-center gap-1.5 text-[11px]">
            <Clock className="w-3.5 h-3.5 text-neutral-400" />
            {hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`}
          </span>
          {game.rating > 0 && (
            <span className="text-amber-400 font-semibold text-[11px] flex items-center gap-1">
              ★ {game.rating.toFixed(1)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
});

GameGridCard.displayName = 'GameGridCard';
