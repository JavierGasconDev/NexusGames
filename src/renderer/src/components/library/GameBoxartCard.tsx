import React, { memo } from 'react';
import { Play, Star, Gamepad2, Upload, Music } from 'lucide-react';
import { GameItem } from '../../../../preload/index.d';
import { getCoverUrl } from '../../utils/media';
import { CompletionBadge } from '../common/CompletionBadge';
import { playSound } from '../../utils/sounds';
import { useThemeMusicStore } from '../../stores/useThemeMusicStore';

interface GameBoxartCardProps {
  game: GameItem;
  isLaunching: boolean;
  selectedCollection: string | null;
  onSelect: (game: GameItem) => void;
  onToggleFavorite: (gameId: string) => void;
  onLaunch: (gameId: string) => void;
  onUploadBoxart: (e: React.MouseEvent, gameId: string) => void;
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

const getPlatformBoxAspect = (platformId: string) => {
  switch (platformId) {
    case 'nds':
    case '3ds':
    case 'n3ds':
      return 'aspect-[640/570]';
    case 'gba':
    case 'ps1':
      return 'aspect-[1/1]';
    case 'snes':
    case 'n64':
      return 'aspect-[1.35/1]';
    case 'switch':
    case 'wiiu':
      return 'aspect-[3/4.6]';
    case 'psp':
      return 'aspect-[3/5]';
    default:
      return 'aspect-[3/4.2]';
  }
};

export const GameBoxartCard: React.FC<GameBoxartCardProps> = memo(({
  game,
  isLaunching,
  selectedCollection,
  onSelect,
  onToggleFavorite,
  onLaunch,
  onUploadBoxart
}) => {
  const status = game.completion_status || 'not_played';
  const displayCover = game.boxart_path || game.cover_path;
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
      className="group relative flex flex-col cursor-pointer transition-transform duration-300 hover:-translate-y-2 select-none"
    >
      {/* Contenedor limpio de la caja física real */}
      <div
        className={`relative w-full ${getPlatformBoxAspect(
          game.platform_id
        )} rounded-xl overflow-hidden bg-[#12121e] border border-white/10 shadow-2xl group-hover:border-indigo-500/50 transition-colors`}
      >
        {/* Badge de Estado en la Caja */}
        <div
          className={`absolute top-2 left-2 z-20 transition-opacity duration-200 ${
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
          <div className="absolute top-2 right-2 z-20 shadow-lg pointer-events-none group-hover:opacity-0 transition-opacity">
            <span className={`text-[10px] font-black px-2 py-0.5 rounded-md border font-mono shadow-md ${getTierBadgeStyle(game.tier)}`}>
              {game.tier}
            </span>
          </div>
        )}

        {/* Imagen de carátula auténtica con marco */}
        {displayCover ? (
          <img
            src={getCoverUrl(displayCover)}
            alt={game.title}
            className="w-full h-full object-fill group-hover:scale-105 transition-transform duration-500 ease-out"
            loading="lazy"
            onError={(e) => {
              (e.target as HTMLElement).style.display = 'none';
            }}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-3 bg-gradient-to-b from-[#1c1c30] to-[#12121f] text-center">
            <Gamepad2 className="w-8 h-8 text-neutral-600 mb-1.5" />
            <span className="text-[11px] font-bold text-neutral-400 line-clamp-2">
              {game.title}
            </span>
          </div>
        )}

        {/* Reflejo plástico sutil */}
        <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/[0.06] to-transparent pointer-events-none" />

        {/* Overlay en hover: botón Favorito, Subir Boxart y Jugar */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col justify-between p-2.5 z-20">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-1.5">
              <button
                onClick={(e) => onUploadBoxart(e, game.id)}
                className="p-1.5 rounded-lg bg-black/70 hover:bg-indigo-600 text-neutral-200 hover:text-white backdrop-blur-md transition border border-white/10 active:scale-95 flex items-center gap-1 text-[10px] font-bold"
                title="Subir carátula con marco oficial desde tu PC"
              >
                <Upload className="w-3 h-3" />
                <span>Boxart</span>
              </button>

              {game.music_path && (
                <div
                  className={`p-1.5 rounded-lg backdrop-blur-md transition flex items-center gap-1 text-[10px] border ${
                    isMusicPlaying
                      ? 'bg-purple-950/80 border-purple-400/60 text-purple-200 shadow-md shadow-purple-600/30'
                      : 'bg-black/60 border-white/10 text-neutral-300'
                  }`}
                  title={isMusicPlaying ? 'Reproduciendo tema principal (OST)' : 'Tiene tema musical configurado'}
                >
                  {isMusicPlaying ? (
                    <div className="flex items-end gap-0.5 h-2.5 px-0.5">
                      <span className="w-0.5 bg-purple-400 rounded-full animate-bounce [animation-delay:0ms] h-full" />
                      <span className="w-0.5 bg-pink-400 rounded-full animate-bounce [animation-delay:150ms] h-2/3" />
                      <span className="w-0.5 bg-purple-300 rounded-full animate-bounce [animation-delay:300ms] h-full" />
                    </div>
                  ) : (
                    <Music className="w-3 h-3 text-purple-400" />
                  )}
                </div>
              )}
            </div>

            <button
              onClick={(e) => {
                e.stopPropagation();
                playSound('toggle');
                onToggleFavorite(game.id);
              }}
              className="p-1.5 rounded-lg bg-black/70 hover:bg-black/90 text-neutral-200 backdrop-blur-md transition border border-white/10 active:scale-95"
              title="Marcar como favorito"
            >
              <Star
                className={`w-3.5 h-3.5 transition ${
                  game.is_favorite === 1
                    ? 'text-amber-400 fill-amber-400'
                    : 'text-neutral-400 hover:text-white'
                }`}
              />
            </button>
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              playSound('launch');
              onLaunch(game.id);
            }}
            disabled={isLaunching}
            className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 active:scale-95 text-white font-black py-2 rounded-lg flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-600/40 transition text-[11px] tracking-wider"
          >
            <Play className="w-3 h-3 fill-current" />
            {isLaunching ? 'CARGANDO...' : 'JUGAR'}
          </button>
        </div>
      </div>

      {/* Título inferior limpio */}
      <div className="mt-2 text-center px-1">
        <h4 className="text-xs font-semibold text-neutral-300 group-hover:text-white truncate transition-colors">
          {game.title}
        </h4>
      </div>
    </div>
  );
});

GameBoxartCard.displayName = 'GameBoxartCard';
