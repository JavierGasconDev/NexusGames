import React from 'react';
import { Play, Star, Clock, Calendar, Award, Gamepad2, Music } from 'lucide-react';
import { useGameStore } from '../../stores/useGameStore';
import { useThemeMusicStore } from '../../stores/useThemeMusicStore';
import { GameItem } from '../../../../preload/index.d';
import { getCoverUrl } from '../../utils/media';
import { PlatformHeader } from './PlatformHeader';
import { CompletionBadge } from '../common/CompletionBadge';
import { playSound } from '../../utils/sounds';

interface LibraryListProps {
  onOpenEmulator?: (platformId: string) => void;
}

export const LibraryList: React.FC<LibraryListProps> = ({ onOpenEmulator }) => {
  const {
    filteredGames,
    setSelectedGame,
    launchGame,
    toggleFavorite,
    isLaunching,
    onlyFavorites,
    selectedCollection
  } = useGameStore();
  const { playGameMusic, cancelPendingHover, currentTrackGameId, isPlaying } = useThemeMusicStore();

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
        return 'bg-purple-500/15 text-purple-300 border-purple-500/30';
      case 'pc':
      case 'pc_steam':
        return 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30';
      default:
        return 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30';
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
      {/* Cabecera de Consola */}
      <PlatformHeader onOpenEmulator={onOpenEmulator} />

      {filteredGames.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center text-neutral-500">
          <div className="w-16 h-16 rounded-2xl bg-neutral-900/80 border border-neutral-800 flex items-center justify-center mb-4 shadow-xl">
            {onlyFavorites ? (
              <Star className="w-8 h-8 text-amber-500/70 animate-pulse" />
            ) : (
              <Gamepad2 className="w-8 h-8 text-neutral-600 animate-pulse" />
            )}
          </div>
          <h3 className="text-lg font-bold text-neutral-300">
            {onlyFavorites ? 'No tienes juegos favoritos todavía' : 'No hay juegos en esta consola'}
          </h3>
          <p className="text-xs text-neutral-400 max-w-sm mt-1 leading-relaxed">
            {onlyFavorites
              ? 'Marca cualquier juego con la estrella en la biblioteca para acceder a él rápidamente nada más iniciar.'
              : 'Puedes añadir juegos manualmente usando el botón superior "Añadir Juego".'}
          </p>
        </div>
      ) : (
        <div className="bg-[#13131f] rounded-2xl border border-white/[0.08] overflow-hidden shadow-2xl">
          <table className="w-full text-left text-sm text-neutral-300">
            <thead className="bg-[#0e0e18] text-xs font-black uppercase tracking-wider text-neutral-400 border-b border-white/[0.06]">
              <tr>
                <th className="py-4 px-6 w-12 text-center">Fav</th>
                <th className="py-4 px-6">Título</th>
                <th className="py-4 px-6">Plataforma</th>
                <th className="py-4 px-6">Estado</th>
                <th className="py-4 px-6">Puntuación</th>
                <th className="py-4 px-6">Tiempo Jugado</th>
                <th className="py-4 px-6">Última Partida</th>
                <th className="py-4 px-6 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {filteredGames.map((game: GameItem) => {
                const hours = Math.floor(game.play_time_minutes / 60);
                const minutes = game.play_time_minutes % 60;
                const isCurrentLaunching = isLaunching === game.id;
                const isMusicPlaying = currentTrackGameId === game.id && isPlaying;

                return (
                  <tr
                    key={game.id}
                    onClick={() => { playSound('select'); setSelectedGame(game); }}
                    onMouseEnter={() => {
                      playGameMusic(game, { debounceMs: 1500 });
                    }}
                    onMouseLeave={() => {
                      cancelPendingHover(game.id);
                    }}
                    className="hover:bg-white/[0.04] transition cursor-pointer group"
                  >
                    <td className="py-3 px-6 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          playSound('toggle');
                          toggleFavorite(game.id);
                        }}
                        className="text-neutral-500 hover:text-amber-400 transition"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            game.is_favorite === 1 ? 'text-amber-400 fill-amber-400' : 'text-neutral-600'
                          }`}
                        />
                      </button>
                    </td>

                    <td className="py-3 px-6">
                      <div className="flex items-center gap-3.5">
                        <div className="w-10 h-14 rounded-lg bg-[#1a1a2b] overflow-hidden flex-shrink-0 shadow border border-white/10">
                          {game.cover_path ? (
                            <img
                              src={getCoverUrl(game.cover_path)}
                              alt={game.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = 'none';
                              }}
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-neutral-600 text-[10px]">
                              N/A
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white group-hover:text-indigo-400 transition tracking-wide">
                            {game.title}
                          </span>
                          {game.music_path && (
                            <span
                              className={`p-1 rounded-md transition ${
                                isMusicPlaying
                                  ? 'bg-purple-950/80 text-purple-300 shadow-sm border border-purple-500/40'
                                  : 'text-neutral-500 group-hover:text-purple-400'
                              }`}
                              title={isMusicPlaying ? 'Reproduciendo tema principal (OST)' : 'Tiene tema musical configurado'}
                            >
                              {isMusicPlaying ? (
                                <span className="flex items-end gap-0.5 h-2.5 px-0.5">
                                  <span className="w-0.5 bg-purple-400 rounded-full animate-bounce [animation-delay:0ms] h-full" />
                                  <span className="w-0.5 bg-pink-400 rounded-full animate-bounce [animation-delay:150ms] h-2/3" />
                                  <span className="w-0.5 bg-purple-300 rounded-full animate-bounce [animation-delay:300ms] h-full" />
                                </span>
                              ) : (
                                <Music className="w-3 h-3" />
                              )}
                            </span>
                          )}
                          {selectedCollection && game.tier && (
                            <span className={`text-[10px] font-black px-1.5 py-0.5 rounded border font-mono shadow-sm ${getTierBadgeStyle(game.tier)}`}>
                              {game.tier}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-6">
                      <span
                        className={`px-2.5 py-1 rounded-md text-xs font-bold border uppercase tracking-wider ${getPlatformBadgeStyle(
                          game.platform_id
                        )}`}
                      >
                        {game.platform_name}
                      </span>
                    </td>

                    <td className="py-3 px-6">
                      <CompletionBadge
                        status={game.completion_status || 'not_played'}
                        interactive={true}
                        gameId={game.id}
                        size="sm"
                      />
                    </td>

                    <td className="py-3 px-6 font-mono text-xs text-amber-400">
                      {game.rating > 0 ? `★ ${game.rating.toFixed(1)}` : '-'}
                    </td>

                    <td className="py-3 px-6 font-mono text-xs text-neutral-400">
                      {hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`}
                    </td>

                    <td className="py-3 px-6 text-xs text-neutral-400 font-mono">
                      {game.last_played_at ? new Date(game.last_played_at).toLocaleDateString() : 'Nunca'}
                    </td>

                    <td className="py-3 px-6 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          playSound('launch');
                          launchGame(game.id);
                        }}
                        disabled={isCurrentLaunching}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 ml-auto transition shadow-md shadow-indigo-600/30 active:scale-95"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        {isCurrentLaunching ? 'Iniciando...' : 'Jugar'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
