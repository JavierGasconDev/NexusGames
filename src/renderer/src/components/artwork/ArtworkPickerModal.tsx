import React, { useState, useEffect } from 'react';
import {
  X,
  Search,
  Check,
  Loader2,
  Key,
  ExternalLink,
  Layers,
  Image as ImageIcon,
  Sparkles,
  Film,
  Trash2
} from 'lucide-react';
import { GameItem } from '../../../../preload/index.d';
import { useGameStore } from '../../stores/useGameStore';

interface ArtworkPickerModalProps {
  game: GameItem;
  isOpen: boolean;
  onClose: () => void;
}

type TabType = 'grids' | 'heroes' | 'logos' | 'icons';

export const ArtworkPickerModal: React.FC<ArtworkPickerModalProps> = ({ game, isOpen, onClose }) => {
  const { fetchGames, setSelectedGame } = useGameStore();

  const [activeTab, setActiveTab] = useState<TabType>('grids');
  const [searchTerm, setSearchTerm] = useState(game.title);
  const [candidateGames, setCandidateGames] = useState<any[]>([]);
  const [selectedSgdbGame, setSelectedSgdbGame] = useState<any | null>(null);

  const [assets, setAssets] = useState<{
    grids: any[];
    heroes: any[];
    logos: any[];
    icons: any[];
  }>({ grids: [], heroes: [], logos: [], icons: [] });

  const [isLoadingSearch, setIsLoadingSearch] = useState(false);
  const [isLoadingAssets, setIsLoadingAssets] = useState(false);
  const [applyingAssetId, setApplyingAssetId] = useState<number | null>(null);
  const [authRequired, setAuthRequired] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [isSavingKey, setIsSavingKey] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filtros internos para carátulas
  const [gridFilter, setGridFilter] = useState<'all' | 'animated' | 'static'>('all');

  useEffect(() => {
    if (isOpen) {
      setSearchTerm(game.title);
      setAuthRequired(false);
      setErrorMessage(null);
      // Verificar si hay API key guardada
      window.electronAPI.getSteamGridDbApiKey().then((key) => {
        if (!key) {
          setAuthRequired(true);
        } else {
          handleSearch(game.title);
        }
      });
    }
  }, [isOpen, game.id]);

  if (!isOpen) return null;

  const handleSearch = async (termToSearch: string) => {
    if (!termToSearch || !termToSearch.trim()) return;
    setIsLoadingSearch(true);
    setErrorMessage(null);
    setCandidateGames([]);
    setSelectedSgdbGame(null);
    setAssets({ grids: [], heroes: [], logos: [], icons: [] });

    try {
      const results = await window.electronAPI.searchSteamGridDb(termToSearch.trim());
      setCandidateGames(results);
      if (results.length > 0) {
        // Seleccionar automáticamente el primer resultado
        handleSelectSgdbGame(results[0]);
      } else {
        setErrorMessage('No se encontró ningún juego con ese nombre en SteamGridDB.');
      }
    } catch (err: any) {
      if (err.message?.includes('AUTH_REQUIRED') || err.message?.includes('401')) {
        setAuthRequired(true);
      } else {
        setErrorMessage('Error al conectar con SteamGridDB: ' + err.message);
      }
    } finally {
      setIsLoadingSearch(false);
    }
  };

  const handleSelectSgdbGame = async (sgdbGame: any) => {
    setSelectedSgdbGame(sgdbGame);
    setIsLoadingAssets(true);
    setErrorMessage(null);
    try {
      const data = await window.electronAPI.getSteamGridDbAssets(sgdbGame.id);
      setAssets(data);
    } catch (err: any) {
      if (err.message?.includes('AUTH_REQUIRED') || err.message?.includes('401')) {
        setAuthRequired(true);
      } else {
        setErrorMessage('Error al obtener recursos del juego: ' + err.message);
      }
    } finally {
      setIsLoadingAssets(false);
    }
  };

  const handleSaveApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKeyInput.trim()) return;
    setIsSavingKey(true);
    try {
      await window.electronAPI.setSteamGridDbApiKey(apiKeyInput.trim());
      setAuthRequired(false);
      handleSearch(searchTerm || game.title);
    } catch (err: any) {
      setErrorMessage('Error guardando la clave API: ' + err.message);
    } finally {
      setIsSavingKey(false);
    }
  };

  const handleApplyAsset = async (item: any, type: 'cover' | 'hero' | 'logo' | 'icon') => {
    setApplyingAssetId(item.id);
    try {
      await window.electronAPI.applySteamGridDbAsset({
        gameId: game.id,
        assetType: type,
        imageUrl: item.url
      });

      // Recargar juegos y juego seleccionado en el store
      await fetchGames();
      const updated = await window.electronAPI.getGameById(game.id);
      if (updated) {
        setSelectedGame(updated);
      }
    } catch (err: any) {
      setErrorMessage(`Error aplicando el recurso: ${err.message}`);
    } finally {
      setApplyingAssetId(null);
    }
  };

  const handleRemoveAsset = async (type: 'cover' | 'hero' | 'logo' | 'icon') => {
    try {
      await window.electronAPI.removeGameAsset({ gameId: game.id, assetType: type });
      await fetchGames();
      const updated = await window.electronAPI.getGameById(game.id);
      if (updated) {
        setSelectedGame(updated);
      }
    } catch (err: any) {
      setErrorMessage(`Error al eliminar recurso: ${err.message}`);
    }
  };

  // Filtrado de carátulas
  const filteredGrids = assets.grids.filter((g) => {
    const isAnimated = g.mime === 'image/webp' || (g.types && g.types.includes('animated'));
    if (gridFilter === 'animated') return isAnimated;
    if (gridFilter === 'static') return !isAnimated;
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-[#12121a] border border-neutral-800 rounded-3xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-fade-in">
        {/* Modal Header */}
        <div className="flex justify-between items-center p-6 border-b border-neutral-800/80 bg-[#161624]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                Galería de Arte SteamGridDB
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-indigo-600/30 text-indigo-300 border border-indigo-500/40">
                  AAA
                </span>
              </h2>
              <p className="text-xs text-neutral-400 mt-0.5">
                Carátulas verticales, banners hero 16:9 y logos oficiales transparentes para{' '}
                <strong className="text-neutral-200">{game.title}</strong>
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-neutral-400 hover:text-white rounded-xl hover:bg-neutral-800 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Banner de Autenticación si falta la API Key */}
        {authRequired && (
          <div className="p-5 bg-gradient-to-r from-indigo-950/70 via-[#18182a] to-indigo-950/70 border-b border-indigo-500/30 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Key className="w-5 h-5 text-indigo-400 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-white">Se requiere una clave API gratuita de SteamGridDB</h4>
                <p className="text-[11px] text-neutral-400 mt-0.5 max-w-xl">
                  Para buscar y descargar carátulas en alta resolución, SteamGridDB requiere una clave de acceso personal.
                  Es 100% gratuita y se genera en 1 minuto iniciando sesión con tu cuenta de Steam.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <button
                type="button"
                onClick={() => window.open('https://www.steamgriddb.com/profile/preferences/api', '_blank')}
                className="flex items-center gap-1.5 px-3 py-2 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold rounded-xl border border-neutral-700 transition"
              >
                <ExternalLink className="w-3.5 h-3.5 text-indigo-400" />
                Obtener Clave
              </button>

              <form onSubmit={handleSaveApiKey} className="flex gap-2 flex-1 md:flex-initial">
                <input
                  type="password"
                  placeholder="Pegar API Key aquí..."
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  className="bg-[#12121a] border border-indigo-500/50 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-400 w-48"
                />
                <button
                  type="submit"
                  disabled={isSavingKey || !apiKeyInput.trim()}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-3 py-2 rounded-xl text-xs flex items-center gap-1 transition disabled:opacity-50"
                >
                  {isSavingKey ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Guardar'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Barra de Búsqueda y Selección de Juego en SteamGridDB */}
        <div className="p-4 border-b border-neutral-800/80 bg-[#0e0e16] flex flex-col md:flex-row gap-3 items-center justify-between">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSearch(searchTerm);
            }}
            className="flex-1 w-full flex gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar juego en SteamGridDB..."
                className="w-full bg-[#181826] border border-neutral-700/80 rounded-xl pl-9 pr-4 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <button
              type="submit"
              disabled={isLoadingSearch}
              className="bg-neutral-800 hover:bg-neutral-700 text-white font-semibold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition disabled:opacity-50"
            >
              {isLoadingSearch ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Buscar'}
            </button>
          </form>

          {/* Candidatos si hay varios resultados */}
          {candidateGames.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto max-w-md pb-1 md:pb-0">
              <span className="text-[10px] font-bold uppercase text-neutral-500 whitespace-nowrap">Coincidencias:</span>
              {candidateGames.slice(0, 4).map((cand) => (
                <button
                  key={cand.id}
                  onClick={() => handleSelectSgdbGame(cand)}
                  className={`text-[11px] px-2.5 py-1 rounded-lg border transition whitespace-nowrap ${
                    selectedSgdbGame?.id === cand.id
                      ? 'bg-indigo-600 text-white border-indigo-500 font-bold'
                      : 'bg-[#181826] text-neutral-400 border-neutral-800 hover:text-white'
                  }`}
                >
                  {cand.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Pestañas de Recursos Visuales */}
        <div className="flex border-b border-neutral-800/80 bg-[#141422] px-6">
          <button
            onClick={() => setActiveTab('grids')}
            className={`py-3.5 px-4 text-xs font-bold uppercase tracking-wider transition border-b-2 flex items-center gap-2 ${
              activeTab === 'grids'
                ? 'text-indigo-400 border-indigo-500 bg-[#181828]'
                : 'text-neutral-400 border-transparent hover:text-neutral-200'
            }`}
          >
            <ImageIcon className="w-4 h-4" />
            Carátulas Verticales ({assets.grids.length})
          </button>

          <button
            onClick={() => setActiveTab('heroes')}
            className={`py-3.5 px-4 text-xs font-bold uppercase tracking-wider transition border-b-2 flex items-center gap-2 ${
              activeTab === 'heroes'
                ? 'text-indigo-400 border-indigo-500 bg-[#181828]'
                : 'text-neutral-400 border-transparent hover:text-neutral-200'
            }`}
          >
            <Layers className="w-4 h-4" />
            Fondos Hero 16:9 ({assets.heroes.length})
          </button>

          <button
            onClick={() => setActiveTab('logos')}
            className={`py-3.5 px-4 text-xs font-bold uppercase tracking-wider transition border-b-2 flex items-center gap-2 ${
              activeTab === 'logos'
                ? 'text-indigo-400 border-indigo-500 bg-[#181828]'
                : 'text-neutral-400 border-transparent hover:text-neutral-200'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Logos ClearArt ({assets.logos.length})
          </button>

          <button
            onClick={() => setActiveTab('icons')}
            className={`py-3.5 px-4 text-xs font-bold uppercase tracking-wider transition border-b-2 flex items-center gap-2 ${
              activeTab === 'icons'
                ? 'text-indigo-400 border-indigo-500 bg-[#181828]'
                : 'text-neutral-400 border-transparent hover:text-neutral-200'
            }`}
          >
            Iconos ({assets.icons.length})
          </button>
        </div>

        {/* Mensajes de error / advertencia */}
        {errorMessage && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs">
            {errorMessage}
          </div>
        )}

        {/* Filtros específicos para carátulas */}
        {activeTab === 'grids' && assets.grids.length > 0 && (
          <div className="px-6 py-2.5 bg-[#0e0e18] border-b border-neutral-800/60 flex items-center gap-2">
            <span className="text-[11px] font-bold text-neutral-400 mr-2">Filtrar carátulas:</span>
            <button
              onClick={() => setGridFilter('all')}
              className={`text-xs px-2.5 py-1 rounded-md transition ${
                gridFilter === 'all' ? 'bg-indigo-600 text-white font-bold' : 'text-neutral-400 hover:text-white'
              }`}
            >
              Todas ({assets.grids.length})
            </button>
            <button
              onClick={() => setGridFilter('static')}
              className={`text-xs px-2.5 py-1 rounded-md transition ${
                gridFilter === 'static' ? 'bg-indigo-600 text-white font-bold' : 'text-neutral-400 hover:text-white'
              }`}
            >
              Estáticas
            </button>
            <button
              onClick={() => setGridFilter('animated')}
              className={`text-xs px-2.5 py-1 rounded-md transition flex items-center gap-1 ${
                gridFilter === 'animated' ? 'bg-indigo-600 text-white font-bold' : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Film className="w-3 h-3 text-amber-400" />
              Animadas (WebP)
            </button>
          </div>
        )}

        {/* Contenido / Cuadrícula de Selección */}
        <div className="p-6 overflow-y-auto flex-1">
          {isLoadingAssets ? (
            <div className="flex flex-col items-center justify-center py-20 text-neutral-400">
              <Loader2 className="w-10 h-10 animate-spin text-indigo-500 mb-3" />
              <p className="text-sm font-semibold">Cargando catálogo visual de alta resolución...</p>
            </div>
          ) : (
            <>
              {/* TAB: CARÁTULAS VERTICALES */}
              {activeTab === 'grids' && (
                <div>
                  {filteredGrids.length === 0 ? (
                    <div className="text-center py-16 text-neutral-500 text-sm">
                      No se encontraron carátulas para los filtros seleccionados.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                      {filteredGrids.map((item) => {
                        const isApplying = applyingAssetId === item.id;
                        const isAnimated = item.mime === 'image/webp';

                        return (
                          <div
                            key={item.id}
                            className="group relative bg-[#181826] rounded-2xl overflow-hidden border border-neutral-800 hover:border-indigo-500/60 transition shadow-lg flex flex-col"
                          >
                            <div className="relative aspect-[2/3] bg-neutral-900 overflow-hidden">
                              <img
                                src={item.thumb || item.url}
                                alt="Carátula"
                                loading="lazy"
                                className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                              />

                              {isAnimated && (
                                <span className="absolute top-2 left-2 bg-amber-500/90 text-black text-[9px] font-black uppercase px-1.5 py-0.5 rounded shadow flex items-center gap-1">
                                  <Film className="w-2.5 h-2.5" />
                                  Animada
                                </span>
                              )}

                              <div className="absolute top-2 right-2 bg-black/70 backdrop-blur text-neutral-300 text-[10px] font-mono px-1.5 py-0.5 rounded">
                                {item.width}x{item.height}
                              </div>

                              {/* Overlay con acción */}
                              <div className="absolute inset-0 bg-black/75 opacity-0 group-hover:opacity-100 transition flex flex-col items-center justify-center p-3 text-center">
                                <span className="text-[11px] text-neutral-400 mb-2 truncate max-w-full">
                                  Por {item.author?.name || 'Comunidad'}
                                </span>
                                <button
                                  onClick={() => handleApplyAsset(item, 'cover')}
                                  disabled={isApplying}
                                  className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-600/40 transition disabled:opacity-50"
                                >
                                  {isApplying ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <>
                                      <Check className="w-3.5 h-3.5" />
                                      Aplicar Carátula
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB: HERO BANNERS 16:9 */}
              {activeTab === 'heroes' && (
                <div>
                  <div className="flex justify-between items-center mb-4">
                    <p className="text-xs text-neutral-400">
                      Los fondos se muestran como imagen panorámica de cabecera en la vista de detalle.
                    </p>
                    {game.hero_path && (
                      <button
                        onClick={() => handleRemoveAsset('hero')}
                        className="text-xs text-rose-400 hover:text-rose-300 flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-950/40 border border-rose-800/50"
                      >
                        <Trash2 className="w-3 h-3" />
                        Quitar Fondo Actual
                      </button>
                    )}
                  </div>

                  {assets.heroes.length === 0 ? (
                    <div className="text-center py-16 text-neutral-500 text-sm">
                      No se encontraron fondos panorámicos para este juego.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      {assets.heroes.map((item) => {
                        const isApplying = applyingAssetId === item.id;

                        return (
                          <div
                            key={item.id}
                            className="group relative bg-[#181826] rounded-2xl overflow-hidden border border-neutral-800 hover:border-indigo-500/60 transition shadow-lg flex flex-col"
                          >
                            <div className="relative aspect-[16/9] bg-neutral-900 overflow-hidden">
                              <img
                                src={item.thumb || item.url}
                                alt="Fondo Hero"
                                loading="lazy"
                                className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                              />

                              <div className="absolute top-2 right-2 bg-black/70 backdrop-blur text-neutral-300 text-[10px] font-mono px-1.5 py-0.5 rounded">
                                {item.width}x{item.height}
                              </div>

                              <div className="absolute inset-0 bg-black/75 opacity-0 group-hover:opacity-100 transition flex flex-col items-center justify-center p-4 text-center">
                                <span className="text-xs text-neutral-300 mb-2 truncate max-w-full">
                                  Por {item.author?.name || 'Comunidad'}
                                </span>
                                <button
                                  onClick={() => handleApplyAsset(item, 'hero')}
                                  disabled={isApplying}
                                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 px-4 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-600/40 transition disabled:opacity-50"
                                >
                                  {isApplying ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <>
                                      <Check className="w-3.5 h-3.5" />
                                      Aplicar como Fondo Hero
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB: LOGOS TRANSPARENTES CLEARART */}
              {activeTab === 'logos' && (
                <div>
                  <div className="flex justify-between items-center mb-4">
                    <p className="text-xs text-neutral-400">
                      Los logos con fondo transparente flotan con elegancia sobre el banner de cabecera como en PS5.
                    </p>
                    {game.logo_path && (
                      <button
                        onClick={() => handleRemoveAsset('logo')}
                        className="text-xs text-rose-400 hover:text-rose-300 flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-950/40 border border-rose-800/50"
                      >
                        <Trash2 className="w-3 h-3" />
                        Quitar Logo Actual
                      </button>
                    )}
                  </div>

                  {assets.logos.length === 0 ? (
                    <div className="text-center py-16 text-neutral-500 text-sm">
                      No se encontraron logos transparentes para este juego.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                      {assets.logos.map((item) => {
                        const isApplying = applyingAssetId === item.id;

                        return (
                          <div
                            key={item.id}
                            className="group relative bg-[#181826] rounded-2xl overflow-hidden border border-neutral-800 hover:border-indigo-500/60 transition shadow-lg flex flex-col"
                          >
                            {/* Cuadrícula estilo tablero para resaltar la transparencia */}
                            <div className="relative aspect-[16/9] bg-[#111119] flex items-center justify-center p-4 overflow-hidden">
                              <img
                                src={item.thumb || item.url}
                                alt="Logo"
                                loading="lazy"
                                className="max-h-full max-w-full object-contain filter drop-shadow group-hover:scale-105 transition duration-300"
                              />

                              <div className="absolute top-2 right-2 bg-black/70 backdrop-blur text-neutral-300 text-[10px] font-mono px-1.5 py-0.5 rounded">
                                PNG
                              </div>

                              <div className="absolute inset-0 bg-black/80 opacity-0 group-hover:opacity-100 transition flex flex-col items-center justify-center p-3 text-center">
                                <span className="text-[11px] text-neutral-400 mb-2 truncate max-w-full">
                                  Por {item.author?.name || 'Comunidad'}
                                </span>
                                <button
                                  onClick={() => handleApplyAsset(item, 'logo')}
                                  disabled={isApplying}
                                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-600/40 transition disabled:opacity-50"
                                >
                                  {isApplying ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <>
                                      <Check className="w-3.5 h-3.5" />
                                      Aplicar como Logo
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB: ICONOS */}
              {activeTab === 'icons' && (
                <div>
                  {assets.icons.length === 0 ? (
                    <div className="text-center py-16 text-neutral-500 text-sm">
                      No se encontraron iconos para este juego.
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-4">
                      {assets.icons.map((item) => {
                        const isApplying = applyingAssetId === item.id;

                        return (
                          <div
                            key={item.id}
                            className="group relative bg-[#181826] rounded-2xl overflow-hidden border border-neutral-800 hover:border-indigo-500/60 transition shadow-lg flex flex-col items-center justify-center p-3"
                          >
                            <div className="w-16 h-16 relative flex items-center justify-center mb-2">
                              <img
                                src={item.thumb || item.url}
                                alt="Icono"
                                loading="lazy"
                                className="max-w-full max-h-full object-contain"
                              />
                            </div>
                            <button
                              onClick={() => handleApplyAsset(item, 'icon')}
                              disabled={isApplying}
                              className="w-full bg-neutral-800 hover:bg-indigo-600 text-neutral-200 hover:text-white font-bold py-1.5 px-2 rounded-lg text-[11px] flex items-center justify-center gap-1 transition disabled:opacity-50"
                            >
                              {isApplying ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Aplicar'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

