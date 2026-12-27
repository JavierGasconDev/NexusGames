import React, { useState, useEffect } from 'react';
import {
  Gamepad2,
  Disc,
  Cpu,
  Clock,
  Sparkles,
  Layers,
  ChevronRight,
  Tv,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Info,
  Trophy,
  Bookmark,
  Star
} from 'lucide-react';
import { useGameStore } from '../../stores/useGameStore';
import { getCoverUrl } from '../../utils/media';
import { playSound } from '../../utils/sounds';
import { CollectionTierListModal } from '../detail/CollectionTierListModal';

interface PlatformHeaderProps {
  onOpenEmulator?: (platformId: string) => void;
}

interface PlatformPreset {
  name: string;
  shortName: string;
  manufacturer: string;
  year: string;
  generation: string;
  specs: string;
  tagline: string;
  accentGradient: string;
  borderColor: string;
  glowColor: string;
  badgeColor: string;
  textColor: string;
  defaultEmuName: string;
}

const PLATFORM_PRESETS: Record<string, PlatformPreset> = {
  all: {
    name: 'Todos los Juegos',
    shortName: 'Biblioteca',
    manufacturer: 'Colección Global',
    year: 'Todas las generaciones',
    generation: 'Ecosistema Unificado',
    specs: 'Juegos Nativos de PC, Emuladores de Consola y Plataformas Digitales',
    tagline: 'Explora y disfruta de todos tus títulos favoritos organizados en una única biblioteca de alta fidelidad.',
    accentGradient: 'from-indigo-950/60 via-[#111122] to-[#0a0a14]',
    borderColor: 'border-indigo-500/25',
    glowColor: 'rgba(99, 102, 241, 0.25)',
    badgeColor: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    textColor: 'text-indigo-400',
    defaultEmuName: 'Nativo / Varios'
  },
  ps1: {
    name: 'PlayStation',
    shortName: 'PS one',
    manufacturer: 'Sony Computer Entertainment',
    year: '1994',
    generation: '5ª Generación (32-bit)',
    specs: 'CPU MIPS R3000A 33.8 MHz • GPU 3D 180k polígonos • Formato CD-ROM 660 MB',
    tagline: 'La revolución que popularizó los polígonos 3D y el formato CD-ROM, marcando un antes y un después en la historia del entretenimiento interactivo.',
    accentGradient: 'from-teal-950/60 via-[#0d181e] to-[#0a0a14]',
    borderColor: 'border-teal-500/30',
    glowColor: 'rgba(20, 184, 166, 0.28)',
    badgeColor: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
    textColor: 'text-teal-400',
    defaultEmuName: 'DuckStation / RetroArch'
  },
  ps2: {
    name: 'PlayStation 2',
    shortName: 'PS2',
    manufacturer: 'Sony Computer Entertainment',
    year: '2000',
    generation: '6ª Generación (128-bit)',
    specs: 'Emotion Engine 294.9 MHz • Graphics Synthesizer • Formato DVD-ROM • 155M+ vendidas',
    tagline: 'La consola doméstica más vendida de la historia. Potenciada por el legendario Emotion Engine y un catálogo inagotable de obras maestras.',
    accentGradient: 'from-blue-950/60 via-[#0b162e] to-[#0a0a14]',
    borderColor: 'border-blue-500/35',
    glowColor: 'rgba(37, 99, 235, 0.32)',
    badgeColor: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    textColor: 'text-blue-400',
    defaultEmuName: 'PCSX2'
  },
  ps3: {
    name: 'PlayStation 3',
    shortName: 'PS3',
    manufacturer: 'Sony Computer Entertainment',
    year: '2006',
    generation: '7ª Generación (HD)',
    specs: 'Cell Broadband Engine 3.2 GHz • RSX Reality Synthesizer • Blu-ray Disc 25/50 GB',
    tagline: 'Pionera en gráficos de alta definición 1080p, discos Blu-ray y mundos abiertos cinemáticos de proporciones épicas.',
    accentGradient: 'from-rose-950/60 via-[#1c0f1a] to-[#0a0a14]',
    borderColor: 'border-rose-500/30',
    glowColor: 'rgba(244, 63, 94, 0.25)',
    badgeColor: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    textColor: 'text-rose-400',
    defaultEmuName: 'RPCS3'
  },
  psp: {
    name: 'PlayStation Portable',
    shortName: 'PSP',
    manufacturer: 'Sony Computer Entertainment',
    year: '2004',
    generation: '7ª Generación Portátil',
    specs: 'MIPS R4000 333 MHz • Pantalla 4.3" TFT 16:9 • Formato UMD (Universal Media Disc)',
    tagline: 'Potencia gráfica de nivel consola doméstica en tus manos con una deslumbrante pantalla panorámica y sonido estéreo.',
    accentGradient: 'from-sky-950/60 via-[#0c1c2a] to-[#0a0a14]',
    borderColor: 'border-sky-500/30',
    glowColor: 'rgba(14, 165, 233, 0.28)',
    badgeColor: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    textColor: 'text-sky-400',
    defaultEmuName: 'PPSSPP'
  },
  gamecube_wii: {
    name: 'Nintendo GameCube / Wii',
    shortName: 'GC & Wii',
    manufacturer: 'Nintendo Co., Ltd.',
    year: '2001 - 2006',
    generation: '6ª y 7ª Generación Nintendo',
    specs: 'PowerPC Gekko / Broadway • GPU Flipper / Hollywood • MiniDVD & Wii Optical Disc',
    tagline: 'La exquisitez gráfica de los mini-discos de GameCube unida a la revolución interactiva del Wiimote que cautivó al planeta.',
    accentGradient: 'from-purple-950/60 via-[#190f2b] to-[#0a0a14]',
    borderColor: 'border-purple-500/35',
    glowColor: 'rgba(168, 85, 247, 0.32)',
    badgeColor: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
    textColor: 'text-purple-400',
    defaultEmuName: 'Dolphin'
  },
  switch: {
    name: 'Nintendo Switch',
    shortName: 'Switch',
    manufacturer: 'Nintendo Co., Ltd.',
    year: '2017',
    generation: '8ª Generación Híbrida',
    specs: 'Nvidia Tegra X1 Custom • Pantalla Capacitiva • Mandos Joy-Con desacoplables con HD Rumble',
    tagline: 'La cumbre de la versatilidad: juega en la televisión de tu salón o continúa tu aventura en cualquier lugar sin interrupciones.',
    accentGradient: 'from-red-950/60 via-[#260e16] to-[#0a0a14]',
    borderColor: 'border-red-500/35',
    glowColor: 'rgba(239, 68, 68, 0.32)',
    badgeColor: 'bg-red-500/15 text-red-300 border-red-500/30',
    textColor: 'text-red-400',
    defaultEmuName: 'Ryujinx / Yuzu'
  },
  n64: {
    name: 'Nintendo 64',
    shortName: 'N64',
    manufacturer: 'Nintendo Co., Ltd.',
    year: '1996',
    generation: '5ª Generación (64-bit)',
    specs: 'NEC VR4300 93.75 MHz • SGI Reality Coprocessor • Cartuchos ROM sin tiempos de carga',
    tagline: 'El nacimiento de los mundos 3D fluidos, el stick analógico de 360 grados y las noches eternas de cuatro jugadores en pantalla partida.',
    accentGradient: 'from-emerald-950/60 via-[#0c1f17] to-[#0a0a14]',
    borderColor: 'border-emerald-500/30',
    glowColor: 'rgba(16, 185, 129, 0.28)',
    badgeColor: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    textColor: 'text-emerald-400',
    defaultEmuName: 'Simple64 / RetroArch'
  },
  snes: {
    name: 'Super Nintendo',
    shortName: 'Super Famicom / SNES',
    manufacturer: 'Nintendo Co., Ltd.',
    year: '1990',
    generation: '4ª Generación (16-bit)',
    specs: 'Ricoh 5A22 16-bit • Modo 7 con Escalado y Rotación Hardware • Chip de Audio Sony SPC700',
    tagline: 'El culmen artístico del pixel art bidimensional en 16 bits con bandas sonoras magistrales que definieron géneros enteros.',
    accentGradient: 'from-violet-950/60 via-[#180f29] to-[#0a0a14]',
    borderColor: 'border-violet-500/30',
    glowColor: 'rgba(139, 92, 246, 0.28)',
    badgeColor: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
    textColor: 'text-violet-400',
    defaultEmuName: 'Snes9x / Mesen'
  },
  gba: {
    name: 'Game Boy Advance',
    shortName: 'GBA',
    manufacturer: 'Nintendo Co., Ltd.',
    year: '2001',
    generation: '6ª Generación Portátil',
    specs: 'ARM7TDMI 32-bit 16.78 MHz • Paleta de 32.768 Colores • Cartuchos ROM de respuesta instantánea',
    tagline: 'Toda la magia y riqueza visual de los 32 bits en la palma de tu mano con un catálogo legendario de aventuras y rol.',
    accentGradient: 'from-indigo-950/60 via-[#13102d] to-[#0a0a14]',
    borderColor: 'border-indigo-500/30',
    glowColor: 'rgba(99, 102, 241, 0.28)',
    badgeColor: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    textColor: 'text-indigo-400',
    defaultEmuName: 'mGBA'
  },
  nds: {
    name: 'Nintendo DS',
    shortName: 'Nintendo DS',
    manufacturer: 'Nintendo Co., Ltd.',
    year: '2004',
    generation: '7ª Generación Portátil',
    specs: 'Dual ARM (ARM9 + ARM7) • Pantalla Táctil Inferior • Conexión Wi-Fi y Micrófono Integrado',
    tagline: 'Innovación interactiva absoluta con doble pantalla y precisión táctil. La consola portátil más vendida del mundo.',
    accentGradient: 'from-cyan-950/60 via-[#0c1f28] to-[#0a0a14]',
    borderColor: 'border-cyan-500/30',
    glowColor: 'rgba(6, 182, 212, 0.28)',
    badgeColor: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    textColor: 'text-cyan-400',
    defaultEmuName: 'MelonDS'
  },
  '3ds': {
    name: 'Nintendo 3DS',
    shortName: '3DS',
    manufacturer: 'Nintendo Co., Ltd.',
    year: '2011',
    generation: '8ª Generación Portátil',
    specs: 'Dual-Core ARM11 • GPU PICA200 • Pantalla 3D Autostereoscópica sin gafas y Circle Pad',
    tagline: 'Gráficos tridimensionales sin necesidad de gafas especiales, sensor de giro y un catálogo legendario de aventuras.',
    accentGradient: 'from-red-950/60 via-[#1f0f18] to-[#0a0a14]',
    borderColor: 'border-red-500/30',
    glowColor: 'rgba(239, 68, 68, 0.28)',
    badgeColor: 'bg-red-500/15 text-red-300 border-red-500/30',
    textColor: 'text-red-400',
    defaultEmuName: 'Citra / Lime3DS / Azahar'
  },
  wiiu: {
    name: 'Wii U',
    shortName: 'Wii U',
    manufacturer: 'Nintendo Co., Ltd.',
    year: '2012',
    generation: '8ª Generación Nintendo',
    specs: 'IBM PowerPC Espresso Tri-Core • AMD Radeon Latte • Wii U GamePad con pantalla táctil integrada',
    tagline: 'Pionera en juego asimétrico en alta definición gracias al revolucionario GamePad con segunda pantalla táctil.',
    accentGradient: 'from-sky-950/60 via-[#0c1f30] to-[#0a0a14]',
    borderColor: 'border-sky-500/30',
    glowColor: 'rgba(14, 165, 233, 0.32)',
    badgeColor: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    textColor: 'text-sky-400',
    defaultEmuName: 'Cemu'
  },
  pc: {
    name: 'PC (Nativo & Ports)',
    shortName: 'Windows PC',
    manufacturer: 'Microsoft / Open Architecture',
    year: 'Plataforma Abierta',
    generation: 'Rendimiento Ilimitado',
    specs: 'Arquitectura x86-64 • DirectX 12 / Vulkan • Soporte para 144Hz+, Resoluciones Ultrawide y Mods',
    tagline: 'Ejecución directa de binarios nativos .exe, decompilaciones de nueva generación y títulos independientes sin intermediarios.',
    accentGradient: 'from-blue-950/60 via-[#0c1626] to-[#0a0a14]',
    borderColor: 'border-blue-500/30',
    glowColor: 'rgba(59, 130, 246, 0.28)',
    badgeColor: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    textColor: 'text-blue-400',
    defaultEmuName: 'Ejecución Directa'
  },
  pc_steam: {
    name: 'PC (Steam)',
    shortName: 'Steam Client',
    manufacturer: 'Valve Corporation',
    year: '2003',
    generation: 'Ecosistema Valve',
    specs: 'Steam Engine • Cloud Saves • Steam Input • Logros y Sincronización Automática',
    tagline: 'La plataforma digital insignia de videojuegos de PC conectada de forma nativa a tu catálogo personal de Nexus.',
    accentGradient: 'from-slate-900/60 via-[#0f172a] to-[#0a0a14]',
    borderColor: 'border-sky-500/30',
    glowColor: 'rgba(56, 189, 248, 0.28)',
    badgeColor: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    textColor: 'text-sky-400',
    defaultEmuName: 'Steam Client'
  }
};

