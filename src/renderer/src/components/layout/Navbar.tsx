import React from 'react';
import { Search, LayoutGrid, List, Plus, ArrowUpDown, Filter, Box, Volume2, VolumeX, Music } from 'lucide-react';
import { useGameStore } from '../../stores/useGameStore';
import { useThemeMusicStore } from '../../stores/useThemeMusicStore';
import { playSound } from '../../utils/sounds';

interface NavbarProps {
  onOpenAddModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenAddModal }) => {
  const {
    searchQuery,
    setSearchQuery,
    viewMode,
    setViewMode,
    sortBy,
    setSortBy,
    statusFilter,
    setStatusFilter
  } = useGameStore();

  const { volume, setVolume, isMuted, toggleMute, setMuted, isPlaying } = useThemeMusicStore();

  return (
    <header className="h-20 bg-[#0c0c16]/80 backdrop-blur-xl border-b border-white/[0.06] px-8 flex items-center justify-between gap-6 z-20 select-none">
      {/* Buscador Rápido con diseño moderno */}
      <div className="relative flex-1 max-w-md">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Buscar por título, consola..."
          className="w-full bg-[#131322] border border-white/[0.08] hover:border-white/20 rounded-xl pl-10 pr-10 py-2.5 text-xs text-neutral-100 placeholder-neutral-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition shadow-inner"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-neutral-400 hover:text-white p-0.5 rounded"
          >
            ✕
          </button>
        )}
      </div>

      {/* Controles de Vista, Ordenación y Añadir */}
      <div className="flex items-center gap-3">
        {/* Filtro por Estado de Progreso */}
        <div className="flex items-center gap-1.5 bg-[#131322] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-neutral-300 shadow-sm">
          <Filter className="w-3.5 h-3.5 text-indigo-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="bg-transparent border-none text-xs text-neutral-200 focus:outline-none cursor-pointer"
          >
            <option value="all" className="bg-[#131322]">Todos los Estados</option>
            <option value="playing" className="bg-[#131322]">🎮 Jugando</option>
            <option value="completed" className="bg-[#131322]">🏆 Completados</option>
            <option value="mastered" className="bg-[#131322]">⭐ Al 100%</option>
            <option value="not_played" className="bg-[#131322]">⏳ Pendientes</option>
            <option value="abandoned" className="bg-[#131322]">⏸️ Abandonados</option>
          </select>
        </div>

        {/* Selector de Orden */}
        <div className="flex items-center gap-1.5 bg-[#131322] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-neutral-300 shadow-sm">
          <ArrowUpDown className="w-3.5 h-3.5 text-neutral-400" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="bg-transparent border-none text-xs text-neutral-200 focus:outline-none cursor-pointer"
          >
            <option value="title" className="bg-[#131322]">Nombre (A-Z)</option>
            <option value="last_played" className="bg-[#131322]">Última Partida</option>
            <option value="play_time" className="bg-[#131322]">Tiempo Jugado</option>
            <option value="rating" className="bg-[#131322]">Puntuación</option>
          </select>
        </div>

        {/* Alternador Grid / Boxart / Lista */}
        <div className="flex items-center bg-[#131322] border border-white/[0.08] rounded-xl p-1 shadow-sm">
          <button
            onClick={() => setViewMode('grid')}
            className={`p-1.5 rounded-lg transition ${
              viewMode === 'grid'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30 font-bold'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
            title="Vista Cuadrícula Estándar"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('boxart')}
            className={`p-1.5 rounded-lg transition ${
              viewMode === 'boxart'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30 font-bold'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
            title="Vista Cajas Físicas / Boxart de Consola"
          >
            <Box className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`p-1.5 rounded-lg transition ${
              viewMode === 'list'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30 font-bold'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
            title="Vista Lista"
          >
            <List className="w-4 h-4" />
          </button>
        </div>

        {/* Control Rápido de Música Temática (Mute y Volumen) */}
        <div className="relative group/audio flex items-center bg-[#131322] border border-white/[0.08] rounded-xl px-2.5 py-1.5 shadow-sm">
          <button
            onClick={() => {
              playSound('toggle');
              toggleMute();
            }}
            className={`p-1 rounded-lg transition ${
              isMuted
                ? 'text-rose-400 hover:text-rose-300'
                : isPlaying
                ? 'text-purple-400 hover:text-purple-300'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
            title={isMuted ? 'Música silenciada (clic para activar)' : `Música activa: ${Math.round(volume * 100)}% (clic para silenciar)`}
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>

          {/* Ecualizador animado si hay audio sonando */}
          {isPlaying && !isMuted && (
            <div className="flex items-end gap-0.5 h-3 ml-1 mr-1">
              <span className="w-0.5 bg-purple-400 rounded-full animate-bounce [animation-delay:0ms] h-full" />
              <span className="w-0.5 bg-pink-400 rounded-full animate-bounce [animation-delay:150ms] h-2/3" />
              <span className="w-0.5 bg-purple-300 rounded-full animate-bounce [animation-delay:300ms] h-full" />
            </div>
          )}

          {/* Mini slider desplegable al pasar el ratón */}
          <div className="w-0 overflow-hidden group-hover/audio:w-20 transition-all duration-300 flex items-center">
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                if (isMuted) setMuted(false);
                setVolume(parseFloat(e.target.value));
              }}
              className="w-18 ml-1.5 accent-purple-500 cursor-pointer h-1 bg-neutral-700 rounded-lg"
              title={`Volumen: ${Math.round(volume * 100)}%`}
            />
          </div>
        </div>

        {/* Botón Añadir Juego Manual */}
        <button
          onClick={onOpenAddModal}
          className="flex items-center gap-2 bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 hover:from-indigo-500 hover:to-violet-500 active:scale-95 text-white text-xs font-black px-4 py-2.5 rounded-xl shadow-lg shadow-indigo-600/30 hover:shadow-indigo-600/50 transition duration-200"
        >
          <Plus className="w-4 h-4" />
          Añadir Juego
        </button>
      </div>
    </header>
  );
};
