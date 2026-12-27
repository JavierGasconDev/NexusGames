import React, { useState, useEffect, useRef } from 'react';
import { X, FolderOpen, Check, Search, Cpu, Sparkles, Star, Calendar, ImageIcon, Loader2 } from 'lucide-react';
import { useGameStore } from '../../stores/useGameStore';

interface AddGameModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'manual' | 'emulator';
  initialPlatformId?: string;
}

interface MetadataSuggestion {
  id: string | number;
  name: string;
  cover_image: string | null;
  released: string | null;
  description: string;
  rating: number;
  suggestedPlatformId?: string;
  source: 'rawg' | 'wiki';
}

export const AddGameModal: React.FC<AddGameModalProps> = ({ isOpen, onClose, initialTab, initialPlatformId }) => {
  const { platforms, fetchGames, fetchPlatforms } = useGameStore();
  const [tab, setTab] = useState<'manual' | 'emulator'>(initialTab || 'manual');

  // Estado para añadido manual
  const [title, setTitle] = useState('');
  const [platformId, setPlatformId] = useState(initialPlatformId || platforms[0]?.id || 'pc');
  const [executablePath, setExecutablePath] = useState('');
  const [isEmulator, setIsEmulator] = useState(false);
  const [customArgs, setCustomArgs] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Estado para autocompletado con API
  const [suggestions, setSuggestions] = useState<MetadataSuggestion[]>([]);
  const [isSearchingApi, setIsSearchingApi] = useState(false);
  const [selectedMetadata, setSelectedMetadata] = useState<MetadataSuggestion | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchTimeoutRef = useRef<any>(null);

  // Estado para configurar emulador
  const [emuPlatformId, setEmuPlatformId] = useState(initialPlatformId || platforms[0]?.id || 'ps2');
  const [emuPath, setEmuPath] = useState('');
  const [emuArgs, setEmuArgs] = useState('');
  const [emuSavedMsg, setEmuSavedMsg] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (initialTab) setTab(initialTab);
      if (initialPlatformId) {
        setPlatformId(initialPlatformId);
        setEmuPlatformId(initialPlatformId);
      }
    }
  }, [isOpen, initialTab, initialPlatformId]);

  // Autocompletado inteligente con API al escribir el título
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (!title || title.trim().length < 2 || (selectedMetadata && selectedMetadata.name === title)) {
      setSuggestions([]);
      setIsSearchingApi(false);
      return;
    }

    setIsSearchingApi(true);
    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const results = await window.electronAPI.searchMetadata(title.trim());
        setSuggestions(results || []);
        setShowSuggestions(true);
      } catch (err) {
        console.warn('Error al autocompletar desde la API:', err);
        setSuggestions([]);
      } finally {
        setIsSearchingApi(false);
      }
    }, 400);

    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, [title]);

  if (!isOpen) return null;

  // Manejador al seleccionar una sugerencia de la API
  const handleSelectSuggestion = (item: MetadataSuggestion) => {
    setTitle(item.name);
    setSelectedMetadata(item);
    setSuggestions([]);
    setShowSuggestions(false);

    // Auto-seleccionar la plataforma si la API la detecta
    if (item.suggestedPlatformId) {
      const exists = platforms.some((p) => p.id === item.suggestedPlatformId);
      if (exists) {
        setPlatformId(item.suggestedPlatformId);
        setIsEmulator(
          item.suggestedPlatformId !== 'pc' && item.suggestedPlatformId !== 'pc_steam'
        );
      }
    }
  };

  // Seleccionar archivo para juego manual
  const handleSelectFile = async () => {
    const selected = await window.electronAPI.selectFile();
    if (selected) {
      setExecutablePath(selected);
      const isDirectExe = /\.(exe|bat|cmd|lnk)$/i.test(selected);
      if (isDirectExe) {
        setIsEmulator(false);
      } else if (platformId !== 'pc' && platformId !== 'pc_steam') {
        setIsEmulator(true);
      }
      if (!title) {
        const parts = selected.split(/[\/\\]/);
        const fileName = parts[parts.length - 1];
        const cleanName = fileName.replace(/\.[^/.]+$/, '').replace(/_/g, ' ');
        setTitle(cleanName);
      }
    }
  };

  // Guardar juego manual con todos los metadatos autocompletados
  const handleSaveManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !title.trim()) return;

    setIsSaving(true);
    setSaveError(null);
    try {
      const cleanExe = executablePath.trim();
      const isDirectExe = /\.(exe|bat|cmd|lnk)$/i.test(cleanExe);
      const finalIsEmulator = isDirectExe ? false : (isEmulator || (platformId !== 'pc' && platformId !== 'pc_steam'));

      await window.electronAPI.addGameManual({
        title: title.trim(),
        platformId,
        executablePath: cleanExe,
        isEmulator: finalIsEmulator,
        arguments: customArgs.trim(),
        description: selectedMetadata?.description,
        releaseDate: selectedMetadata?.released || undefined,
        rating: selectedMetadata?.rating,
        coverImageUrl: selectedMetadata?.cover_image || undefined
      });

      await fetchGames();
      onClose();
    } catch (err: any) {
      console.error('Error al guardar juego en SQLite:', err);
      setSaveError(err.message || 'Error al guardar el videojuego');
    } finally {
      setIsSaving(false);
    }
  };

  // Guardar emulador para plataforma
  const handleSaveEmulator = async () => {
    if (!emuPath) return;
    await window.electronAPI.updatePlatformEmulator({
      platformId: emuPlatformId,
      emulatorPath: emuPath,
      emulatorArgs: emuArgs || '"{rom}"'
    });
    setEmuSavedMsg(true);
    await fetchPlatforms();
    setTimeout(() => setEmuSavedMsg(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#12121a] border border-neutral-800 rounded-3xl w-full max-w-xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex justify-between items-center p-6 border-b border-neutral-800/80 bg-[#161624]">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-400" />
              Añadir Videojuego
            </h2>
            <p className="text-xs text-neutral-400 mt-0.5">
              Escribe el nombre del juego para autocompletar carátula y datos oficiales
            </p>
          </div>
          <button onClick={onClose} className="text-neutral-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Tabs */}
        <div className="flex border-b border-neutral-800/80 bg-[#0e0e16]">
          <button
            onClick={() => setTab('manual')}
            className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition ${
              tab === 'manual'
                ? 'text-indigo-400 border-b-2 border-indigo-500 bg-[#141422]'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            Añadir con Autocompletado
          </button>
          <button
            onClick={() => setTab('emulator')}
            className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition ${
              tab === 'emulator'
                ? 'text-indigo-400 border-b-2 border-indigo-500 bg-[#141422]'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            Configurar Emuladores
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1">
          {tab === 'manual' && (
            <form onSubmit={handleSaveManual} className="space-y-4">
              {/* Input con Autocompletado */}
              <div className="relative">
                <label className="block text-xs font-bold text-neutral-400 mb-1.5 uppercase flex items-center justify-between">
                  <span>Título del Videojuego</span>
                  {isSearchingApi && (
                    <span className="text-[11px] text-indigo-400 flex items-center gap-1 normal-case font-normal">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      Buscando en API...
                    </span>
                  )}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (selectedMetadata && selectedMetadata.name !== e.target.value) {
                        setSelectedMetadata(null);
                      }
                    }}
                    onFocus={() => {
                      if (suggestions.length > 0) setShowSuggestions(true);
                    }}
                    placeholder="Ej: The Legend of Zelda, Super Mario, God of War..."
                    className="w-full bg-[#181826] border border-neutral-700/80 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                  {title && (
                    <button
                      type="button"
                      onClick={() => {
                        setTitle('');
                        setSelectedMetadata(null);
                        setSuggestions([]);
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white text-xs"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Desplegable de Sugerencias de la API */}
                {showSuggestions && suggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-2 bg-[#161624] border border-neutral-700 rounded-2xl shadow-2xl z-30 overflow-hidden max-h-60 overflow-y-auto divide-y divide-neutral-800">
                    <div className="px-3 py-1.5 bg-[#0e0e18] text-[10px] font-bold text-neutral-400 uppercase tracking-wider">
                      Sugerencias encontradas en la API (pulsa para autocompletar)
                    </div>
                    {suggestions.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectSuggestion(item)}
                        className="w-full text-left p-2.5 hover:bg-indigo-600/20 transition flex items-center gap-3 group"
                      >
                        <div className="w-10 h-12 rounded-lg bg-neutral-800 overflow-hidden flex-shrink-0">
                          {item.cover_image ? (
                            <img
                              src={item.cover_image}
                              alt={item.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[10px] text-neutral-600">
                              N/A
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-bold text-neutral-200 group-hover:text-white truncate">
                            {item.name}
                          </h4>
                          <div className="flex items-center gap-2 mt-0.5 text-[11px] text-neutral-400">
                            {item.released && <span>{item.released}</span>}
                            {item.suggestedPlatformId && (
                              <span className="uppercase font-semibold text-indigo-400 text-[10px] bg-indigo-500/10 px-1.5 py-0.2 rounded">
                                {item.suggestedPlatformId}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Ficha de vista previa si se seleccionó de la API */}
              {selectedMetadata && (
                <div className="bg-[#181826] border border-indigo-500/40 rounded-2xl p-3.5 flex gap-3.5 items-start animate-fade-in">
                  <div className="w-16 h-20 rounded-xl bg-neutral-800 overflow-hidden flex-shrink-0 shadow">
                    {selectedMetadata.cover_image ? (
                      <img
                        src={selectedMetadata.cover_image}
                        alt={selectedMetadata.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-neutral-600">
                        Sin foto
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-bold mb-1">
                      <Check className="w-4 h-4" />
                      Datos Oficiales Vinculados
                    </div>
                    <h4 className="text-sm font-bold text-white truncate">{selectedMetadata.name}</h4>
                    <p className="text-[11px] text-neutral-400 line-clamp-2 mt-1">
                      {selectedMetadata.description || 'Sinopsis lista para guardar offline.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedMetadata(null)}
                    className="text-xs text-neutral-500 hover:text-neutral-300 p-1"
                    title="Desvincular metadatos"
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* Selección de Consola / Plataforma */}
              <div>
                <label className="block text-xs font-bold text-neutral-400 mb-1.5 uppercase">
                  Plataforma / Consola
                </label>
                <select
                  value={platformId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setPlatformId(id);
                    setIsEmulator(id !== 'pc' && id !== 'pc_steam');
                  }}
                  className="w-full bg-[#181826] border border-neutral-700/80 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
                >
                  {platforms.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Ruta del archivo ejecutable o ROM */}
              <div>
                <label className="block text-xs font-bold text-neutral-400 mb-1.5 uppercase flex items-center justify-between">
                  <span>Ruta del Ejecutable (.exe) o ROM (.iso, .nsp, .sfc)</span>
                  <span className="text-[10px] text-neutral-500 normal-case font-normal">(Opcional, puedes enlazarlo luego)</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={executablePath}
                    onChange={(e) => setExecutablePath(e.target.value)}
                    placeholder="C:\Juegos\juego.exe o rom.nsp"
                    className="flex-1 bg-[#181826] border border-neutral-700/80 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleSelectFile}
                    className="bg-neutral-800 hover:bg-neutral-700 px-4 py-2.5 rounded-xl text-neutral-200 text-xs font-semibold flex items-center gap-1.5 border border-neutral-700 transition"
                  >
                    <FolderOpen className="w-4 h-4 text-indigo-400" />
                    Examinar
                  </button>
                </div>
              </div>

              {/* Argumentos opcionales */}
              <div>
                <label className="block text-xs font-bold text-neutral-400 mb-1.5 uppercase">
                  Argumentos adicionales (Opcional)
                </label>
                <input
                  type="text"
                  value={customArgs}
                  onChange={(e) => setCustomArgs(e.target.value)}
                  placeholder="Ej: -fullscreen -novid"
                  className="w-full bg-[#181826] border border-neutral-700/80 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 font-mono text-xs"
                />
              </div>

              {saveError && (
                <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-700/50 text-rose-300 text-xs font-semibold">
                  {saveError}
                </div>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSaving || !title.trim()}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold py-3 rounded-xl text-sm shadow-lg shadow-indigo-600/30 transition flex items-center justify-center gap-2"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Guardando y Descargando Carátula...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Guardar en la Biblioteca</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {tab === 'emulator' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-neutral-400 mb-1.5 uppercase">
                  Seleccionar Consola a configurar
                </label>
                <select
                  value={emuPlatformId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setEmuPlatformId(id);
                    const p = platforms.find((item) => item.id === id);
                    if (p) {
                      setEmuPath(p.default_emulator_path || '');
                      setEmuArgs(p.default_emulator_args || '"{rom}"');
                    }
                  }}
                  className="w-full bg-[#181826] border border-neutral-700/80 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
                >
                  {platforms
                    .filter((p) => p.id !== 'pc' && p.id !== 'pc_steam' && p.id !== 'pc_epic' && p.id !== 'pc_gog')
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-400 mb-1.5 uppercase">
                  Ejecutable del Emulador (.exe)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={emuPath}
                    onChange={(e) => setEmuPath(e.target.value)}
                    placeholder="C:\Emuladores\Ryujinx\Ryujinx.exe o RetroArch.exe"
                    className="flex-1 bg-[#181826] border border-neutral-700/80 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const selected = await window.electronAPI.selectFile(['exe']);
                      if (selected) setEmuPath(selected);
                    }}
                    className="bg-neutral-800 hover:bg-neutral-700 px-4 py-2.5 rounded-xl text-neutral-200 text-xs font-semibold flex items-center gap-1.5 border border-neutral-700 transition"
                  >
                    <FolderOpen className="w-4 h-4 text-indigo-400" />
                    Examinar
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-400 mb-1.5 uppercase">
                  Plantilla de Argumentos
                </label>
                <input
                  type="text"
                  value={emuArgs}
                  onChange={(e) => setEmuArgs(e.target.value)}
                  placeholder='-fullscreen "{rom}"'
                  className="w-full bg-[#181826] border border-neutral-700/80 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 font-mono text-xs"
                />
                <p className="text-[11px] text-neutral-500 mt-1">
                  Usa <code className="text-indigo-400">{'{rom}'}</code> como marcador de posición donde se insertará la ruta del archivo ROM.
                </p>
              </div>

              {emuSavedMsg && (
                <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-700/50 text-emerald-300 text-xs font-semibold">
                  ¡Configuración de emulador guardada correctamente!
                </div>
              )}

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleSaveEmulator}
                  disabled={!emuPath}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold py-3 rounded-xl text-sm shadow-lg shadow-indigo-600/30 transition"
                >
                  Guardar Configuración
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
