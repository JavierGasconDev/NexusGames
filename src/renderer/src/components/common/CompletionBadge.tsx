import React, { useState, useRef, useEffect } from 'react';
import { Trophy, Award, Gamepad2, PauseCircle, Clock, ChevronDown, Check } from 'lucide-react';
import { CompletionStatus } from '../../../../preload/index.d';
import { useGameStore } from '../../stores/useGameStore';

export interface StatusMeta {
  id: CompletionStatus;
  label: string;
  shortLabel: string;
  badgeStyle: string;
  cardBorderHover: string;
  accentColor: string;
  icon: React.ElementType;
}

export const STATUS_CONFIG: Record<CompletionStatus, StatusMeta> = {
  not_played: {
    id: 'not_played',
    label: 'Pendiente',
    shortLabel: 'Pendiente',
    badgeStyle: 'bg-black/60 text-neutral-400 border-white/10 hover:border-white/25',
    cardBorderHover: 'hover:border-indigo-500/50',
    accentColor: '#9ca3af',
    icon: Clock
  },
  playing: {
    id: 'playing',
    label: 'Jugando',
    shortLabel: 'Jugando',
    badgeStyle: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40 shadow-lg shadow-cyan-500/20',
    cardBorderHover: 'hover:border-cyan-400/70 hover:shadow-cyan-500/20',
    accentColor: '#06b6d4',
    icon: Gamepad2
  },
  completed: {
    id: 'completed',
    label: 'Completado',
    shortLabel: 'Completado',
    badgeStyle: 'bg-emerald-500/25 text-emerald-300 border-emerald-400/50 shadow-lg shadow-emerald-500/20',
    cardBorderHover: 'hover:border-emerald-400/70 hover:shadow-emerald-500/20',
    accentColor: '#10b981',
    icon: Trophy
  },
  mastered: {
    id: 'mastered',
    label: 'Al 100% / Maestro',
    shortLabel: '100%',
    badgeStyle: 'bg-gradient-to-r from-amber-500/30 to-yellow-500/25 text-amber-200 border-amber-400/60 shadow-lg shadow-amber-500/30',
    cardBorderHover: 'hover:border-amber-400/80 hover:shadow-amber-500/25',
    accentColor: '#f59e0b',
    icon: Award
  },
  abandoned: {
    id: 'abandoned',
    label: 'Abandonado',
    shortLabel: 'Abandonado',
    badgeStyle: 'bg-rose-950/40 text-rose-300/80 border-rose-500/30 shadow-sm',
    cardBorderHover: 'hover:border-rose-500/50',
    accentColor: '#f43f5e',
    icon: PauseCircle
  }
};

export const STATUS_LIST: CompletionStatus[] = ['not_played', 'playing', 'completed', 'mastered', 'abandoned'];

interface CompletionBadgeProps {
  status?: CompletionStatus;
  interactive?: boolean;
  gameId?: string;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

export const CompletionBadge: React.FC<CompletionBadgeProps> = ({
  status = 'not_played',
  interactive = false,
  gameId,
  size = 'sm',
  showLabel = true,
  className = ''
}) => {
  const { setGameCompletionStatus } = useGameStore();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentMeta = STATUS_CONFIG[status] || STATUS_CONFIG.not_played;
  const Icon = currentMeta.icon;

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const sizeClasses = {
    sm: 'text-[10px] px-2 py-0.5 gap-1.5',
    md: 'text-xs px-2.5 py-1 gap-2',
    lg: 'text-sm px-3.5 py-1.5 gap-2.5'
  }[size];

  const iconSizes = {
    sm: 'w-3 h-3',
    md: 'w-3.5 h-3.5',
    lg: 'w-4 h-4'
  }[size];

  const handleSelectStatus = async (newStatus: CompletionStatus) => {
    if (!gameId) return;
    setIsOpen(false);
    await setGameCompletionStatus(gameId, newStatus);
  };

  const badgeContent = (
    <div
      onClick={(e) => {
        if (interactive && gameId) {
          e.stopPropagation();
          setIsOpen(!isOpen);
        }
      }}
      className={`inline-flex items-center rounded-lg font-black tracking-wider uppercase border backdrop-blur-md transition-all duration-200 select-none ${
        currentMeta.badgeStyle
      } ${sizeClasses} ${
        interactive
          ? 'cursor-pointer hover:scale-105 active:scale-95 hover:brightness-110'
          : ''
      } ${className}`}
      title={interactive ? `Estado: ${currentMeta.label} (Clic para cambiar)` : currentMeta.label}
    >
      <Icon className={`${iconSizes} flex-shrink-0 ${status === 'playing' ? 'animate-pulse' : ''}`} />
      {showLabel && <span>{currentMeta.shortLabel}</span>}
      {interactive && <ChevronDown className="w-2.5 h-2.5 opacity-60 ml-0.5" />}
    </div>
  );

  if (!interactive || !gameId) {
    return badgeContent;
  }

  return (
    <div ref={containerRef} className="relative inline-block z-30">
      {badgeContent}

      {/* Popover / Menú Desplegable con opciones de Estado */}
      {isOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute left-0 mt-1.5 w-48 bg-[#121220] border border-white/15 rounded-xl shadow-2xl backdrop-blur-xl p-1.5 z-50 animate-fade-in"
        >
          <div className="px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-neutral-400 border-b border-white/[0.08] mb-1">
            Estado de Juego
          </div>
          <div className="space-y-0.5">
            {STATUS_LIST.map((st) => {
              const meta = STATUS_CONFIG[st];
              const StIcon = meta.icon;
              const isSelected = st === status;

              return (
                <button
                  key={st}
                  onClick={() => handleSelectStatus(st)}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold transition text-left ${
                    isSelected
                      ? 'bg-white/10 text-white font-bold'
                      : 'text-neutral-300 hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <StIcon className={`w-3.5 h-3.5`} style={{ color: meta.accentColor }} />
                    <span>{meta.label}</span>
                  </div>
                  {isSelected && <Check className="w-3.5 h-3.5 text-indigo-400" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

