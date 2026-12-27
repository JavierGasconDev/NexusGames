import React, { useEffect, useState } from 'react';
import { Sidebar } from './components/layout/Sidebar';
import { Navbar } from './components/layout/Navbar';
import { LibraryGrid } from './components/library/LibraryGrid';
import { LibraryList } from './components/library/LibraryList';
import { LibraryBoxart } from './components/library/LibraryBoxart';
import { GameDetailHero } from './components/detail/GameDetailHero';
import { AddGameModal } from './components/library/AddGameModal';
import { SettingsModal } from './components/settings/SettingsModal';
import { NotificationToast } from './components/common/NotificationToast';
import { useGameStore } from './stores/useGameStore';
import { useThemeMusicStore } from './stores/useThemeMusicStore';
import { useGamepadNavigation } from './hooks/useGamepadNavigation';

export const App: React.FC = () => {
  const {
    fetchPlatforms,
    fetchGames,
    fetchCollections,
    selectedGame,
    setSelectedGame,
    viewMode,
    filteredGames,
    launchGame,
    activeSession,
    isLaunching,
    selectedPlatform,
    selectedCollection,
    platforms
  } = useGameStore();

  const { stopGameMusic, playGameMusic, stopAllMusic } = useThemeMusicStore();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addModalTab, setAddModalTab] = useState<'manual' | 'emulator'>('manual');
  const [addModalPlatform, setAddModalPlatform] = useState<string | undefined>(undefined);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(0);

  // Silenciado automático al pulsar Jugar o detectar sesión activa de juego
  useEffect(() => {
    if (activeSession || isLaunching) {
      stopAllMusic({ immediate: true });
    }
  }, [activeSession, isLaunching]);

  // Soporte para mando: música temática al descansar el foco sobre un juego
  useEffect(() => {
    if (!selectedGame && filteredGames[focusedIndex]) {
      playGameMusic(filteredGames[focusedIndex], { debounceMs: 1500 });
    }
  }, [focusedIndex, selectedGame]);

  const handleOpenAddManual = () => {
    setAddModalTab('manual');
    setAddModalPlatform(undefined);
    setIsAddModalOpen(true);
  };

  const handleOpenEmulator = (platformId?: string) => {
    setAddModalTab('emulator');
    setAddModalPlatform(platformId);
    setIsAddModalOpen(true);
  };

  useEffect(() => {
    fetchPlatforms();
    fetchGames();
    fetchCollections();
  }, []);

  // Soporte de navegación con mando de consola (Gamepad API)
  useGamepadNavigation({
    onUp: () => {
      setFocusedIndex((prev) => Math.max(0, prev - 4));
    },
    onDown: () => {
      setFocusedIndex((prev) => Math.min(filteredGames.length - 1, prev + 4));
    },
    onLeft: () => {
      setFocusedIndex((prev) => Math.max(0, prev - 1));
    },
    onRight: () => {
      setFocusedIndex((prev) => Math.min(filteredGames.length - 1, prev + 1));
    },
    onConfirm: () => {
      if (selectedGame) {
        launchGame(selectedGame.id);
      } else if (filteredGames[focusedIndex]) {
        setSelectedGame(filteredGames[focusedIndex]);
      }
    },
    onCancel: () => {
      if (selectedGame) {
        setSelectedGame(null);
      }
    }
  });

  return (
    <div className="flex h-screen w-screen bg-[#0a0a0f] text-neutral-100 overflow-hidden font-sans">
      {/* Si hay un juego seleccionado, mostramos la vista Hero Detail */}
      {selectedGame ? (
        <GameDetailHero game={selectedGame} onBack={() => setSelectedGame(null)} />
      ) : (
        <>
          <Sidebar
            onOpenSettingsModal={() => setIsSettingsModalOpen(true)}
          />
          <main className="flex-1 flex flex-col h-screen overflow-hidden">
            <Navbar onOpenAddModal={handleOpenAddManual} />
            {viewMode === 'grid' ? (
              <LibraryGrid onOpenEmulator={handleOpenEmulator} />
            ) : viewMode === 'boxart' ? (
              <LibraryBoxart onOpenEmulator={handleOpenEmulator} />
            ) : (
              <LibraryList onOpenEmulator={handleOpenEmulator} />
            )}
          </main>
        </>
      )}

      {/* Modal para añadir juego o configurar emulador */}
      <AddGameModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        initialTab={addModalTab}
        initialPlatformId={addModalPlatform}
      />

      {/* Modal de Ajustes y Almacenamiento */}
      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
      />

      {/* Notificaciones flotantes / Toast */}
      <NotificationToast />
    </div>
  );
};

export default App;