export const PlatformHeader: React.FC<PlatformHeaderProps> = ({ onOpenEmulator }) => {
  const {
    selectedPlatform,
    selectedCollection,
    collections,
    platforms,
    filteredGames,
    onlyFavorites,
    fetchPlatforms
  } = useGameStore();
  const [downloadingImage, setDownloadingImage] = useState(false);
  const [isTierListModalOpen, setIsTierListModalOpen] = useState(false);

  const currentPlatformObj = platforms.find((p) => p.id === selectedPlatform);
  const currentCollectionObj = collections.find((c) => c.id === selectedCollection);

  const isCollection = Boolean(selectedCollection && currentCollectionObj);

  let preset: PlatformPreset;

  if (onlyFavorites) {
    preset = {
      name: 'Juegos Favoritos',
      shortName: 'Favoritos',
      manufacturer: 'Colección Personal',
      year: 'Destacados',
      generation: 'Tus Imprescindibles',
      specs: `${filteredGames.length} juegos marcados como favoritos`,
      tagline:
        'Acceso directo a tus títulos predilectos de cualquier plataforma para que nunca pierdas el ritmo.',
      accentGradient: 'from-amber-950/70 via-[#1c160a] to-[#0a0a14]',
      borderColor: 'border-amber-500/35',
      glowColor: 'rgba(245, 158, 11, 0.28)',
      badgeColor: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
      textColor: 'text-amber-400',
      defaultEmuName: 'Multi-sistema'
    };
  } else if (isCollection && currentCollectionObj) {
    preset = {
      name: currentCollectionObj.name,
      shortName: 'Saga / Colección',
      manufacturer: 'Sagas y Franquicias',
      year: 'Multi-plataforma',
      generation: 'Ecosistema Unificado',
      specs: `${filteredGames.length} títulos agrupados en esta saga`,
      tagline:
        currentCollectionObj.description ||
        `Colección personalizada que reúne los títulos de ${currentCollectionObj.name} a través de diferentes plataformas y consolas.`,
      accentGradient: 'from-purple-950/70 via-[#19102c] to-[#0a0a14]',
      borderColor: 'border-purple-500/35',
      glowColor: 'rgba(168, 85, 247, 0.32)',
      badgeColor: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
      textColor: 'text-purple-400',
      defaultEmuName: 'Multi-sistema'
    };
  } else {
    preset = PLATFORM_PRESETS[selectedPlatform] || (selectedPlatform === 'n3ds' ? PLATFORM_PRESETS['3ds'] : undefined) || {
      name: currentPlatformObj?.name || 'Consola',
      shortName: currentPlatformObj?.name || 'Juegos',
      manufacturer: currentPlatformObj?.manufacturer || 'Videojuegos',
      year: 'Generación Retro',
      generation: 'Consola Clásica',
      specs: 'Hardware de entretenimiento interactivo',
      tagline: 'Catálogo de juegos y emuladores listos para jugar.',
      accentGradient: 'from-indigo-950/60 via-[#111122] to-[#0a0a14]',
      borderColor: 'border-indigo-500/25',
      glowColor: 'rgba(99, 102, 241, 0.25)',
      badgeColor: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
      textColor: 'text-indigo-400',
      defaultEmuName: 'Configurable'
    };
  }

  // Resolver la URL de la imagen de hardware de la consola (solo si NO es una colección)
  const rawImagePath = !isCollection ? currentPlatformObj?.console_image_path : undefined;
  const consoleImageUrl = rawImagePath ? getCoverUrl(rawImagePath) : '';

  // Si no tiene imagen local pero es una consola conocida, descargarla automáticamente en segundo plano
  useEffect(() => {
    if (!isCollection && selectedPlatform !== 'all' && !onlyFavorites && !rawImagePath && !downloadingImage) {
      if (window.electronAPI?.getConsoleImage) {
        setDownloadingImage(true);
        window.electronAPI.getConsoleImage(selectedPlatform).then((newPath) => {
          setDownloadingImage(false);
          if (newPath) {
            fetchPlatforms();
          }
        }).catch(() => setDownloadingImage(false));
      }
    }
  }, [selectedPlatform, rawImagePath, onlyFavorites, isCollection]);

  const totalMinutes = filteredGames.reduce((acc, g) => acc + (g.play_time_minutes || 0), 0);
  const totalHours = Math.floor(totalMinutes / 60);
  const isEmuConfigured = Boolean(currentPlatformObj?.default_emulator_path);
  const isPcPlatform = selectedPlatform === 'pc' || selectedPlatform === 'pc_steam';

  const completedCount = filteredGames.filter(
    (g) => g.completion_status === 'completed' || g.completion_status === 'mastered'
  ).length;
  const completionPercentage =
    filteredGames.length > 0 ? Math.round((completedCount / filteredGames.length) * 100) : 0;

  return (
    <div className="relative mb-8 rounded-3xl overflow-hidden border border-white/[0.08] shadow-[0_20px_50px_rgba(0,0,0,0.5)] select-none animate-fade-in group">
      {/* Fondo con Degradado Temático y Acento de Color de la Consola */}
      <div className={`absolute inset-0 bg-gradient-to-r ${preset.accentGradient}`} />
      <div className="absolute inset-0 bg-[#07070e]/85 backdrop-blur-2xl" />

      {/* Iluminación ambiental y reflejo radial detrás de la consola */}
      <div
        className="absolute -top-24 -right-12 w-96 h-96 rounded-full blur-[100px] pointer-events-none opacity-40 transition-opacity duration-700 group-hover:opacity-60"
        style={{ backgroundColor: preset.glowColor }}
      />
      <div
        className="absolute -bottom-24 -left-12 w-80 h-80 rounded-full blur-[90px] pointer-events-none opacity-20"
        style={{ backgroundColor: preset.glowColor }}
      />

      {/* Rejilla de fondo sutil inspirada en hardware */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff04_1px,transparent_1px),linear-gradient(to_bottom,#ffffff04_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />

      {/* Contenido Principal del Header */}
      <div className="relative z-10 p-6 md:p-8 flex flex-col lg:flex-row items-center justify-between gap-8 min-h-[220px]">
        
        {/* Lado Izquierdo: Metadatos, Título, Especificaciones y Botones de Acción */}
        <div className="flex-1 space-y-4 max-w-2xl w-full">
          {/* Fila Superior: Badges de Fabricante, Año y Generación */}
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full border shadow-sm ${preset.badgeColor}`}>
              {preset.shortName}
            </span>
            <span className="text-xs text-neutral-400 font-semibold flex items-center gap-1.5">
              <span>{preset.manufacturer}</span>
              <span className="text-neutral-600">•</span>
              <span className="text-neutral-300 font-mono">{preset.year}</span>
            </span>
            <span className="text-[11px] px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.06] text-neutral-400 font-mono">
              {preset.generation}
            </span>
          </div>

          {/* Título de la Consola con Tipografía Prominente */}
          <div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight drop-shadow-md">
              {onlyFavorites ? 'Juegos Favoritos' : isCollection ? (
                <span className="flex items-center gap-3">
                  <Bookmark className="w-9 h-9 sm:w-10 sm:h-10 text-purple-400 flex-shrink-0" />
                  {preset.name}
                </span>
              ) : preset.name}
            </h2>
            <p className="text-xs sm:text-sm text-neutral-300 mt-2 leading-relaxed line-clamp-2">
              {preset.tagline}
            </p>
          </div>

          {/* Especificaciones de Hardware & Chipset */}
          <div className="flex items-center gap-2 text-[11px] text-neutral-400 font-mono bg-black/40 border border-white/[0.06] px-3.5 py-1.5 rounded-xl w-fit">
            <Cpu className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
            <span className="truncate max-w-md">{preset.specs}</span>
          </div>

          {/* Barra de Estadísticas y Estado del Emulador */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.06] text-xs font-mono">
              <Gamepad2 className="w-4 h-4 text-indigo-400" />
              <span className="text-white font-bold">{filteredGames.length}</span>
              <span className="text-neutral-400">{filteredGames.length === 1 ? 'juego' : 'juegos'}</span>
            </div>

            {filteredGames.length > 0 && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-mono text-emerald-300">
                <Trophy className="w-4 h-4 text-emerald-400" />
                <span className="text-white font-bold">{completedCount}</span>
                <span className="text-neutral-300">pasados ({completionPercentage}%)</span>
              </div>
            )}

            {totalMinutes > 0 && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.06] text-xs font-mono text-neutral-300">
                <Clock className="w-4 h-4 text-amber-400" />
                <span>{totalHours > 0 ? `${totalHours}h jugadas` : `${totalMinutes}m jugadas`}</span>
              </div>
            )}

            {isCollection && (
              <button
                onClick={() => setIsTierListModalOpen(true)}
                className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-purple-500/20 hover:from-amber-500/30 hover:to-purple-500/30 border border-amber-500/40 text-amber-300 text-xs font-bold transition shadow-lg shadow-amber-500/10 hover:scale-[1.03] active:scale-[0.97]"
                title="Abrir la Tier List interactiva para clasificar esta saga"
              >
                <Trophy className="w-4 h-4 text-amber-400" />
                <span>Tier List</span>
              </button>
            )}

            {!isPcPlatform && selectedPlatform !== 'all' && !onlyFavorites && !isCollection && (
              <div
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition ${
                  isEmuConfigured
                    ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400'
                    : 'bg-amber-500/10 border-amber-500/25 text-amber-400'
                }`}
              >
                {isEmuConfigured ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Emulador configurado</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>Emulador pendiente</span>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Acciones Rápidas (Configuración de Emulador) */}
          {selectedPlatform !== 'all' && !onlyFavorites && !isCollection && !isPcPlatform && (
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => onOpenEmulator?.(selectedPlatform)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] hover:border-white/20 text-neutral-200 text-xs font-semibold transition hover:scale-[1.02] active:scale-[0.98]"
              >
                <Cpu className="w-4 h-4 text-indigo-400" />
                <span>
                  {isEmuConfigured ? 'Cambiar Emulador' : `Configurar ${preset.defaultEmuName}`}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Lado Derecho: Render de Hardware de la Consola en Alta Resolución */}
        <div className="relative flex-shrink-0 flex items-center justify-center w-full lg:w-auto mt-4 lg:mt-0">
          {!isCollection && consoleImageUrl ? (
            <div className="relative group/console flex items-center justify-center p-2">
              {/* Resplandor focal trasero que enmarca la consola */}
              <div
                className="absolute inset-0 rounded-full blur-2xl opacity-40 group-hover/console:opacity-70 transition-opacity duration-500"
                style={{ backgroundColor: preset.glowColor }}
              />

              {/* Sombra de apoyo 3D bajo la consola */}
              <div className="absolute -bottom-4 w-4/5 h-6 bg-black/80 rounded-full blur-xl pointer-events-none" />

              {/* Imagen Fotográfica / Render de la Consola con Drop-Shadow */}
              <img
                src={consoleImageUrl}
                alt={preset.name}
                className="relative z-10 max-h-48 sm:max-h-56 lg:max-h-64 max-w-[280px] sm:max-w-[360px] lg:max-w-[420px] object-contain drop-shadow-[0_20px_35px_rgba(0,0,0,0.85)] filter contrast-105 brightness-105 transform transition-all duration-500 ease-out group-hover/console:scale-105 group-hover/console:-translate-y-1"
                loading="eager"
              />
            </div>
          ) : (
            /* Fallback estético si es la biblioteca general o aún no ha cargado la imagen */
            <div className="relative w-48 h-48 sm:w-56 sm:h-56 rounded-3xl bg-black/40 border border-white/[0.08] flex flex-col items-center justify-center gap-3 backdrop-blur-xl shadow-2xl">
              <div
                className="w-20 h-20 rounded-2xl flex items-center justify-center border shadow-xl"
                style={{
                  backgroundColor: preset.glowColor,
                  borderColor: preset.borderColor
                }}
              >
                {onlyFavorites ? (
                  <Star className="w-10 h-10 text-amber-400 fill-amber-400/30" />
                ) : isCollection ? (
                  <Bookmark className="w-10 h-10 text-white" />
                ) : selectedPlatform === 'all' ? (
                  <Layers className="w-10 h-10 text-white" />
                ) : isPcPlatform ? (
                  <Tv className="w-10 h-10 text-white" />
                ) : (
                  <Disc className="w-10 h-10 text-white animate-spin-slow" />
                )}
              </div>
              <span className="text-[11px] font-bold text-neutral-400 tracking-wider uppercase font-mono">
                {preset.shortName}
              </span>
            </div>
          )}
        </div>

      </div>

      {/* Modal de Tier List para Sagas / Colecciones */}
      {isCollection && currentCollectionObj && (
        <CollectionTierListModal
          collectionId={currentCollectionObj.id}
          collectionName={currentCollectionObj.name}
          isOpen={isTierListModalOpen}
          onClose={() => setIsTierListModalOpen(false)}
        />
      )}
    </div>
  );
};
