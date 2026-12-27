import React, { useState, useEffect } from 'react';
import { X, Bookmark, Plus, Check, FolderHeart, Sparkles } from 'lucide-react';
import { GameItem } from '../../../../preload/index.d';
import { useGameStore } from '../../stores/useGameStore';
import { playSound } from '../../utils/sounds';

interface GameCollectionsModalProps {
  game: GameItem;
  isOpen: boolean;
  onClose: () => void;
  onSaved?: () => void;
}

export const GameCollectionsModal: React.FC<GameCollectionsModalProps> = ({
  game,
  isOpen,
  onClose,
  onSaved
}) => {
  const { collections, fetchCollections, createCollection } = useGameStore();
  const [selectedCollectionIds, setSelectedCollectionIds] = useState<string[]>([]);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (isOpen) {
      loadGameCollections();
    }
  }, [isOpen, game.id]);

  const loadGameCollections = async () => {
    setIsLoading(true);
    try {
      if (window.electronAPI) {
        const ids = await window.electronAPI.getGameCollections(game.id);
        setSelectedCollectionIds(ids || []);
      }
    } catch (err) {
      console.error('Error cargando colecciones del juego:', err);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  const toggleCollection = (collectionId: string) => {
    playSound('select');
    setSelectedCollectionIds((prev) =>
      prev.includes(collectionId)
        ? prev.filter((id) => id !== collectionId)
        : [...prev, collectionId]
    );
  };

  const handleCreateCollection = async () => {
    if (!newCollectionName.trim()) return;
    try {
      const newId = await createCollection(newCollectionName.trim());
      setSelectedCollectionIds((prev) => [...prev, newId]);
      setNewCollectionName('');
      setIsCreating(false);
      playSound('select');
    } catch (err) {
      console.error('Error al crear colección:', err);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      if (window.electronAPI) {
        await window.electronAPI.setGameCollections({
          gameId: game.id,
          collectionIds: selectedCollectionIds
        });
        await fetchCollections();
      }
      playSound('select');
      onSaved?.();
      onClose();
    } catch (err) {
      console.error('Error guardando colecciones:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 select-none animate-fade-in">
      <div className="bg-[#10101b] border border-white/[0.1] rounded-3xl w-full max-w-lg flex flex-col shadow-2xl overflow-hidden">
        {/* Encabezado */}
        <div className="p-6 border-b border-white/[0.08] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-purple-600/30">
              <Bookmark className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-black text-white">Sagas y Colecciones</h2>
              <p className="text-xs text-neutral-400 truncate max-w-xs">
                Asignar a <span className="text-purple-300 font-semibold">{game.title}</span>
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              playSound('back');
              onClose();
            }}
            className="p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-white/[0.06] transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido */}
        <div className="p-6 space-y-5 overflow-y-auto max-h-[60vh] custom-scrollbar">
          {/* Formulario rápido para crear una saga */}
          <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.06]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-neutral-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                Crear nueva Saga / Franquicia
              </span>
              {!isCreating && (
                <button
                  onClick={() => setIsCreating(true)}
                  className="text-xs font-bold text-purple-400 hover:text-purple-300 flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Nueva Saga
                </button>
              )}
            </div>

            {isCreating ? (
              <div className="flex items-center gap-2 mt-2">
                <input
                  type="text"
                  value={newCollectionName}
                  onChange={(e) => setNewCollectionName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreateCollection();
                    if (e.key === 'Escape') {
                      setIsCreating(false);
                      setNewCollectionName('');
                    }
                  }}
                  placeholder="Ej: The Legend of Zelda, Profesor Layton, Mario..."
                  className="flex-1 bg-[#161628] border border-purple-500/40 rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-500 outline-none focus:border-purple-400"
                  autoFocus
                />
                <button
                  onClick={handleCreateCollection}
                  disabled={!newCollectionName.trim()}
                  className="px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold disabled:opacity-40 transition"
                >
                  Crear
                </button>
                <button
                  onClick={() => {
                    setIsCreating(false);
                    setNewCollectionName('');
                  }}
                  className="px-2.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-400 text-xs font-bold transition"
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <p className="text-[11px] text-neutral-500">
                Agrupa juegos de distintas consolas y plataformas que pertenezcan a un mismo universo o saga.
              </p>
            )}
          </div>

          {/* Lista de colecciones disponibles */}
          <div className="space-y-2">
            <span className="text-xs font-black text-neutral-400 uppercase tracking-widest block">
              Seleccionar Sagas
            </span>

            {isLoading ? (
              <div className="py-8 text-center text-xs text-neutral-500 font-mono">
                Cargando colecciones...
              </div>
            ) : collections.length === 0 ? (
              <div className="py-6 text-center text-xs text-neutral-500 bg-white/[0.02] border border-white/[0.05] rounded-2xl p-4">
                <FolderHeart className="w-8 h-8 text-neutral-600 mx-auto mb-2" />
                <p>No tienes sagas creadas todavía.</p>
                <p className="text-[11px] text-neutral-600 mt-1">
                  Usa el botón "Nueva Saga" arriba para crear la primera.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {collections.map((col) => {
                  const isChecked = selectedCollectionIds.includes(col.id);
                  return (
                    <div
                      key={col.id}
                      onClick={() => toggleCollection(col.id)}
                      className={`flex items-center justify-between p-3.5 rounded-2xl border transition duration-200 cursor-pointer ${
                        isChecked
                          ? 'bg-purple-600/15 border-purple-500/50 text-white shadow-md shadow-purple-600/10'
                          : 'bg-white/[0.02] border-white/[0.06] text-neutral-400 hover:border-white/20 hover:text-neutral-200'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-5 h-5 rounded-lg border flex items-center justify-center transition ${
                            isChecked
                              ? 'bg-purple-600 border-purple-500 text-white'
                              : 'border-neutral-600 bg-transparent'
                          }`}
                        >
                          {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                        <div>
                          <div className={`text-xs font-bold ${isChecked ? 'text-white' : 'text-neutral-300'}`}>
                            {col.name}
                          </div>
                          {col.description && (
                            <div className="text-[11px] text-neutral-500 line-clamp-1">
                              {col.description}
                            </div>
                          )}
                        </div>
                      </div>

                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-md font-mono ${
                          isChecked
                            ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                            : 'bg-white/[0.04] text-neutral-500'
                        }`}
                      >
                        {col.game_count || 0} {col.game_count === 1 ? 'juego' : 'juegos'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Acciones */}
        <div className="p-4 border-t border-white/[0.08] bg-[#0c0c16] flex items-center justify-end gap-3">
          <button
            onClick={() => {
              playSound('back');
              onClose();
            }}
            className="px-4 py-2.5 rounded-xl text-xs font-bold text-neutral-400 hover:text-white hover:bg-white/[0.05] transition"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="px-5 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-lg shadow-purple-600/30 transition active:scale-95 disabled:opacity-50 flex items-center gap-2"
          >
            {isSaving ? 'Guardando...' : 'Guardar Sagas'}
          </button>
        </div>
      </div>
    </div>
  );
};
