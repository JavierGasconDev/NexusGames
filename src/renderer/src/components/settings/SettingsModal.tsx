import React, { useState, useEffect } from 'react';
import { X, HardDrive, Key, FolderOpen, Check, Gamepad, Info, Sparkles, ExternalLink, Tv2, Music, Volume2, VolumeX, Download } from 'lucide-react';
import { useThemeMusicStore } from '../../stores/useThemeMusicStore';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const [apiKey, setApiKey] = useState('');
  const [keySaved, setKeySaved] = useState(false);
  const [sgdbKey, setSgdbKey] = useState('');
  const [sgdbKeySaved, setSgdbKeySaved] = useState(false);
  const [igdbClientId, setIgdbClientId] = useState('');
  const [igdbClientSecret, setIgdbClientSecret] = useState('');
  const [igdbSaved, setIgdbSaved] = useState(false);
  const {
    isEnabled,
    setIsEnabled,
    volume,
    setVolume,
    isMuted,
    toggleMute,
    setMuted
  } = useThemeMusicStore();
  const [stats, setStats] = useState<{
    totalGames: number;
    dbSizeBytes: number;
    mediaFileCount: number;
    mediaSizeBytes: number;
  } | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (isOpen) {
      window.electronAPI.getStorageStats().then((data) => setStats(data));
      window.electronAPI.getSteamGridDbApiKey().then((key) => setSgdbKey(key || ''));
      window.electronAPI.getIgdbCredentials?.().then((creds) => {
        if (creds) {
          setIgdbClientId(creds.clientId || '');
          setIgdbClientSecret(creds.clientSecret || '');
        }
      });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSaveKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey.trim()) return;
    await window.electronAPI.setRawgApiKey(apiKey.trim());
    setKeySaved(true);
    setTimeout(() => setKeySaved(false), 3000);
  };

  const handleSaveSgdbKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sgdbKey.trim()) return;
    await window.electronAPI.setSteamGridDbApiKey(sgdbKey.trim());
    setSgdbKeySaved(true);
    setTimeout(() => setSgdbKeySaved(false), 3000);
  };

  const handleSaveIgdb = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!igdbClientId.trim() || !igdbClientSecret.trim()) return;
    await window.electronAPI.setIgdbCredentials?.({ clientId: igdbClientId.trim(), clientSecret: igdbClientSecret.trim() });
    setIgdbSaved(true);
    setTimeout(() => setIgdbSaved(false), 3000);
  };

  const formatMB = (bytes: number) => {
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#12121a] border border-neutral-800 rounded-3xl w-full max-w-xl flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b border-neutral-800/80 bg-[#161624]">
          <h2 className="text-lg font-bold text-white flex items-center gap-2.5">
            <HardDrive className="w-5 h-5 text-indigo-400" />
            Ajustes y Almacenamiento Local
          </h2>
          <button onClick={onClose} className="text-neutral-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto max-h-[75vh]">
          {/* Estadísticas de Almacenamiento Offline */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-3 flex items-center gap-2">
              <Info className="w-4 h-4 text-neutral-500" />
              Estado de la Base de Datos y Caché Offline
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#181826] border border-neutral-800 p-3.5 rounded-2xl">
                <span className="text-[11px] text-neutral-500 block">Total de Juegos</span>
                <span className="text-xl font-black text-white">{stats ? stats.totalGames : '...'}</span>
              </div>
              <div className="bg-[#181826] border border-neutral-800 p-3.5 rounded-2xl">
                <span className="text-[11px] text-neutral-500 block">Tamaño BD SQLite</span>
                <span className="text-xl font-black text-indigo-400">
                  {stats ? formatMB(stats.dbSizeBytes) : '...'}
                </span>
              </div>
              <div className="bg-[#181826] border border-neutral-800 p-3.5 rounded-2xl">
                <span className="text-[11px] text-neutral-500 block">Carátulas Guardadas</span>
                <span className="text-xl font-black text-white">{stats ? stats.mediaFileCount : '...'}</span>
              </div>
              <div className="bg-[#181826] border border-neutral-800 p-3.5 rounded-2xl">
                <span className="text-[11px] text-neutral-500 block">Espacio en Disco (Medios)</span>
                <span className="text-xl font-black text-indigo-400">
                  {stats ? formatMB(stats.mediaSizeBytes) : '...'}
                </span>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                onClick={() => window.electronAPI.openUserDataFolder()}
                className="w-full flex items-center justify-center gap-2 bg-neutral-800/80 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold py-2.5 px-3 rounded-xl border border-neutral-700/60 transition"
              >
                <FolderOpen className="w-4 h-4 text-indigo-400" />
                Abrir Carpeta de Datos
              </button>

              <button
                onClick={async () => {
                  setIsExporting(true);
                  setExportMessage(null);
                  try {
                    const res = await window.electronAPI.exportAllData();
                    if (res.success) {
                      setExportMessage({ type: 'success', text: `Biblioteca exportada en ${res.filePath}` });
                    } else if (!res.canceled) {
                      setExportMessage({ type: 'error', text: res.error || 'Error al exportar los datos.' });
                    }
                  } catch {
                    setExportMessage({ type: 'error', text: 'Error inesperado al exportar.' });
                  } finally {
                    setIsExporting(false);
                  }
                }}
                disabled={isExporting}
                className="w-full flex items-center justify-center gap-2 bg-indigo-600/90 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold py-2.5 px-3 rounded-xl border border-indigo-500/40 transition"
              >
                <Download className="w-4 h-4" />
                {isExporting ? 'Exportando...' : 'Exportar Toda la Biblioteca (.zip)'}
              </button>
            </div>

            {exportMessage && (
              <p
                className={`mt-2 text-xs px-3 py-2 rounded-xl border ${
                  exportMessage.type === 'success'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-red-500/10 border-red-500/30 text-red-300'
                }`}
              >
                {exportMessage.text}
              </p>
            )}
          </div>

          {/* Configuración de SteamGridDB */}
          <div className="border-t border-neutral-800/80 pt-5">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-300 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                SteamGridDB (Carátulas, Fondos y Logos AAA)
              </h3>
              <a
                href="https://www.steamgriddb.com/profile/preferences/api"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1 font-semibold"
              >
                <ExternalLink className="w-3 h-3" />
                Obtener Clave Gratis
              </a>
            </div>
            <p className="text-xs text-neutral-400 mb-3">
              Permite descargar carátulas oficiales, alternativas, animadas WebP, fondos 16:9 y logos transparentes para cualquier juego (Switch, PS2, PC, etc.).
            </p>
            <form onSubmit={handleSaveSgdbKey} className="flex gap-2">
              <input
                type="password"
                value={sgdbKey}
                onChange={(e) => setSgdbKey(e.target.value)}
                placeholder="Introduce tu API Key de SteamGridDB..."
                className="flex-1 bg-[#181826] border border-neutral-700/80 rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition"
              >
                <Check className="w-3.5 h-3.5" />
                Guardar
              </button>
            </form>
            {sgdbKeySaved && (
              <span className="text-xs font-semibold text-emerald-400 mt-2 block">
                ¡Clave de SteamGridDB guardada correctamente!
              </span>
            )}
          </div>

          {/* Credenciales IGDB (Twitch) para Metadatos */}
          <div className="border-t border-neutral-800/80 pt-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-2 flex items-center gap-2">
              <Tv2 className="w-4 h-4 text-indigo-400" />
              IGDB (Twitch) — Metadatos en Español
            </h3>
            <p className="text-xs text-neutral-500 mb-3">
              Nexus usa IGDB para obtener sinopsis (auto-traducidas al español) y carátulas en HD. Tus credenciales actuales ya están configuradas.
            </p>
            <form onSubmit={handleSaveIgdb} className="space-y-2">
              <input
                type="text"
                value={igdbClientId}
                onChange={(e) => setIgdbClientId(e.target.value)}
                placeholder="Client ID de Twitch / IGDB..."
                className="w-full bg-[#181826] border border-neutral-700/80 rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
              />
              <div className="flex gap-2">
                <input
                  type="password"
                  value={igdbClientSecret}
                  onChange={(e) => setIgdbClientSecret(e.target.value)}
                  placeholder="Client Secret de Twitch / IGDB..."
                  className="flex-1 bg-[#181826] border border-neutral-700/80 rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
                />
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition"
                >
                  <Check className="w-3.5 h-3.5" />
                  Guardar
                </button>
              </div>
            </form>
            {igdbSaved && (
              <span className="text-xs font-semibold text-emerald-400 mt-2 block">
                ¡Credenciales IGDB guardadas correctamente!
              </span>
            )}
          </div>

          {/* Configuración de API Key RAWG */}
          <div className="border-t border-neutral-800/80 pt-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-2 flex items-center gap-2">
              <Key className="w-4 h-4 text-neutral-500" />
              Clave de API de RAWG (Opcional)
            </h3>
            <p className="text-xs text-neutral-500 mb-3">
              Nexus incluye una clave pública por defecto. Si prefieres usar tu propia clave gratuita de RAWG para mayor límite de consultas:
            </p>
            <form onSubmit={handleSaveKey} className="flex gap-2">
              <input
                type="text"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Introduce tu RAWG API Key..."
                className="flex-1 bg-[#181826] border border-neutral-700/80 rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition"
              >
                <Check className="w-3.5 h-3.5" />
                Guardar
              </button>
            </form>
            {keySaved && (
              <span className="text-xs font-semibold text-emerald-400 mt-2 block">
                ¡Clave de API actualizada correctamente!
              </span>
            )}
          </div>

          {/* Música Temática de Juegos (Estilo Consola) */}
          <div className="border-t border-neutral-800/80 pt-5">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-300 flex items-center gap-2">
                <Music className="w-4 h-4 text-purple-400" />
                Música Temática por Juego (Estilo PS5 / Steam Deck)
              </h3>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={isEnabled}
                  onChange={(e) => setIsEnabled(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-neutral-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-purple-600"></div>
              </label>
            </div>
            <p className="text-xs text-neutral-400 mb-4 leading-relaxed">
              Reproduce suavemente la banda sonora original (OST) al abrir la ficha de un juego o detener el cursor 1.5s sobre él. Se pausa automáticamente al iniciar una partida.
            </p>

            <div className="bg-[#181826] border border-neutral-800 p-4 rounded-2xl flex flex-col gap-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-neutral-400 flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-purple-400" />
                  Volumen de Fondo (15% - 25% recomendado)
                </span>
                <span className="font-mono font-bold text-white bg-neutral-800 px-2 py-0.5 rounded">
                  {Math.round(volume * 100)}%
                </span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={toggleMute}
                  className={`p-2 rounded-xl border transition ${
                    isMuted
                      ? 'bg-rose-950/60 border-rose-500/40 text-rose-300'
                      : 'bg-neutral-800 border-neutral-700 text-neutral-300 hover:text-white'
                  }`}
                  title={isMuted ? 'Música silenciada' : 'Música activa'}
                >
                  {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={volume}
                  onChange={(e) => {
                    if (isMuted) setMuted(false);
                    setVolume(parseFloat(e.target.value));
                  }}
                  className="flex-1 accent-purple-500 cursor-pointer h-1.5 bg-neutral-700 rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* Guía de Mandos y Atajos */}
          <div className="border-t border-neutral-800/80 pt-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-2 flex items-center gap-2">
              <Gamepad className="w-4 h-4 text-neutral-500" />
              Atajos de Mando (Big Picture)
            </h3>
            <div className="grid grid-cols-2 gap-2 text-xs text-neutral-400">
              <div className="bg-[#181826]/70 p-2.5 rounded-xl border border-neutral-800/60 flex items-center justify-between">
                <span>Cruceta / Stick Izq.</span>
                <span className="font-bold text-neutral-200">Moverse</span>
              </div>
              <div className="bg-[#181826]/70 p-2.5 rounded-xl border border-neutral-800/60 flex items-center justify-between">
                <span>Botón A / Cruz</span>
                <span className="font-bold text-indigo-400">Jugar / Abrir</span>
              </div>
              <div className="bg-[#181826]/70 p-2.5 rounded-xl border border-neutral-800/60 flex items-center justify-between">
                <span>Botón B / Círculo</span>
                <span className="font-bold text-neutral-200">Volver</span>
              </div>
              <div className="bg-[#181826]/70 p-2.5 rounded-xl border border-neutral-800/60 flex items-center justify-between">
                <span>Mandos Compatibles</span>
                <span className="font-bold text-neutral-200">Xbox, PS4/5, Switch</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

