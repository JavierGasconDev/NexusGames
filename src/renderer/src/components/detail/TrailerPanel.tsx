import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Film,
  Search,
  Play,
  Volume2,
  VolumeX,
  X,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Check
} from 'lucide-react';
import { useGameStore } from '../../stores/useGameStore';
import { playSound } from '../../utils/sounds';

interface TrailerCandidate {
  id: string;
  title: string;
  thumbnail: string;
  source: string;
}

interface TrailerPanelProps {
  gameId: string;
  gameTitle: string;
  platformName?: string;
  savedTrailerUrl?: string;
}

export const TrailerPanel: React.FC<TrailerPanelProps> = ({
  gameId,
  gameTitle,
  platformName,
  savedTrailerUrl
}) => {
  const { setGameTrailerUrl } = useGameStore();

  const [phase, setPhase] = useState<'idle' | 'searching' | 'results' | 'playing'>(() => {
    if (savedTrailerUrl) return 'playing';
    return 'idle';
  });
  const [candidates, setCandidates] = useState<TrailerCandidate[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [searchTerm, setSearchTerm] = useState(gameTitle);
  const [isEditingSearch, setIsEditingSearch] = useState(false);
  const [trailerVideoId, setTrailerVideoId] = useState<string | null>(() => {
    if (savedTrailerUrl) {
      const m = savedTrailerUrl.match(/(?:v=|youtu\.be\/|embed\/)([a-zA-Z0-9_-]{11})/);
      return m ? m[1] : savedTrailerUrl.length === 11 ? savedTrailerUrl : null;
    }
    return null;
  });
  const [isMuted, setIsMuted] = useState(true);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const extractId = (candidate: TrailerCandidate): string => candidate.id;

  const handleSearch = async (customQuery?: string) => {
    const q = (customQuery !== undefined ? customQuery : searchTerm).trim() || gameTitle;
    setPhase('searching');
    setIsEditingSearch(false);
    playSound('tab');
    try {
      const results = await window.electronAPI.searchGameTrailer({ title: q, platformName });
      setCandidates(results || []);
      setPhase(results?.length ? 'results' : 'idle');
    } catch {
      setPhase('idle');
    }
  };

  const selectCandidate = async (candidate: TrailerCandidate) => {
    const id = extractId(candidate);
    setTrailerVideoId(id);
    setPhase('playing');
    playSound('select');
    // Persistir en DB
    await setGameTrailerUrl(gameId, `https://www.youtube.com/watch?v=${id}`);
  };

  const clearTrailer = async () => {
    setTrailerVideoId(null);
    setPhase('idle');
    setCandidates([]);
    playSound('back');
    await setGameTrailerUrl(gameId, null);
  };

  const muteUrl = [
    `https://www.youtube.com/embed/${trailerVideoId}`,
    `?autoplay=0`,
    `&mute=${isMuted ? 1 : 0}`,
    `&controls=1`,
    `&modestbranding=1`,
    `&rel=0`,
    `&loop=1`,
    `&playlist=${trailerVideoId}`
  ].join('');

  /* ───── RENDER ───── */

  if (phase === 'playing' && trailerVideoId) {
    return (
      <div className="relative w-full rounded-2xl overflow-hidden bg-black border border-white/[0.08] shadow-2xl group">
        {/* iframe YouTube Privacy-Enhanced */}
        <div className="relative aspect-video w-full">
          <iframe
            ref={iframeRef}
            src={muteUrl}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            title={`${gameTitle} trailer`}
          />
        </div>

        {/* Controles overlay */}
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <button
            onClick={() => { setIsMuted(!isMuted); playSound('toggle'); }}
            className="p-2 bg-black/70 backdrop-blur rounded-xl border border-white/15 text-neutral-200 hover:text-white transition text-xs"
            title={isMuted ? 'Activar sonido' : 'Silenciar'}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <a
            href={`https://www.youtube.com/watch?v=${trailerVideoId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 bg-black/70 backdrop-blur rounded-xl border border-white/15 text-neutral-200 hover:text-white transition"
            title="Abrir en YouTube"
            onClick={() => playSound('select')}
          >
            <ExternalLink className="w-4 h-4" />
          </a>

          <button
            onClick={() => handleSearch()}
            className="p-2 bg-black/70 backdrop-blur rounded-xl border border-white/15 text-neutral-200 hover:text-white transition"
            title="Buscar otro tráiler"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            onClick={clearTrailer}
            className="p-2 bg-black/70 backdrop-blur rounded-xl border border-rose-500/40 text-rose-300 hover:text-rose-200 transition"
            title="Quitar tráiler"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Label inferior */}
        <div className="absolute bottom-0 left-0 right-0 h-10 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />
        <div className="absolute bottom-2 left-3 text-[10px] font-bold text-neutral-400 uppercase tracking-wider">
          Tráiler Oficial · YouTube
        </div>
      </div>
    );
  }

  if (phase === 'results' && candidates.length > 0) {
    const active = candidates[activeIndex];
    return (
      <div className="bg-[#12121a] border border-white/[0.08] rounded-2xl p-4 space-y-4">
        {/* Cabecera */}
        <div className="flex items-center justify-between">
          <span className="text-xs font-black uppercase tracking-wider text-neutral-300 flex items-center gap-1.5">
            <Film className="w-3.5 h-3.5 text-indigo-400" />
            {candidates.length} resultado{candidates.length !== 1 ? 's' : ''} encontrado{candidates.length !== 1 ? 's' : ''}
          </span>
          <button
            onClick={() => { setPhase('idle'); playSound('back'); }}
            className="text-neutral-500 hover:text-neutral-200 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Vista previa del seleccionado */}
        <div className="relative rounded-xl overflow-hidden aspect-video bg-black border border-white/[0.06]">
          <img src={active.thumbnail} alt={active.title} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <button
              onClick={() => selectCandidate(active)}
              className="p-4 rounded-full bg-indigo-600/90 hover:bg-indigo-500 transition text-white shadow-2xl shadow-indigo-600/40 active:scale-95"
              title="Seleccionar este tráiler"
            >
              <Play className="w-7 h-7 fill-current" />
            </button>
          </div>
        </div>

        {/* Título del seleccionado */}
        <p className="text-xs text-neutral-300 font-semibold truncate">{active.title}</p>

        {/* Navegación de candidatos */}
        {candidates.length > 1 && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => { setActiveIndex((i) => Math.max(0, i - 1)); playSound('tab'); }}
              disabled={activeIndex === 0}
              className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 disabled:opacity-30 transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex-1 flex gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
              {candidates.map((c, i) => (
                <button
                  key={c.id}
                  onClick={() => { setActiveIndex(i); playSound('tab'); }}
                  className={`flex-shrink-0 relative w-20 h-12 rounded-lg overflow-hidden border-2 transition ${i === activeIndex ? 'border-indigo-500 scale-105' : 'border-transparent opacity-60 hover:opacity-90'
                    }`}
                >
                  <img src={c.thumbnail} alt="" className="w-full h-full object-cover" />
                  {i === activeIndex && (
                    <div className="absolute inset-0 bg-indigo-500/20 flex items-center justify-center">
                      <Check className="w-3 h-3 text-white" />
                    </div>
                  )}
                </button>
              ))}
            </div>

            <button
              onClick={() => { setActiveIndex((i) => Math.min(candidates.length - 1, i + 1)); playSound('tab'); }}
              disabled={activeIndex === candidates.length - 1}
              className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 disabled:opacity-30 transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Botón confirmar */}
        <button
          onClick={() => selectCandidate(active)}
          className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-black py-2.5 rounded-xl text-xs tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/30 active:scale-95 transition"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          Usar este tráiler
        </button>
      </div>
    );
  }

  /* Idle / buscando / formulario de búsqueda manual */
  return (
    <div className="bg-[#12121a]/60 border border-white/[0.07] border-dashed rounded-2xl p-5 flex flex-col items-center justify-center gap-3 text-center min-h-[100px]">
      {phase === 'searching' ? (
        <>
          <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
          <p className="text-xs text-neutral-400">Buscando tráilers de «{searchTerm || gameTitle}»…</p>
        </>
      ) : isEditingSearch ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSearch(searchTerm);
          }}
          className="w-full max-w-md space-y-3"
        >
          <div className="text-xs text-neutral-300 font-bold uppercase tracking-wider">
            Búsqueda personalizada en YouTube
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Escribe título o ID de YouTube..."
              className="flex-1 bg-[#1a1a2b] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              autoFocus
            />
            <button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-4 py-2 rounded-xl transition"
            >
              Buscar
            </button>
            <button
              type="button"
              onClick={() => setIsEditingSearch(false)}
              className="bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs px-3 py-2 rounded-xl transition"
            >
              Cancelar
            </button>
          </div>
        </form>
      ) : (
        <>
          <Film className="w-7 h-7 text-neutral-600" />
          <p className="text-xs text-neutral-400 max-w-xs leading-relaxed">
            Sin tráiler asignado. Puedes buscarlo de forma automática o escribir un título personalizado.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              onClick={() => handleSearch(gameTitle)}
              className="flex items-center gap-2 bg-indigo-600/20 hover:bg-indigo-600/40 border border-indigo-500/30 text-indigo-300 hover:text-white text-xs font-bold px-4 py-2 rounded-xl transition active:scale-95"
            >
              <Search className="w-3.5 h-3.5" />
              Buscar automático
            </button>
            <button
              onClick={() => setIsEditingSearch(true)}
              className="flex items-center gap-2 bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-neutral-300 hover:text-white text-xs font-bold px-3.5 py-2 rounded-xl transition active:scale-95"
            >
              Escribir título a mano
            </button>
          </div>
        </>
      )}
    </div>
  );
};

