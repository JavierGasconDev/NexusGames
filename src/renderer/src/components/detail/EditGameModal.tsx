import React, { useState } from 'react';
import { X, Save, FolderOpen, Terminal, Cpu } from 'lucide-react';
import { GameItem } from '../../../../preload/index.d';
import { useGameStore } from '../../stores/useGameStore';

interface EditGameModalProps {
  game: GameItem;
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export const EditGameModal: React.FC<EditGameModalProps> = ({ game, isOpen, onClose, onSaved }) => {
  const { fetchGames } = useGameStore();

  const [executablePath, setExecutablePath] = useState(game.executable_path || '');
  const [customArgs, setCustomArgs] = useState(game.arguments || '');
  const [customEmulatorPath, setCustomEmulatorPath] = useState(game.custom_emulator_path || '');
  const [isSaving, setIsSaving] = useState(false);

  if (!isOpen) return null;

  const handleSelectExecutable = async () => {
    const selected = await window.electronAPI.selectFile();
    if (selected) {
      setExecutablePath(selected);
    }
  };

  const handleSelectEmulator = async () => {
    const selected = await window.electronAPI.selectFile(['exe']);
    if (selected) {
      setCustomEmulatorPath(selected);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await window.electronAPI.updateGameLaunchConfig({
        gameId: game.id,
        executablePath,
        arguments: customArgs,
        customEmulatorPath: customEmulatorPath || undefined
      });
      await fetchGames();
      onSaved();
      onClose();
    } catch (err) {
      console.error('Error al guardar configuración de lanzamiento:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#12121a] border border-neutral-800 rounded-3xl w-full max-w-xl flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b border-neutral-800/80 bg-[#161624]">
          <div>
            <h2 className="text-lg font-bold text-white">Configuración de Ejecución</h2>
            <p className="text-xs text-neutral-400 mt-0.5">{game.title}</p>
          </div>
          <button onClick={onClose} className="text-neutral-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-neutral-400 mb-1.5 uppercase">
              Ruta del Ejecutable o ROM
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={executablePath}
                onChange={(e) => setExecutablePath(e.target.value)}
                placeholder="C:\Juegos\juego.exe o rom.iso"
                className="flex-1 bg-[#181826] border border-neutral-700/80 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 font-mono text-xs"
              />
              <button
                type="button"
                onClick={handleSelectExecutable}
                className="bg-neutral-800 hover:bg-neutral-700 px-4 py-2.5 rounded-xl text-neutral-200 text-xs font-semibold flex items-center gap-1.5 border border-neutral-700 transition"
              >
                <FolderOpen className="w-4 h-4 text-indigo-400" />
                Examinar
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-400 mb-1.5 uppercase">
              Argumentos de Consola / Línea de Comandos
            </label>
            <input
              type="text"
              value={customArgs}
              onChange={(e) => setCustomArgs(e.target.value)}
              placeholder='Ej: -fullscreen -novid o -batch "{rom}"'
              className="w-full bg-[#181826] border border-neutral-700/80 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 font-mono text-xs"
            />
            <p className="text-[11px] text-neutral-500 mt-1">
              Parámetros adicionales que se pasarán al proceso al pulsar "Jugar".
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-400 mb-1.5 uppercase">
              Emulador Personalizado (Opcional)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={customEmulatorPath}
                onChange={(e) => setCustomEmulatorPath(e.target.value)}
                placeholder="Dejar vacío para usar el emulador predeterminado de la plataforma"
                className="flex-1 bg-[#181826] border border-neutral-700/80 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 font-mono text-xs"
              />
              <button
                type="button"
                onClick={handleSelectEmulator}
                className="bg-neutral-800 hover:bg-neutral-700 px-4 py-2.5 rounded-xl text-neutral-200 text-xs font-semibold flex items-center gap-1.5 border border-neutral-700 transition"
              >
                <Cpu className="w-4 h-4 text-indigo-400" />
                Examinar
              </button>
            </div>
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-neutral-800/80">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl text-xs font-semibold text-neutral-400 hover:text-white transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-6 py-2.5 rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition"
            >
              <Save className="w-4 h-4" />
              {isSaving ? 'Guardando...' : 'Guardar Cambios'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

