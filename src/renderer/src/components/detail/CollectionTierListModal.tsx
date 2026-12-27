import React, { useState, useEffect } from 'react';
import {
  Trophy,
  X,
  Save,
  RotateCcw,
  Sparkles,
  ChevronDown,
  Layers,
  GripVertical,
  Check
} from 'lucide-react';
import { CollectionTierItem } from '../../../../preload/index.d';
import { getCoverUrl } from '../../utils/media';
import { playSound } from '../../utils/sounds';
import { useGameStore } from '../../stores/useGameStore';

interface CollectionTierListModalProps {
  collectionId: string;
  collectionName: string;
  isOpen: boolean;
  onClose: () => void;
}

interface TierConfig {
  id: string;
  label: string;
  bgColor: string;
  textColor: string;
  borderColor: string;
  glowColor: string;
}

const TIERS: TierConfig[] = [
  { id: 'S', label: 'S', bgColor: 'bg-[#ff7f7f]', textColor: 'text-neutral-950', borderColor: 'border-[#ff7f7f]/40', glowColor: 'rgba(255, 127, 127, 0.25)' },
  { id: 'A', label: 'A', bgColor: 'bg-[#ffbf7f]', textColor: 'text-neutral-950', borderColor: 'border-[#ffbf7f]/40', glowColor: 'rgba(255, 191, 127, 0.25)' },
  { id: 'B', label: 'B', bgColor: 'bg-[#ffdf7f]', textColor: 'text-neutral-950', borderColor: 'border-[#ffdf7f]/40', glowColor: 'rgba(255, 223, 127, 0.25)' },
  { id: 'C', label: 'C', bgColor: 'bg-[#ffff7f]', textColor: 'text-neutral-950', borderColor: 'border-[#ffff7f]/40', glowColor: 'rgba(255, 255, 127, 0.25)' },
  { id: 'D', label: 'D', bgColor: 'bg-[#bfff7f]', textColor: 'text-neutral-950', borderColor: 'border-[#bfff7f]/40', glowColor: 'rgba(191, 255, 127, 0.25)' },
  { id: 'F', label: 'F', bgColor: 'bg-[#7fbfff]', textColor: 'text-neutral-950', borderColor: 'border-[#7fbfff]/40', glowColor: 'rgba(127, 191, 255, 0.25)' }
];

