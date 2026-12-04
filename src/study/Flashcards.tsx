import React, { useState } from 'react';
import { apiRequest, jsonRequest } from '../services/apiClient';
import { studyButton, studyField } from './FocusTimer';
import { createLocalStore } from './localStore';
import { notesStore } from './QuickNotes';

interface Flashcard { question: string; answer: string }
const flashcards = createLocalStore<Record<string, Flashcard[]>>('flashcards', {});

export function Flashcards({ courseId }: { courseId: string }) {
  const notes = notesStore.useValue()[courseId] ?? [];
  const deck = flashcards.useValue()[courseId] ?? [];
  const [source, setSource] = useState('');
  const [position, setPosition] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const index = Math.min(position, Math.max(0, deck.length - 1));
  const card = deck[index];

  async function generate() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const { cards } = await apiRequest<{ cards: Flashcard[] }>('/api/v1/study/flashcards', jsonRequest({ courseId, source }));
      try {
        flashcards.update(previous => {
          const existing = previous[courseId] ?? [];
          const known = new Set(existing.map(entry => entry.question.trim().toLowerCase()));
          const additions = cards.filter(entry => {
            const key = entry.question.trim().toLowerCase();
            if (known.has(key)) return false;
            known.add(key);
            return true;
          });
          return { ...previous, [courseId]: [...additions, ...existing] };
        });
      } catch {
        throw new Error('Gemini generated cards, but the browser could not save them.');
      }
      setPosition(0);
      setRevealed(false);
      setNotice('Flashcard deck updated.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function move(offset: number) {
    setPosition(index + offset);
    setRevealed(false);
  }

  return <details className="border-b border-line py-2">
    <summary className="focus-ring flex min-h-11 cursor-pointer items-center text-base font-bold text-white">Flashcards ({deck.length})</summary>
    {card && <section className="replan-panel space-y-3 p-4" aria-label="Review flashcards">
      <p className="text-sm tabular-nums text-slate-300">Card {index + 1} of {deck.length}</p>
      <div aria-live="polite" className="rounded-lg bg-subtle p-4 space-y-2 break-words">
        <p className="font-semibold text-white">{card.question}</p>
        <p id="flashcard-answer" hidden={!revealed} className="whitespace-pre-wrap border-t border-line pt-3 text-sm text-ink">{card.answer}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={studyButton} disabled={index === 0} onClick={() => move(-1)}>Previous</button>
        <button type="button" className={studyButton} aria-expanded={revealed} aria-controls="flashcard-answer" onClick={() => setRevealed(!revealed)}>{revealed ? 'Hide answer' : 'Show answer'}</button>
        <button type="button" className={studyButton} disabled={index >= deck.length - 1} onClick={() => move(1)}>Next</button>
      </div>
    </section>}
    <form className="space-y-2 py-2" onSubmit={event => { event.preventDefault(); void generate(); }}>
      {notes.length > 0 && <label className="block space-y-1 text-sm text-slate-300">
        <span>Use a saved note</span>
        <select className={studyField} value="" onChange={event => setSource(notes.find(note => note.id === event.target.value)?.text ?? '')}>
          <option value="">Choose a note</option>
          {notes.map(note => <option value={note.id} key={note.id}>{note.text.slice(0, 75)}</option>)}
        </select>
      </label>}
      <label className="block space-y-1 text-sm text-slate-300">
        <span>Study material sent to Gemini (20–6,000 characters)</span>
        <textarea className={studyField} value={source} rows={3} maxLength={6000} onChange={event => setSource(event.target.value)} />
      </label>
      <button className={studyButton} disabled={busy || source.trim().length < 20}>{busy ? 'Generating…' : 'Generate with Gemini'}</button>
    </form>
    {notice && <p role="status" className="text-sm text-emerald-200">{notice}</p>}
    {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
  </details>;
}
