import React, { useEffect } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export interface ToastMessage { id: number; type: 'success' | 'error'; message: string; retry?: () => void }

export const FeedbackToast: React.FC<{ toast: ToastMessage | null; onClose: () => void }> = ({ toast, onClose }) => {
  useEffect(() => {
    if (!toast || toast.type === 'error') return;
    const timer = window.setTimeout(onClose, 4200);
    return () => window.clearTimeout(timer);
  }, [onClose, toast]);
  if (!toast) return null;
  return <div role={toast.type === 'error' ? 'alert' : 'status'} aria-live="polite" className={`fixed bottom-5 right-5 z-[80] w-[min(92vw,420px)] rounded-2xl border p-4 shadow-2xl backdrop-blur ${toast.type === 'success' ? 'border-emerald-500/40 bg-emerald-950/95' : 'border-rose-500/40 bg-rose-950/95'}`}><div className="flex items-start gap-3">{toast.type === 'success' ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" /> : <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />}<p className="flex-1 text-sm font-semibold leading-6 text-white">{toast.message}</p>{toast.retry && <button onClick={toast.retry} className="focus-ring rounded-lg px-2 py-1 text-sm font-bold text-white underline underline-offset-4">Try again</button>}<button onClick={onClose} aria-label="Close notification" className="focus-ring rounded-lg p-1 text-slate-400 hover:text-white"><X className="h-4 w-4" /></button></div></div>;
};
