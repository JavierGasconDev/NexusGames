/**
 * HltbPanel — Muestra los tiempos de HowLongToBeat para un juego.
 * Permite buscar automáticamente y seleccionar el resultado correcto.
 */
import React, { useState } from 'react';
import {
  Clock,
  Search,
  Loader2,
  ExternalLink,
  Check,
  X,
  Swords,
  Star,
  Trophy,
  RefreshCw
} from 'lucide-react';
import { useGameStore } from '../../stores/useGameStore';
import { playSound } from '../../utils/sounds';

interface HltbResult {
  id: number;
  title: string;
  imageUrl: string;
  mainStory: number | null;
  mainExtra: number | null;
  completionist: number | null;
  url: string;
}

interface HltbPanelProps {
  gameId: string;
  gameTitle: string;
  hltbMain?: number;
  hltbExtra?: number;
  hltbComplete?: number;
  hltbId?: number;
}

/** Formatea un número de horas para display: "32h", "1h 30m", etc. */
function formatHours(hours: number | null | undefined): string {
  if (!hours || hours <= 0) return '—';
  if (hours < 1) return `${Math.round(hours * 60)}m`;
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export const HltbPanel: React.FC<HltbPanelProps> = ({
  gameId,
  gameTitle,
  hltbMain,
  hltbExtra,
  hltbComplete,
  hltbId
}) => {
  const { setGameHltbData } = useGameStore();
  const [phase, setPhase] = useState<'idle' | 'searching' | 'results'>('idle');
  const [results, setResults] = useState<HltbResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState(gameTitle);
  const [isEditingSearch, setIsEditingSearch] = useState(false);

  const hasData = hltbMain || hltbExtra || hltbComplete;

  const handleSearch = async (customQuery?: string) => {
    const q = (customQuery !== undefined ? customQuery : searchTerm).trim() || gameTitle;
    setPhase('searching');
    setIsEditingSearch(false);
    setError(null);
    playSound('tab');
    try {
      const res = await window.electronAPI.searchHltb({ title: q });
      setResults(res || []);
      setPhase(res?.length ? 'results' : 'idle');
      if (!res?.length) setError(`No se encontraron resultados en HowLongToBeat para «${q}».`);
    } catch {
      setPhase('idle');
      setError('Error al conectar con HowLongToBeat. Comprueba tu conexión.');
    }
  };

  const handleSelect = async (result: HltbResult) => {
    playSound('select');
    await setGameHltbData(gameId, {
      hltbId: result.id,
      hltbMain: result.mainStory,
      hltbExtra: result.mainExtra,
      hltbComplete: result.completionist
    });
    setPhase('idle');
    setResults([]);
  };

  const handleClear = async () => {
    playSound('back');
    await setGameHltbData(gameId, {
      hltbId: null,
      hltbMain: null,
      hltbExtra: null,
      hltbComplete: null
    });
  };

  /* ── Vista de resultados de búsqueda ── */
  if (phase === 'results' && results.length > 0) {
    return (
      <div className="bg-[#12121a] border border-white/[0.08] rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black uppercase tracking-wider text-neutral-300 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-indigo-400" />
            {results.length} resultado{results.length !== 1 ? 's' : ''} en HLTB
          </span>
          <button
            onClick={() => { setPhase('idle'); playSound('back'); }}
            className="text-neutral-500 hover:text-neutral-200 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2 max-h-72 overflow-y-auto custom-scrollbar pr-1">
          {results.map((r) => (
            <button
              key={r.id}
              onClick={() => handleSelect(r)}
              className="w-full flex items-center gap-3 p-3 rounded-xl bg-white/[0.03] hover:bg-indigo-500/10 border border-white/[0.06] hover:border-indigo-500/40 transition group text-left"
            >
              {/* Miniatura */}
              {r.imageUrl ? (
                <img
                  src={r.imageUrl}
                  alt={r.title}
                  className="w-10 h-14 object-cover rounded-lg flex-shrink-0 border border-white/10"
                  onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                />
              ) : (
                <div className="w-10 h-14 rounded-lg bg-neutral-800 flex-shrink-0 flex items-center justify-center">
                  <Swords className="w-4 h-4 text-neutral-600" />
                </div>
              )}

              {/* Datos */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-neutral-200 group-hover:text-white truncate">{r.title}</p>
                <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1.5">
                  <TimeTag icon={<Swords className="w-3 h-3" />} label="Historia" value={formatHours(r.mainStory)} color="text-sky-400" />
                  <TimeTag icon={<Star className="w-3 h-3" />} label="Extras" value={formatHours(r.mainExtra)} color="text-amber-400" />
                  <TimeTag icon={<Trophy className="w-3 h-3" />} label="100%" value={formatHours(r.completionist)} color="text-emerald-400" />
                </div>
              </div>

              <Check className="w-4 h-4 text-indigo-400 opacity-0 group-hover:opacity-100 transition flex-shrink-0" />
            </button>
          ))}
        </div>
      </div>
    );
  }

  /* ── Vista con datos guardados ── */
  if (hasData) {
    return (
      <div className="space-y-3">
        {/* Tarjetas de tiempos */}
        <div className="grid grid-cols-3 gap-3">
          <HltbCard
            icon={<Swords className="w-4 h-4" />}
            label="Historia Principal"
            value={formatHours(hltbMain)}
            color="from-sky-600/20 to-sky-800/10 border-sky-500/20 text-sky-300"
            iconColor="text-sky-400"
          />
          <HltbCard
            icon={<Star className="w-4 h-4" />}
            label="Historia + Extras"
            value={formatHours(hltbExtra)}
            color="from-amber-600/20 to-amber-800/10 border-amber-500/20 text-amber-300"
            iconColor="text-amber-400"
          />
          <HltbCard
            icon={<Trophy className="w-4 h-4" />}
            label="Completista"
            value={formatHours(hltbComplete)}
            color="from-emerald-600/20 to-emerald-800/10 border-emerald-500/20 text-emerald-300"
            iconColor="text-emerald-400"
          />
        </div>

        {/* Acciones */}
        <div className="flex items-center gap-2">
          {hltbId && (
            <a
              href={`https://howlongtobeat.com/game/${hltbId}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => playSound('select')}
              className="flex items-center gap-1.5 text-[11px] text-neutral-400 hover:text-indigo-300 transition"
            >
              <ExternalLink className="w-3 h-3" />
              Ver en HLTB
            </a>
          )}
          <button
            onClick={() => handleSearch(gameTitle)}
            className="flex items-center gap-1.5 text-[11px] text-neutral-400 hover:text-neutral-200 transition ml-auto"
          >
            <RefreshCw className="w-3 h-3" />
            Cambiar
          </button>
          <button
            onClick={handleClear}
            className="flex items-center gap-1.5 text-[11px] text-rose-400 hover:text-rose-300 transition"
          >
            <X className="w-3 h-3" />
            Quitar
          </button>
        </div>
      </div>
    );
  }

  /* ── Vista idle / buscando / edición manual ── */
  return (
    <div className="bg-[#12121a]/60 border border-white/[0.07] border-dashed rounded-2xl p-5 flex flex-col items-center justify-center gap-3 text-center min-h-[80px]">
      {phase === 'searching' ? (
        <>
          <Loader2 className="w-5 h-5 text-indigo-400 animate-spin" />
          <p className="text-xs text-neutral-400">Buscando «{searchTerm || gameTitle}» en HowLongToBeat…</p>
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
            Búsqueda personalizada en HowLongToBeat
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Escribe el nombre del juego..."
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
          <Clock className="w-6 h-6 text-neutral-600" />
          {error && <p className="text-xs text-rose-400 max-w-xs">{error}</p>}
          <p className="text-xs text-neutral-400 max-w-xs leading-relaxed">
            Sin datos de duración. Búscalos automáticamente o introduce un título a mano.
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

/* ── Sub-componentes ── */

function TimeTag({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color: string }) {
  return (
    <span className={`flex items-center gap-1 text-[10px] font-mono ${color}`}>
      {icon}
      <span className="text-neutral-500">{label}:</span>
      <span className="font-bold">{value}</span>
    </span>
  );
}

function HltbCard({
  icon, label, value, color, iconColor
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: string;
  iconColor: string;
}) {
  return (
    <div className={`bg-gradient-to-b ${color} border rounded-xl p-3.5 flex flex-col items-center gap-1.5 text-center`}>
      <span className={`${iconColor}`}>{icon}</span>
      <span className="text-[10px] font-black uppercase tracking-wider text-neutral-400">{label}</span>
      <span className="text-xl font-black text-white tabular-nums">{value}</span>
    </div>
  );
}

