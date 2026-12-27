import React, { useRef, useState, useLayoutEffect, useMemo, useCallback } from 'react';
import { Star, Gamepad2 } from 'lucide-react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useGameStore } from '../../stores/useGameStore';
import { GameItem } from '../../../../preload/index.d';
import { PlatformHeader } from './PlatformHeader';
import { GameBoxartCard } from './GameBoxartCard';
import { useGridColumns } from '../../hooks/useGridColumns';
import { playSound } from '../../utils/sounds';

interface LibraryBoxartProps {
  onOpenEmulator?: (platformId: string) => void;
}

export const LibraryBoxart: React.FC<LibraryBoxartProps> = ({ onOpenEmulator }) => {
  const {
    filteredGames,
    setSelectedGame,
    launchGame,
    toggleFavorite,
    isLaunching,
    fetchGames,
    onlyFavorites,
    selectedCollection,
    selectedPlatform
  } = useGameStore();

  const columns = useGridColumns();
  const parentRef = useRef<HTMLDivElement>(null);
  const gridContainerRef = useRef<HTMLDivElement>(null);
  const [scrollMargin, setScrollMargin] = useState(0);

  // Medir el margen superior (PlatformHeader) para el cálculo del scroll virtual
  useLayoutEffect(() => {
    if (gridContainerRef.current) {
      setScrollMargin(gridContainerRef.current.offsetTop);
    }
  }, [selectedPlatform, selectedCollection, onlyFavorites, filteredGames.length]);

  // Dividir filteredGames en filas según las columnas activas
  const rows = useMemo(() => {
    const chunked: GameItem[][] = [];
    for (let i = 0; i < filteredGames.length; i += columns) {
      chunked.push(filteredGames.slice(i, i + columns));
    }
    return chunked;
  }, [filteredGames, columns]);

  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 320,
    overscan: 2,
    scrollMargin
  });

  const handleSelectGame = useCallback(
    (game: GameItem) => {
      setSelectedGame(game);
    },
    [setSelectedGame]
  );

  const handleToggleFavorite = useCallback(
    (gameId: string) => {
      toggleFavorite(gameId);
    },
    [toggleFavorite]
  );

  const handleLaunchGame = useCallback(
    (gameId: string) => {
      launchGame(gameId);
    },
    [launchGame]
  );

  const handleUploadBoxart = useCallback(
    (e: React.MouseEvent, gameId: string) => {
      e.stopPropagation();
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = async () => {
        if (input.files && input.files[0]) {
          const file = input.files[0];
          const buffer = await file.arrayBuffer();
          await window.electronAPI.setCustomBoxart({
            gameId,
            fileBuffer: buffer,
            fileName: file.name
          });
          playSound('select');
          await fetchGames();
        }
      };
      input.click();
    },
    [fetchGames]
  );

  return (
    <div ref={parentRef} className="flex-1 overflow-y-auto p-8 custom-scrollbar">
      {/* Cabecera / Banner Temático de la Consola seleccionada */}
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
              : 'Añade juegos usando el botón superior "Añadir Juego".'}
          </p>
        </div>
      ) : (
        <div
          ref={gridContainerRef}
          style={{
            height: `${rowVirtualizer.getTotalSize()}px`,
            width: '100%',
            position: 'relative'
          }}
        >
          {rowVirtualizer.getVirtualItems().map((virtualRow) => {
            const rowGames = rows[virtualRow.index] || [];
            return (
              <div
                key={virtualRow.key}
                data-index={virtualRow.index}
                ref={rowVirtualizer.measureElement}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  transform: `translateY(${virtualRow.start - (rowVirtualizer.options.scrollMargin ?? 0)}px)`
                }}
                className="pb-6"
              >
                <div
                  className="grid gap-6 items-end"
                  style={{
                    gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`
                  }}
                >
                  {rowGames.map((game) => (
                    <GameBoxartCard
                      key={game.id}
                      game={game}
                      isLaunching={isLaunching === game.id}
                      selectedCollection={selectedCollection}
                      onSelect={handleSelectGame}
                      onToggleFavorite={handleToggleFavorite}
                      onLaunch={handleLaunchGame}
                      onUploadBoxart={handleUploadBoxart}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
