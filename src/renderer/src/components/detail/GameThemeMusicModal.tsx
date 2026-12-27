import React, { useState, useEffect } from 'react';
import {
  X,
  Music,
  Upload,
  Link as LinkIcon,
  Trash2,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Check,
  AlertCircle,
  Search,
  Download,
  Loader2,
  Sparkles
} from 'lucide-react';
import { GameItem } from '../../../../preload/index.d';
import { useGameStore } from '../../stores/useGameStore';
import { useThemeMusicStore } from '../../stores/useThemeMusicStore';
import { playSound } from '../../utils/sounds';

interface GameThemeMusicModalProps {
  game: GameItem;
  isOpen: boolean;
  onClose: () => void;
}

interface YouTubeCandidate {
  id: string;
  title: string;
  thumbnail: string;
}

export const GameThemeMusicModal: React.FC<GameThemeMusicModalProps> = ({ game, isOpen, onClose }) => {
  const { fetchGames, setNotification } = useGameStore();
  const {
    currentTrackGameId,
    isPlaying,
    stopGameMusic,
    playGameMusic,
    volume,
    setVolume,
    isMuted,
    toggleMute
  } = useThemeMusicStore();

  const [activeTab, setActiveTab] = useState<'youtube' | 'local' | 'url'>('youtube');
  const [searchQuery, setSearchQuery] = useState('');
  const [candidates, setCandidates] = useState<YouTubeCandidate[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [previewVideoId, setPreviewVideoId] = useState<string | null>(null);

  const [urlInput, setUrlInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isCurrentPlaying = (currentTrackGameId === game.id || currentTrackGameId === 'preview') && isPlaying;

  const performSearch = async (queryText?: string) => {
    setIsSearching(true);
    setErrorMsg(null);
    try {
      const q = queryText !== undefined ? queryText : searchQuery;
      const results = await window.electronAPI.searchYouTubeMusic({
        gameTitle: game.title,
        customQuery: q,
        platformName: game.platform_name
      });
      setCandidates(results || []);
    } catch (err: any) {
      console.warn('Error buscando música en YouTube:', err);
      setErrorMsg('No se pudieron obtener resultados de YouTube.');
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      const defaultQ = `${game.title} OST main theme`;
      setSearchQuery(defaultQ);
      setUrlInput(game.music_path?.startsWith('http') ? game.music_path : '');
      setErrorMsg(null);
      setPreviewVideoId(null);
      setDownloadingId(null);
      setActiveTab('youtube');
      // Buscar automáticamente sugerencias de YouTube
      performSearch(defaultQ);
    }
  }, [isOpen, game.id]);

  if (!isOpen) return null;

  const handleDownloadCandidate = async (candidate: YouTubeCandidate) => {
    try {
      setDownloadingId(candidate.id);
      setErrorMsg(null);
      playSound('tab');

      const res = await window.electronAPI.downloadYouTubeMusic({
        gameId: game.id,
        videoId: candidate.id
      });

      if (res.success && res.musicPath) {
        playSound('success');
        setNotification({
          type: 'success',
          title: 'Música descargada',
          message: `Tema guardado en disco para ${game.title}`
        });
        await fetchGames();
        // Reproducir inmediatamente el nuevo audio descargado
        playGameMusic({ ...game, music_path: res.musicPath }, { immediate: true });
        setPreviewVideoId(null);
      } else {
        setErrorMsg(res.error || 'Error al descargar el audio de YouTube.');
        playSound('error');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error durante la descarga.');
      playSound('error');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleSelectLocalFile = async () => {
    try {
      setIsSaving(true);
      setErrorMsg(null);
      const selected = await window.electronAPI.selectFile(['mp3', 'ogg', 'wav', 'flac', 'm4a', 'aac', 'webm']);
      if (!selected) {
        setIsSaving(false);
        return;
      }

      const res = await window.electronAPI.setCustomMusic({
        gameId: game.id,
        filePath: selected
      });

      if (res.success) {
        playSound('success');
        setNotification({
          type: 'success',
          title: 'Música asignada',
          message: `Tema musical vinculado a ${game.title}`
        });
        await fetchGames();
        if (res.musicPath) {
          playGameMusic({ ...game, music_path: res.musicPath }, { immediate: true });
        }
      } else {
        setErrorMsg(res.error || 'No se pudo guardar el archivo de música.');
        playSound('error');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error al seleccionar archivo.');
      playSound('error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) return;

    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
      setErrorMsg('El enlace debe comenzar por http:// o https://');
      playSound('error');
      return;
    }

    try {
      setIsSaving(true);
      setErrorMsg(null);
      const res = await window.electronAPI.setCustomMusic({
        gameId: game.id,
        remoteUrl: trimmed
      });

      if (res.success) {
        playSound('success');
        setNotification({
          type: 'success',
          title: 'Música asignada',
          message: `Enlace de audio guardado para ${game.title}`
        });
        await fetchGames();
        if (res.musicPath) {
          playGameMusic({ ...game, music_path: res.musicPath }, { immediate: true });
        }
      } else {
        setErrorMsg(res.error || 'No se pudo vincular la URL de música.');
        playSound('error');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error guardando enlace.');
      playSound('error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveMusic = async () => {
    try {
      setIsSaving(true);
      stopGameMusic({ immediate: true });
      const res = await window.electronAPI.removeCustomMusic(game.id);
      if (res.success) {
        playSound('back');
        setNotification({
          type: 'info',
          title: 'Música eliminada',
          message: `Se ha quitado la pista temática de ${game.title}`
        });
        await fetchGames();
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error al eliminar música.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleCurrentPlayback = () => {
    if (isCurrentPlaying) {
      stopGameMusic({ immediate: false });
    } else if (game.music_path) {
      playGameMusic(game, { immediate: true });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-[#12121c] border border-neutral-800 rounded-3xl w-full max-w-2xl flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Cabecera */}
        <div className="flex justify-between items-center p-6 border-b border-neutral-800/80 bg-[#161626]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-purple-600/20 text-purple-400 border border-purple-500/30">
              <Music className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white leading-tight flex items-center gap-2">
                Música Temática / OST
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  Estilo PS5
                </span>
              </h2>
              <p className="text-xs text-neutral-400 line-clamp-1 mt-0.5">
                {game.title} ({game.platform_name})
              </p>
            </div>
          </div>
          <button
            onClick={() => { playSound('back'); onClose(); }}
            className="text-neutral-400 hover:text-white p-2 rounded-xl hover:bg-neutral-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tarjeta de Tema Actual */}
        <div className="p-6 pb-2">
          {errorMsg && (
            <div className="flex items-center gap-2 p-3 mb-4 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="bg-[#171727] border border-neutral-800 rounded-2xl p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              {game.music_path ? (
                <button
                  onClick={handleToggleCurrentPlayback}
                  className="w-10 h-10 rounded-xl bg-purple-600 hover:bg-purple-500 text-white flex items-center justify-center shrink-0 shadow-lg shadow-purple-600/30 transition active:scale-95"
                  title={isCurrentPlaying ? 'Pausar' : 'Reproducir'}
                >
                  {isCurrentPlaying ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  )}
                </button>
              ) : (
                <div className="w-10 h-10 rounded-xl bg-neutral-800 text-neutral-500 flex items-center justify-center shrink-0">
                  <Music className="w-5 h-5" />
                </div>
              )}

              <div className="min-w-0">
                <span className="text-[10px] uppercase font-bold tracking-wider text-purple-400 block">
                  {game.music_path ? 'Pista Activa Asignada' : 'Sin pista asignada'}
                </span>
                <p className="text-xs font-bold text-neutral-200 truncate mt-0.5">
                  {game.music_path ? game.music_path.split(/[\\/]/).pop() : 'Elige una canción abajo'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {game.music_path && isCurrentPlaying && (
                <div className="flex items-end gap-1 h-4 px-2">
                  <span className="w-1 bg-purple-400 rounded-full animate-bounce [animation-delay:0ms] h-full" />
                  <span className="w-1 bg-pink-400 rounded-full animate-bounce [animation-delay:150ms] h-3/4" />
                  <span className="w-1 bg-purple-400 rounded-full animate-bounce [animation-delay:300ms] h-full" />
                </div>
              )}

              {game.music_path && (
                <button
                  onClick={handleRemoveMusic}
                  disabled={isSaving}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/20 text-xs font-semibold transition"
                  title="Eliminar tema musical"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Quitar
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Pestañas de Selección */}
        <div className="px-6 pt-2">
          <div className="flex items-center gap-2 border-b border-neutral-800 pb-3">
            <button
              onClick={() => { playSound('tab'); setActiveTab('youtube'); }}
              className={`flex items-center gap-2 text-xs font-bold px-4 py-2 rounded-xl transition ${
                activeTab === 'youtube'
                  ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
                  : 'text-neutral-400 hover:text-white bg-[#181827] border border-white/[0.06]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              Buscar en YouTube (Descarga Automática)
            </button>

            <button
              onClick={() => { playSound('tab'); setActiveTab('local'); }}
              className={`flex items-center gap-2 text-xs font-bold px-4 py-2 rounded-xl transition ${
                activeTab === 'local'
                  ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
                  : 'text-neutral-400 hover:text-white bg-[#181827] border border-white/[0.06]'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              Archivo Local
            </button>

            <button
              onClick={() => { playSound('tab'); setActiveTab('url'); }}
              className={`flex items-center gap-2 text-xs font-bold px-4 py-2 rounded-xl transition ${
                activeTab === 'url'
                  ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
                  : 'text-neutral-400 hover:text-white bg-[#181827] border border-white/[0.06]'
              }`}
            >
              <LinkIcon className="w-3.5 h-3.5" />
              Enlace Web
            </button>
          </div>
        </div>

        {/* Contenido según pestaña */}
        <div className="p-6 pt-3 overflow-y-auto max-h-[55vh]">
          {activeTab === 'youtube' && (
            <div className="space-y-4">
              {/* Buscador de YouTube */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  performSearch();
                }}
                className="flex gap-2"
              >
                <div className="relative flex-1">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar canción, tema, OST en YouTube..."
                    className="w-full bg-[#181827] border border-neutral-700/80 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSearching}
                  className="bg-purple-600 hover:bg-purple-500 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5 transition active:scale-95 disabled:opacity-50"
                >
                  {isSearching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                  Buscar
                </button>
              </form>

              {/* Lista de Resultados de YouTube */}
              {isSearching ? (
                <div className="py-12 flex flex-col items-center justify-center gap-3 text-neutral-400">
                  <Loader2 className="w-8 h-8 animate-spin text-purple-400" />
                  <span className="text-xs">Buscando temas en YouTube...</span>
                </div>
              ) : candidates.length > 0 ? (
                <div className="space-y-2.5">
                  {candidates.map((item) => {
                    const isDownloadingThis = downloadingId === item.id;
                    const isPreviewingThis = previewVideoId === item.id;

                    return (
                      <div
                        key={item.id}
                        className="bg-[#171727] hover:bg-[#1c1c30] border border-white/[0.06] hover:border-purple-500/40 rounded-2xl p-3 flex items-center justify-between gap-3 transition"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <img
                            src={item.thumbnail}
                            alt={item.title}
                            className="w-20 h-13 object-cover rounded-xl border border-neutral-700/60 shrink-0"
                          />
                          <div className="min-w-0">
                            <h4 className="text-xs font-bold text-neutral-100 line-clamp-2 leading-snug">
                              {item.title}
                            </h4>
                            <span className="text-[10px] text-neutral-400 font-mono mt-0.5 block">
                              ID: {item.id}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {/* Botón para previsualizar vídeo */}
                          <button
                            type="button"
                            onClick={() => {
                              setPreviewVideoId(isPreviewingThis ? null : item.id);
                              playSound('select');
                            }}
                            className={`p-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                              isPreviewingThis
                                ? 'bg-indigo-600 text-white'
                                : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300'
                            }`}
                            title="Escuchar vista previa"
                          >
                            <Play className="w-3.5 h-3.5" />
                            <span>{isPreviewingThis ? 'Ocultar' : 'Probar'}</span>
                          </button>

                          {/* Botón para descargar el audio y guardarlo */}
                          <button
                            type="button"
                            onClick={() => handleDownloadCandidate(item)}
                            disabled={downloadingId !== null}
                            className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:opacity-50 text-white font-black px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow-lg shadow-purple-600/30 transition active:scale-95"
                          >
                            {isDownloadingThis ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>Descargando...</span>
                              </>
                            ) : (
                              <>
                                <Download className="w-3.5 h-3.5" />
                                <span>Descargar y Usar</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-10 text-center text-neutral-500 text-xs">
                  No se encontraron canciones. Prueba a cambiar el texto de búsqueda arriba.
                </div>
              )}

              {/* Reproductor de previsualización incrustado si se pulsa "Probar" */}
              {previewVideoId && (
                <div className="p-3 bg-[#0e0e18] rounded-2xl border border-purple-500/30 mt-3 animate-in fade-in">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-[11px] font-bold text-purple-300 flex items-center gap-1.5">
                      <Play className="w-3.5 h-3.5" />
                      Vista previa de audio (reproduciendo desde YouTube)
                    </span>
                    <button
                      onClick={() => setPreviewVideoId(null)}
                      className="text-neutral-400 hover:text-white text-xs"
                    >
                      ✕
                    </button>
                  </div>
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${previewVideoId}?autoplay=1&origin=https://nexuslauncher.app`}
                    className="w-full h-44 rounded-xl border border-neutral-800"
                    allow="autoplay; encrypted-media"
                    title="YouTube Preview"
                  />
                </div>
              )}
            </div>
          )}

          {activeTab === 'local' && (
            <div className="space-y-4 py-2">
              <div className="p-5 rounded-2xl bg-[#171727] border border-neutral-800 text-center">
                <Upload className="w-10 h-10 text-purple-400 mx-auto mb-3" />
                <h4 className="text-sm font-bold text-white mb-1">
                  Selecciona un archivo de audio en tu disco
                </h4>
                <p className="text-xs text-neutral-400 mb-4 max-w-sm mx-auto">
                  Soporta formatos MP3, OGG, WAV, FLAC, M4A o WebM. Nexus copiará el archivo a su directorio interno de medios.
                </p>
                <button
                  onClick={handleSelectLocalFile}
                  disabled={isSaving}
                  className="bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold px-6 py-2.5 rounded-xl text-xs flex items-center gap-2 mx-auto shadow-lg shadow-purple-600/30 transition active:scale-95"
                >
                  <Upload className="w-4 h-4" />
                  Examinar Archivo en Disco...
                </button>
              </div>
            </div>
          )}

          {activeTab === 'url' && (
            <div className="space-y-4 py-2">
              <div className="p-5 rounded-2xl bg-[#171727] border border-neutral-800">
                <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-300 mb-2 flex items-center gap-2">
                  <LinkIcon className="w-4 h-4 text-purple-400" />
                  Enlace Directo de Audio
                </h4>
                <p className="text-xs text-neutral-400 mb-3">
                  Introduce una URL directa que apunte a un archivo de audio accesible vía HTTP o HTTPS.
                </p>
                <form onSubmit={handleSaveUrl} className="flex gap-2">
                  <input
                    type="url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://ejemplo.com/musica/tema.mp3"
                    className="flex-1 bg-[#12121c] border border-neutral-700/80 rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:border-purple-500 font-mono"
                  />
                  <button
                    type="submit"
                    disabled={isSaving || !urlInput.trim()}
                    className="bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Guardar
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>

        {/* Barra Inferior con Volumen */}
        <div className="border-t border-neutral-800/80 p-4 px-6 flex items-center justify-between text-xs text-neutral-400 bg-[#161626]">
          <div className="flex items-center gap-2">
            <button
              onClick={toggleMute}
              className="p-1.5 rounded-lg hover:bg-neutral-800 text-neutral-300 hover:text-white transition"
              title={isMuted ? 'Desmutear' : 'Silenciar'}
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-purple-400" />}
            </button>
            <span>Volumen ambiental: {Math.round(volume * 100)}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={volume}
            onChange={(e) => setVolume(parseFloat(e.target.value))}
            className="w-36 accent-purple-500 cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
};
