import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { useDialogFocus } from './useDialogFocus';

interface ConfirmDialogProps { isOpen: boolean; isBusy: boolean; onCancel: () => void; onConfirm: () => void }

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({ isOpen, isBusy, onCancel, onConfirm }) => {
  const dialogRef = useDialogFocus<HTMLElement>(isOpen, onCancel);
  if (!isOpen) return null;
  return <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur" role="presentation"><section ref={dialogRef} role="alertdialog" aria-modal="true" aria-labelledby="reset-title" aria-describedby="reset-description" className="w-full max-w-md rounded-3xl border border-slate-700 bg-slate-900 p-6 shadow-2xl"><div className="flex items-start justify-between"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-400/10 text-amber-300"><AlertTriangle className="h-5 w-5" /></div><button onClick={onCancel} disabled={isBusy} aria-label="Close" className="focus-ring rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white"><X className="h-5 w-5" /></button></div><h2 id="reset-title" className="mt-5 text-xl font-black text-white">Reset demo data?</h2><p id="reset-description" className="mt-2 text-sm leading-6 text-slate-300">Course, schedule, and learning-status changes will return to the initial demo state. This cannot be undone.</p><div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button data-autofocus onClick={onCancel} disabled={isBusy} className="focus-ring rounded-xl px-4 py-3 text-sm font-bold text-slate-300 hover:bg-slate-800">Keep current data</button><button onClick={onConfirm} disabled={isBusy} className="focus-ring rounded-xl bg-amber-400 px-4 py-3 text-sm font-black text-slate-950 hover:bg-amber-300 disabled:opacity-50">{isBusy ? 'Resetting…' : 'Reset demo data'}</button></div></section></div>;
};
