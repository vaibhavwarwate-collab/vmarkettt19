import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';

export default function ToastContainer() {
  const { toasts, dismissToast } = useStore();
  if (!toasts.length) return null;

  return (
    <div
      className="fixed bottom-5 left-5 z-[100] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] sm:w-auto pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const icon =
          t.type === 'error' ? (
            <AlertCircle className="h-4.5 w-4.5 text-[#7A1E34] shrink-0" />
          ) : t.type === 'info' ? (
            <Info className="h-4.5 w-4.5 text-[#154237] shrink-0" />
          ) : (
            <CheckCircle2 className="h-4.5 w-4.5 text-[#154237] shrink-0" />
          );

        return (
          <div
            key={t.id}
            className="pointer-events-auto animate-fade-up flex items-center gap-3 rounded-2xl border border-[#e5e6e4] bg-white px-4 py-3 text-sm font-medium text-[#141716] shadow-lg shadow-black/8"
          >
            {icon}
            <span className="flex-1 leading-snug">{t.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="rounded-full p-1 text-[#646b68] hover:bg-[#f2f2f0] transition"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
