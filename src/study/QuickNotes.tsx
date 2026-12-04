import React, { useState } from 'react';
import { createLocalStore } from './localStore';
import { studyButton, studyField } from './FocusTimer';

interface Note { id: string; text: string }
export const notesStore = createLocalStore<Record<string, Note[]>>('notes', {});

export function QuickNotes({ courseId }: { courseId: string }) {
  const notes = notesStore.useValue()[courseId] ?? [];
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  function save(transform: (current: Note[]) => Note[], status: string) {
    try {
      notesStore.update(previous => ({ ...previous, [courseId]: transform(previous[courseId] ?? []) }));
      setDraft('');
      setEditing(null);
      setDeleting(null);
      setError('');
      setMessage(status);
    } catch {
      setError('Could not save your notes in this browser.');
    }
  }

  return <details className="border-b border-line py-2">
    <summary className="focus-ring flex min-h-11 cursor-pointer items-center text-base font-bold text-white">Quick Notes ({notes.length})</summary>
    <form className="space-y-2 py-2" onSubmit={event => {
      event.preventDefault();
      const text = draft.trim();
      if (!text) return;
      if (editing) save(current => current.map(note => note.id === editing ? { ...note, text } : note), 'Note updated.');
      else save(current => [{ id: crypto.randomUUID(), text }, ...current], 'Note added.');
    }}>
      <label className="block space-y-1 text-sm text-slate-300">
        <span>{editing ? 'Edit note' : 'New note'}</span>
        <textarea className={studyField} value={draft} rows={3} maxLength={6000} onChange={event => setDraft(event.target.value)} />
      </label>
      <div className="flex flex-wrap gap-2">
        <button className={studyButton} disabled={!draft.trim()}>{editing ? 'Save changes' : 'Add note'}</button>
        {editing && <button className={studyButton} type="button" onClick={() => { setDraft(''); setEditing(null); }}>Cancel</button>}
      </div>
    </form>
    {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
    {message && <p role="status" className="text-sm text-emerald-200">{message}</p>}
    <ul className="divide-y divide-line">{notes.map(note => <li key={note.id} className="space-y-2 py-3">
      <p className="whitespace-pre-wrap break-words text-sm text-slate-200">{note.text}</p>
      <div className="flex flex-wrap gap-2">
        {deleting === note.id ? <>
          <button type="button" className={studyButton} onClick={() => save(current => current.filter(entry => entry.id !== note.id), 'Note deleted.')}>Confirm delete</button>
          <button type="button" className={studyButton} onClick={() => setDeleting(null)}>Keep note</button>
        </> : <>
          <button type="button" className={studyButton} onClick={() => { setEditing(note.id); setDraft(note.text); setMessage(''); }}>Edit</button>
          <button type="button" className={studyButton} onClick={() => setDeleting(note.id)}>Delete</button>
        </>}
      </div>
    </li>)}</ul>
  </details>;
}
