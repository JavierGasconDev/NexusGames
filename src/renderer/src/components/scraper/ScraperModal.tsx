import React, { useState } from 'react';
import { Search, Download, X, Star, Calendar, AlertCircle } from 'lucide-react';

interface ScraperModalProps {
  gameId: string;
  currentTitle: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const ScraperModal: React.FC<ScraperModalProps> = ({
  gameId,
  currentTitle,
  isOpen,
  onClose,
  onSuccess
}) => {
  const [searchTerm, setSearchTerm] = useState(currentTitle);
  const [results, setResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;

    setIsSearching(true);
    setErrorMsg(null);
    try {
      const data = await window.electronAPI.searchMetadata(searchTerm);
      setResults(data);
      if (data.length === 0) {
        setErrorMsg('No se encontraron resultados o no hay conexión a internet.');
      }
    } catch (err: any) {
      setErrorMsg(`Error buscando metadatos: ${err.message}`);
    } finally {
      setIsSearching(false);
    }
  };

  const handleApplyMetadata = async (item: any) => {
    setIsSyncing(true);
    setErrorMsg(null);
    try {
      if (item.source === 'wiki' || item.source === 'igdb' || typeof item.id === 'string') {
        await window.electronAPI.applyCustomMetadata({
          gameId,
          description: item.description,
          releaseDate: item.released,
          rating: item.rating,
          coverImageUrl: item.cover_image
        });
      } else {
        await window.electronAPI.syncMetadata(gameId, item.id);
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMsg(`Error al descargar y sincronizar: ${err.message}`);
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#12121a] border border-neutral-800 rounded-3xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b border-neutral-800/80 bg-[#161624]">
          <div>
            <h2 className="text-lg font-bold text-white">Descargar Carátula y Metadatos</h2>
            <p className="text-xs text-neutral-400 mt-0.5">Sincroniza información oficial y sinopsis para guardar offline</p>
          </div>
          <button onClick={onClose} className="text-neutral-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Buscador */}
        <form onSubmit={handleSearch} className="p-6 border-b border-neutral-800/80 bg-[#0e0e16] flex gap-3">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Título oficial del videojuego..."
            className="flex-1 bg-[#181826] border border-neutral-700/80 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            disabled={isSearching}
            className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold px-6 py-2.5 rounded-xl text-sm flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition"
          >
            <Search className="w-4 h-4" />
            {isSearching ? 'Buscando...' : 'Buscar'}
          </button>
        </form>

        {/* Mensaje de Error */}
        {errorMsg && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-amber-950/40 border border-amber-700/40 text-amber-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Lista de Resultados */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {results.length === 0 && !isSearching && !errorMsg && (
            <p className="text-center text-xs text-neutral-500 py-12">
              Introduce el nombre del videojuego y pulsa "Buscar" para obtener portadas y datos.
            </p>
          )}

          {results.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-4 bg-[#181826] border border-neutral-800/80 p-3 rounded-2xl hover:border-neutral-700 transition"
            >
              <div className="w-16 h-20 rounded-xl bg-neutral-800 overflow-hidden flex-shrink-0">
                {item.cover_image || item.background_image ? (
                  <img
                    src={item.cover_image || item.background_image}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[10px] text-neutral-600">
                    Sin foto
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-bold text-white truncate">{item.name}</h4>
                <div className="flex items-center gap-4 mt-1.5 text-xs text-neutral-400">
                  {item.released && (
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-neutral-400" />
                      {item.released}
                    </span>
                  )}
                  {item.rating > 0 && (
                    <span className="flex items-center gap-1 text-amber-400 font-semibold">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      {item.rating.toFixed(1)} / 5
                    </span>
                  )}
                </div>
              </div>

              <button
                onClick={() => handleApplyMetadata(item)}
                disabled={isSyncing}
                className="bg-indigo-600/90 hover:bg-indigo-600 active:scale-95 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shadow-md shadow-indigo-600/20 transition flex-shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                {isSyncing ? 'Guardando...' : 'Aplicar'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

