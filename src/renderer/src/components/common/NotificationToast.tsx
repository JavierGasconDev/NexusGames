import React from 'react';
import { AlertCircle, CheckCircle2, Info, X, Gamepad2 } from 'lucide-react';
import { useGameStore } from '../../stores/useGameStore';

export const NotificationToast: React.FC = () => {
  const { notification, setNotification } = useGameStore();

  if (!notification) return null;

  const isError = notification.type === 'error';
  const isSuccess = notification.type === 'success';

  return (
    <div className="fixed bottom-6 right-6 z-50 max-w-md w-full animate-fade-in select-none">
      <div
        className={`relative overflow-hidden rounded-2xl p-4 shadow-2xl backdrop-blur-xl border transition-all duration-300 ${
          isError
            ? 'bg-[#180d12]/95 border-rose-500/40 shadow-rose-950/40'
            : isSuccess
            ? 'bg-[#0d1814]/95 border-emerald-500/40 shadow-emerald-950/40'
            : 'bg-[#121220]/95 border-indigo-500/40 shadow-indigo-950/40'
        }`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`p-2 rounded-xl flex-shrink-0 ${
              isError
                ? 'bg-rose-500/20 text-rose-400'
                : isSuccess
                ? 'bg-emerald-500/20 text-emerald-400'
                : 'bg-indigo-500/20 text-indigo-400'
            }`}
          >
            {isError ? (
              <AlertCircle className="w-5 h-5" />
            ) : isSuccess ? (
              <Gamepad2 className="w-5 h-5" />
            ) : (
              <Info className="w-5 h-5" />
            )}
          </div>

          <div className="flex-1 min-w-0 pr-2">
            <h4 className="text-sm font-bold text-white tracking-wide">{notification.title}</h4>
            <p className="text-xs text-neutral-300 mt-1 leading-relaxed whitespace-pre-line">
              {notification.message}
            </p>
          </div>

          <button
            onClick={() => setNotification(null)}
            className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Barra de progreso inferior */}
        <div
          className={`h-0.5 w-full mt-3 rounded-full opacity-60 ${
            isError ? 'bg-rose-500' : isSuccess ? 'bg-emerald-500' : 'bg-indigo-500'
          }`}
        />
      </div>
    </div>
  );
};

