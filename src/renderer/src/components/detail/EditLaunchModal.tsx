import React, { useState, useEffect } from 'react';
import { X, FolderOpen, Check, Settings2, AlertCircle, FileCheck, Terminal } from 'lucide-react';
import { GameItem } from '../../../../preload/index.d';
import { useGameStore } from '../../stores/useGameStore';

interface EditLaunchModalProps {
  game: GameItem;
  isOpen: boolean;
  onClose: () => void;
}

export const EditLaunchModal: React.FC<EditLaunchModalProps> = ({ game, isOpen, onClose }) => {
  const { fetchGames, setSelectedGame, setNotification } = useGameStore();

  const [executablePath, setExecutablePath] = useState(game.executable_path || '');
  const [customArgs, setCustomArgs] = useState(game.arguments || '');
  const [isEmulator, setIsEmulator] = useState(Boolean(game.is_emulator));
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setExecutablePath(game.executable_path || '');
      setCustomArgs(game.arguments || '');
      setIsEmulator(Boolean(game.is_emulator));
    }
  }, [isOpen, game]);

  if (!isOpen) return null;

  const handleSelectFile = async () => {
    const selected = await window.electronAPI.selectFile();
    if (selected) {
      setExecutablePath(selected);
      // Auto-detectar si es ejecutable directo .exe
      const isDirect = /\.(exe|bat|cmd|lnk)$/i.test(selected);
      if (isDirect) {
        setIsEmulator(false);
      }
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await window.electronAPI.updateGameLaunchConfig({
        gameId: game.id,
        executablePath: executablePath.trim(),
        arguments: customArgs.trim(),
        isEmulator
      });

      await fetchGames();
      const updated = await window.electronAPI.getGameById(game.id);
      if (updated) {
        setSelectedGame(updated);
      }

      setNotification({
        type: 'success',
        title: 'Configuración Guardada',
        message: 'Ruta y parámetros de ejecución actualizados con éxito.'
      });
      setTimeout(() => setNotification(null), 3500);

      onClose();
    } catch (err: any) {
      setNotification({
        type: 'error',
        title: 'Error al Guardar',
        message: err.message || 'No se pudo guardar la configuración.'
      });
    } finally {
      setIsSaving(false);
    }
  };

  const isExe = /\.(exe|bat|cmd|lnk)$/i.test(executablePath);

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-[#12121a] border border-neutral-800 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-fade-in">
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b border-neutral-800/80 bg-[#161624]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
              <Settings2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Configuración de Ejecución</h2>
              <p className="text-xs text-neutral-400 mt-0.5">{game.title}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-neutral-400 hover:text-white rounded-xl hover:bg-neutral-800 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSave} className="p-6 space-y-5">
          {/* Ruta del ejecutable */}
          <div>
            <label className="block text-xs font-bold text-neutral-300 uppercase tracking-wider mb-2 flex items-center justify-between">
              <span>Ruta del Ejecutable o ROM</span>
              {isExe && (
                <span className="text-[10px] text-emerald-400 font-normal normal-case flex items-center gap-1">
                  <FileCheck className="w-3.5 h-3.5" />
                  Ejecutable nativo detectado (.exe)
                </span>
              )}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={executablePath}
                onChange={(e) => setExecutablePath(e.target.value)}
                placeholder="C:\Juegos\juego.exe o C:\Roms\juego.iso..."
                className="flex-1 bg-[#181826] border border-neutral-700/80 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
              />
              <button
                type="button"
                onClick={handleSelectFile}
                className="bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition border border-neutral-700/70"
              >
                <FolderOpen className="w-4 h-4 text-indigo-400" />
                Examinar
              </button>
            </div>
          </div>

          {/* Modo de Ejecución (Nativo vs Emulador) */}
          <div className="p-4 rounded-2xl bg-[#161624] border border-neutral-800 space-y-2">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isEmulator}
                onChange={(e) => setIsEmulator(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600 bg-neutral-800 border-neutral-700 focus:ring-indigo-500"
              />
              <div>
                <span className="text-xs font-bold text-white block">
                  Ejecutar a través de un Emulador
                </span>
                <span className="text-[11px] text-neutral-400 block">
                  Marca esta casilla si este juego es una ROM de consola (.iso, .rvz, .nsp). Desmárcala si es un juego de PC o port ejecutable directo (.exe).
                </span>
              </div>
            </label>
          </div>

          {/* Argumentos de línea de comandos */}
          <div>
            <label className="block text-xs font-bold text-neutral-300 uppercase tracking-wider mb-2 flex items-center gap-2">
              <Terminal className="w-4 h-4 text-neutral-400" />
              Argumentos adicionales (Opcional)
            </label>
            <input
              type="text"
              value={customArgs}
              onChange={(e) => setCustomArgs(e.target.value)}
              placeholder='Ej: -fullscreen -w 1920 "{rom}"...'
              className="w-full bg-[#181826] border border-neutral-700/80 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
            />
          </div>

          {/* Footer botones */}
          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-neutral-400 hover:text-white transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white font-bold px-6 py-2.5 rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              {isSaving ? 'Guardando...' : 'Guardar Configuración'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

