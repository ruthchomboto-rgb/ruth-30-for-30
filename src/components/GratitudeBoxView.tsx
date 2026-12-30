import { useMemo, useState } from 'react';
import { Search, Trash2 } from 'lucide-react';
import { GratitudeNote } from '../types/planner';
import { formatReadableDate } from '../lib/dates';
import { Modal } from './Modal';

interface GratitudeBoxViewProps {
  notes: GratitudeNote[];
  accentColor: string;
  onAddNote: (text: string, color?: string) => void;
  onUpdateNote: (note: GratitudeNote) => void;
  onDeleteNote: (id: string) => void;
}

const BUBBLE_COLORS = ['#FBE3EB', '#F6ECE9', '#FCEEF3', '#F2E8EC', '#F9E6EC'];

export function GratitudeBoxView({
  notes,
  accentColor,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
}: GratitudeBoxViewProps) {
  const [draft, setDraft] = useState('');
  const [selectedColor, setSelectedColor] = useState(BUBBLE_COLORS[0]);
  const [search, setSearch] = useState('');
  const [activeNote, setActiveNote] = useState<GratitudeNote | null>(null);
  const [editText, setEditText] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes
      .filter((n) => (q ? n.text.toLowerCase().includes(q) : true))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [notes, search]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onAddNote(draft.trim(), selectedColor);
    setDraft('');
  };

  const openBubble = (note: GratitudeNote) => {
    setActiveNote(note);
    setEditText(note.text);
  };

  const saveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeNote || !editText.trim()) return;
    onUpdateNote({ ...activeNote, text: editText.trim() });
    setActiveNote(null);
  };

  return (
    <div className="space-y-6 soft-reveal">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-[36px] leading-tight font-medium text-[#2F2427]">
            Gratitude Box
          </h1>
          <p className="text-sm text-[#756568] mt-1">
            Collect small blessings and gentle memories in floating baby pink bubbles.
          </p>
        </div>
        <div className="relative w-full sm:w-60">
          <Search className="w-4 h-4 text-[#9A8A8D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search moments..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E5D7D4] bg-white text-sm focus:outline-none focus:border-[#B45A76]"
          />
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl border border-[#E9DFDC] p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="What made you smile or feel grateful today?"
            className="flex-1 rounded-xl border border-[#E5D7D4] px-4 py-3 text-sm text-[#2F2427] placeholder:text-[#9A8A8D] focus:outline-none focus:border-[#B45A76]"
          />
          <button
            type="submit"
            className="px-6 py-3 rounded-xl text-sm font-medium text-white cursor-pointer whitespace-nowrap hover:opacity-90"
            style={{ backgroundColor: accentColor }}
          >
            Add bubble
          </button>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="text-xs text-[#756568]">Bubble tint</span>
          {BUBBLE_COLORS.map((col) => (
            <button
              key={col}
              type="button"
              onClick={() => setSelectedColor(col)}
              className={`w-6 h-6 rounded-full border cursor-pointer transition-transform ${
                selectedColor === col
                  ? 'border-[#96455E] scale-110'
                  : 'border-[#E5D7D4]'
              }`}
              style={{ backgroundColor: col }}
              aria-label={`Select tint ${col}`}
            />
          ))}
        </div>
      </form>

      <div className="rounded-3xl border border-[#E9DFDC] bg-gradient-to-b from-[#FFFFFF] via-[#FDF6F8] to-[#F8ECEF] p-6 sm:p-10 min-h-[340px]">
        {filtered.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-center">
            <div className="w-20 h-20 rounded-full bg-[#FBE3EB]/70 border border-[#F0CCD8] mb-4 gratitude-bubble" />
            <p className="font-serif text-2xl text-[#2F2427]">Your gratitude box is waiting</p>
            <p className="text-sm text-[#756568] mt-1 max-w-sm">
              Every tiny mercy you write down turns into a soft bubble you can revisit anytime.
            </p>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
            {filtered.map((note, idx) => {
              const sizeClass =
                note.size === 'lg'
                  ? 'px-7 py-6 max-w-[290px] text-[15px]'
                  : note.size === 'sm'
                  ? 'px-5 py-4 max-w-[220px] text-xs'
                  : 'px-6 py-5 max-w-[255px] text-sm';
              const delay = `${(idx % 5) * 0.9}s`;
              return (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => openBubble(note)}
                  className={`gratitude-bubble rounded-[999px] border border-[#ECCBD6]/80 shadow-sm hover:shadow-md transition-shadow text-center cursor-pointer flex flex-col items-center justify-center ${sizeClass}`}
                  style={{
                    background: `radial-gradient(circle at 30% 25%, #FFFFFF 0%, ${note.color || '#FBE3EB'} 70%)`,
                    animationDelay: delay,
                  }}
                >
                  <span className="text-[#3C2D32] leading-snug">{note.text}</span>
                  <span className="text-[10px] text-[#836C72] mt-1.5">
                    {formatReadableDate(note.date)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(activeNote)}
        onClose={() => setActiveNote(null)}
        title="Gratitude bubble"
        description={activeNote ? formatReadableDate(activeNote.date) : undefined}
      >
        {activeNote ? (
          <form onSubmit={saveEdit} className="space-y-4">
            <textarea
              rows={4}
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
            />
            <div className="flex items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  onDeleteNote(activeNote.id);
                  setActiveNote(null);
                }}
                className="px-3 py-2 rounded-xl text-xs font-medium text-[#A8485D] hover:bg-[#FDF2F5] flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveNote(null)}
                  className="px-4 py-2 rounded-xl text-sm text-[#756568] hover:bg-[#F6F1EE] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-sm font-medium text-white cursor-pointer"
                  style={{ backgroundColor: accentColor }}
                >
                  Save
                </button>
              </div>
            </div>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}