export const CollectionTierListModal: React.FC<CollectionTierListModalProps> = ({
  collectionId,
  collectionName,
  isOpen,
  onClose
}) => {
  const { setNotification, applyFilters } = useGameStore();
  const [items, setItems] = useState<CollectionTierItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverTier, setDragOverTier] = useState<string | null>(null);
  const [activeMenuGameId, setActiveMenuGameId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setIsLoading(true);
    window.electronAPI
      .getCollectionTierList(collectionId)
      .then((data) => {
        setItems(data || []);
      })
      .catch((err) => {
        console.error('Error cargando tier list:', err);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [isOpen, collectionId]);

  if (!isOpen) return null;

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedId(id);
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDragOverTier(null);
  };

  const handleDragOver = (e: React.DragEvent, tierKey: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverTier !== tierKey) {
      setDragOverTier(tierKey);
    }
  };

  const handleDragLeave = (tierKey: string) => {
    if (dragOverTier === tierKey) {
      setDragOverTier(null);
    }
  };

  const handleDrop = (e: React.DragEvent, targetTier: string | null) => {
    e.preventDefault();
    const gameId = e.dataTransfer.getData('text/plain') || draggedId;
    if (!gameId) return;

    playSound('select');
    setItems((prev) =>
      prev.map((it) => (it.id === gameId ? { ...it, tier: targetTier } : it))
    );
    setDraggedId(null);
    setDragOverTier(null);
  };

  const moveGameToTier = (gameId: string, tier: string | null) => {
    playSound('select');
    setItems((prev) =>
      prev.map((it) => (it.id === gameId ? { ...it, tier } : it))
    );
    setActiveMenuGameId(null);
  };

  const resetAllTiers = () => {
    if (!confirm('¿Deseas enviar todos los juegos a la sección "Sin Clasificar"?')) return;
    playSound('select');
    setItems((prev) => prev.map((it) => ({ ...it, tier: null })));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const payloadTiers = items.map((it, idx) => ({
        gameId: it.id,
        tier: it.tier,
        tierOrder: idx
      }));

      await window.electronAPI.saveCollectionTierList({
        collectionId,
        tiers: payloadTiers
      });

      playSound('success');
      setNotification({
        type: 'success',
        title: 'Tier List Guardada',
        message: `La clasificación de "${collectionName}" se ha guardado con éxito.`
      });
      await applyFilters();
      onClose();
    } catch (err: any) {
      console.error('Error guardando tier list:', err);
      setNotification({
        type: 'error',
        title: 'Error al Guardar',
        message: err.message || 'No se pudo guardar la clasificación.'
      });
    } finally {
      setIsSaving(false);
    }
  };

  const unrankedItems = items.filter((it) => !it.tier);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-fade-in"
      onClick={() => setActiveMenuGameId(null)}
    >
      <div
        className="bg-[#0c0c16] border border-white/10 rounded-3xl max-w-5xl w-full max-h-[94vh] flex flex-col shadow-[0_25px_60px_rgba(0,0,0,0.8)] overflow-hidden select-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera del Modal */}
        <div className="p-5 sm:p-6 border-b border-white/[0.08] flex items-center justify-between gap-4 bg-gradient-to-r from-purple-950/40 via-indigo-950/20 to-transparent flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/20 flex-shrink-0">
              <Trophy className="w-5 h-5 text-neutral-950" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg sm:text-xl font-black text-white tracking-wide">
                  Tier List: {collectionName}
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 font-mono">
                  {items.length} juegos
                </span>
              </div>
              <p className="text-xs text-neutral-400 mt-0.5">
                Arrastra las portadas para clasificarlas en cada tier (S, A, B, C, D, F) o haz clic en cualquier juego.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={resetAllTiers}
              title="Reiniciar clasificación"
              className="p-2 sm:px-3 sm:py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-neutral-400 hover:text-neutral-200 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <RotateCcw className="w-4 h-4" />
              <span className="hidden sm:inline">Reiniciar</span>
            </button>

            <button
              onClick={handleSave}
              disabled={isSaving}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold text-xs shadow-lg shadow-indigo-600/30 flex items-center gap-2 transition hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Guardando...' : 'Guardar'}</span>
            </button>

            <button
              onClick={() => {
                playSound('cancel');
                onClose();
              }}
              className="p-2 rounded-xl bg-neutral-900/60 hover:bg-white/10 text-neutral-400 hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Contenedor desplazable de la Tier List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3 custom-scrollbar">
          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-neutral-400">
              <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              <span className="text-xs font-medium">Cargando títulos de la saga...</span>
            </div>
          ) : (
            <>
              {/* Filas de Tiers (S, A, B, C, D, F) */}
              <div className="rounded-2xl border border-white/[0.08] overflow-hidden bg-[#07070f] shadow-inner">
                {TIERS.map((tier) => {
                  const tierGames = items.filter((it) => it.tier === tier.id);
                  const isHovered = dragOverTier === tier.id;

                  return (
                    <div
                      key={tier.id}
                      onDragOver={(e) => handleDragOver(e, tier.id)}
                      onDragLeave={() => handleDragLeave(tier.id)}
                      onDrop={(e) => handleDrop(e, tier.id)}
                      className={`flex border-b border-black/60 last:border-b-0 min-h-[96px] transition-colors duration-150 ${
                        isHovered ? 'bg-indigo-950/30 ring-2 ring-indigo-400/50 inset-0' : 'bg-[#0e0e1a]/70 hover:bg-[#121222]/80'
                      }`}
                    >
                      {/* Cabecera del Tier con color emblemático */}
                      <div
                        className={`w-20 sm:w-28 flex flex-col items-center justify-center flex-shrink-0 font-black text-2xl sm:text-3xl tracking-tight shadow-md select-none ${tier.bgColor} ${tier.textColor}`}
                      >
                        <span>{tier.label}</span>
                        <span className="text-[10px] font-mono opacity-80 uppercase tracking-widest -mt-1 font-bold">
                          {tierGames.length}
                        </span>
                      </div>

                      {/* Zona de Drop y Miniaturas */}
                      <div className="flex-1 p-2 sm:p-2.5 flex flex-wrap gap-2 items-center min-h-[96px]">
                        {tierGames.length === 0 ? (
                          <div className="text-neutral-600 text-xs italic px-3 select-none">
                            {isHovered ? 'Suelta aquí para clasificar en ' + tier.label : 'Arrastra juegos aquí...'}
                          </div>
                        ) : (
                          tierGames.map((game) => (
                            <GameTierCard
                              key={game.id}
                              game={game}
                              onDragStart={(e) => handleDragStart(e, game.id)}
                              onDragEnd={handleDragEnd}
                              isDragged={draggedId === game.id}
                              currentTier={tier.id}
                              onMoveToTier={(t) => moveGameToTier(game.id, t)}
                              activeMenuGameId={activeMenuGameId}
                              setActiveMenuGameId={setActiveMenuGameId}
                            />
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Zona Inferior: Juegos Sin Clasificar (Pool) */}
              <div
                onDragOver={(e) => handleDragOver(e, 'unranked')}
                onDragLeave={() => handleDragLeave('unranked')}
                onDrop={(e) => handleDrop(e, null)}
                className={`mt-6 rounded-2xl border p-4 transition-all duration-200 ${
                  dragOverTier === 'unranked'
                    ? 'border-indigo-400/60 bg-indigo-950/20'
                    : 'border-white/[0.08] bg-[#090913]'
                }`}
              >
                <div className="flex items-center justify-between mb-3 px-1">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-neutral-400" />
                    <h4 className="text-xs font-black uppercase tracking-wider text-neutral-300">
                      Juegos por Clasificar
                    </h4>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-white/[0.06] text-neutral-400">
                      {unrankedItems.length} restantes
                    </span>
                  </div>
                  {unrankedItems.length === 0 && (
                    <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1.5 animate-pulse">
                      <Sparkles className="w-3.5 h-3.5" />
                      ¡Todos los juegos han sido clasificados!
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2.5 min-h-[80px] p-2 rounded-xl bg-black/40 border border-white/[0.04] items-center">
                  {unrankedItems.length === 0 ? (
                    <div className="text-neutral-500 text-xs italic px-3 py-2 w-full text-center">
                      Arrastra cualquier título aquí si deseas quitarle el rango.
                    </div>
                  ) : (
                    unrankedItems.map((game) => (
                      <GameTierCard
                        key={game.id}
                        game={game}
                        onDragStart={(e) => handleDragStart(e, game.id)}
                        onDragEnd={handleDragEnd}
                        isDragged={draggedId === game.id}
                        currentTier={null}
                        onMoveToTier={(t) => moveGameToTier(game.id, t)}
                        activeMenuGameId={activeMenuGameId}
                        setActiveMenuGameId={setActiveMenuGameId}
                      />
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

interface GameTierCardProps {
  game: CollectionTierItem;
  isDragged: boolean;
  currentTier: string | null;
  onDragStart: (e: React.DragEvent) => void;
  onDragEnd: () => void;
  onMoveToTier: (tier: string | null) => void;
  activeMenuGameId: string | null;
  setActiveMenuGameId: (id: string | null) => void;
}

const GameTierCard: React.FC<GameTierCardProps> = ({
  game,
  isDragged,
  currentTier,
  onDragStart,
  onDragEnd,
  onMoveToTier,
  activeMenuGameId,
  setActiveMenuGameId
}) => {
  const isMenuOpen = activeMenuGameId === game.id;
  const coverUrl = game.cover_path ? getCoverUrl(game.cover_path) : '';

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onClick={(e) => {
        e.stopPropagation();
        setActiveMenuGameId(isMenuOpen ? null : game.id);
      }}
      className={`group relative w-20 sm:w-24 aspect-[3/4.2] rounded-xl overflow-hidden cursor-grab active:cursor-grabbing border border-white/10 bg-[#161626] transition-all duration-200 hover:scale-105 hover:z-20 shadow-md ${
        isDragged ? 'opacity-40 scale-95 ring-2 ring-indigo-500' : 'hover:border-indigo-500/70'
      }`}
      title={`${game.title} (${game.platform_name || 'Multi'}) - Arrastra o pulsa para clasificar`}
    >
      {/* Carátula */}
      {coverUrl ? (
        <img
          src={coverUrl}
          alt={game.title}
          className="w-full h-full object-cover pointer-events-none"
          loading="lazy"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center bg-gradient-to-b from-indigo-950 to-neutral-900 pointer-events-none">
          <span className="text-[10px] font-black line-clamp-3 text-neutral-200">
            {game.title}
          </span>
        </div>
      )}

      {/* Sombra inferior con degradado y título */}
      <div className="absolute inset-x-0 bottom-0 p-1 bg-gradient-to-t from-black via-black/80 to-transparent pointer-events-none">
        <p className="text-[9px] font-bold text-white truncate text-center drop-shadow-sm">
          {game.title}
        </p>
      </div>

      {/* Botón de agarre visual en hover */}
      <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity bg-black/70 rounded p-0.5 text-neutral-300">
        <GripVertical className="w-3 h-3" />
      </div>

      {/* Menú contextual rápido al hacer clic */}
      {isMenuOpen && (
        <div
          className="absolute inset-0 z-30 bg-black/95 backdrop-blur-sm p-1.5 flex flex-col justify-between rounded-xl animate-fade-in border border-indigo-500/50 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="text-[9px] font-bold text-neutral-300 text-center truncate mb-1 border-b border-white/10 pb-0.5">
            Mover a:
          </div>
          <div className="grid grid-cols-3 gap-1">
            {TIERS.map((t) => (
              <button
                key={t.id}
                onClick={() => onMoveToTier(t.id)}
                className={`text-[10px] font-black py-0.5 rounded transition ${
                  currentTier === t.id
                    ? 'ring-2 ring-white scale-105'
                    : 'hover:scale-105 opacity-80 hover:opacity-100'
                } ${t.bgColor} ${t.textColor}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => onMoveToTier(null)}
            className="w-full mt-1 py-1 rounded bg-white/10 hover:bg-white/20 text-neutral-300 text-[9px] font-bold transition"
          >
            Quitar Rango
          </button>
        </div>
      )}
    </div>
  );
};
