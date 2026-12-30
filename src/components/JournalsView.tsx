import { useMemo, useState } from 'react';
import { Plus, Search, Edit3, Trash2 } from 'lucide-react';
import { JournalEntry, JournalKind, SectionConfig } from '../types/planner';
import { formatReadableDate, todayIso } from '../lib/dates';
import { Modal } from './Modal';

interface JournalsViewProps {
  journals: JournalEntry[];
  sections: SectionConfig[];
  accentColor: string;
  onSaveJournal: (entry: JournalEntry) => void;
  onDeleteJournal: (id: string) => void;
}

const KINDS: Array<{ id: 'all' | JournalKind; label: string }> = [
  { id: 'all', label: 'All entries' },
  { id: 'prayer', label: 'Prayer' },
  { id: 'mood', label: 'Mood' },
  { id: 'thesis', label: 'Thesis ideas' },
  { id: 'reflection', label: 'Reflections' },
];

export function JournalsView({
  journals,
  sections,
  accentColor,
  onSaveJournal,
  onDeleteJournal,
}: JournalsViewProps) {
  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | JournalKind>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<JournalEntry | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [date, setDate] = useState(todayIso());
  const [kind, setKind] = useState<JournalKind>('reflection');
  const [sectionId, setSectionId] = useState(sections[0]?.id || 'faith');
  const [mood, setMood] = useState('');

  const sectionMap = useMemo(() => new Map(sections.map((s) => [s.id, s])), [sections]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return journals
      .filter((j) => kindFilter === 'all' || j.kind === kindFilter)
      .filter((j) => {
        if (!q) return true;
        const secName = sectionMap.get(j.sectionId)?.name || '';
        return `${j.title} ${j.content} ${j.mood || ''} ${secName}`.toLowerCase().includes(q);
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [journals, kindFilter, search, sectionMap]);

  const openAdd = () => {
    setEditing(null);
    setTitle('');
    setContent('');
    setDate(todayIso());
    setKind(kindFilter === 'all' ? 'prayer' : kindFilter);
    setSectionId(sections[0]?.id || 'faith');
    setMood('');
    setModalOpen(true);
  };

  const openEdit = (j: JournalEntry) => {
    setEditing(j);
    setTitle(j.title);
    setContent(j.content);
    setDate(j.date);
    setKind(j.kind);
    setSectionId(j.sectionId);
    setMood(j.mood || '');
    setModalOpen(true);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !content.trim()) return;
    onSaveJournal({
      id: editing ? editing.id : `j-${Date.now()}`,
      title: title.trim() || 'Untitled entry',
      content: content.trim(),
      date,
      kind,
      sectionId,
      mood: mood.trim() || undefined,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6 soft-reveal">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-[36px] leading-tight font-medium text-[#2F2427]">
            Journals
          </h1>
          <p className="text-sm text-[#756568] mt-1">
            Search prayers, mood reflections, thesis ideas, and personal notes in one calm archive.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="px-4 py-2.5 rounded-xl text-sm font-medium text-white flex items-center gap-2 cursor-pointer whitespace-nowrap hover:opacity-90"
          style={{ backgroundColor: accentColor }}
        >
          <Plus className="w-4 h-4" />
          New entry
        </button>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {KINDS.map((k) => (
            <button
              key={k.id}
              type="button"
              onClick={() => setKindFilter(k.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                kindFilter === k.id
                  ? 'text-white'
                  : 'bg-white border border-[#E9DFDC] text-[#6E5E61] hover:border-[#DEC5CB]'
              }`}
              style={kindFilter === k.id ? { backgroundColor: accentColor } : undefined}
            >
              {k.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-[#9A8A8D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search all journals..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E5D7D4] bg-white text-sm focus:outline-none focus:border-[#B45A76]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E9DFDC] p-10 text-center text-sm text-[#756568]">
          No journal entries found yet. Write your first prayer, mood check-in, or thesis idea.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((j) => {
            const sec = sectionMap.get(j.sectionId);
            return (
              <article
                key={j.id}
                className="bg-white rounded-3xl border border-[#E9DFDC] p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#756568]">
                        {formatReadableDate(j.date)} · {j.kind.charAt(0).toUpperCase() + j.kind.slice(1)}
                        {sec ? ` · ${sec.name}` : ''}
                        {j.mood ? ` · ${j.mood}` : ''}
                      </p>
                      <h2 className="font-serif text-2xl font-medium text-[#2F2427] mt-1">
                        {j.title}
                      </h2>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(j)}
                        className="p-1.5 rounded-lg text-[#756568] hover:bg-[#F6F1EE] cursor-pointer"
                        aria-label="Edit entry"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteJournal(j.id)}
                        className="p-1.5 rounded-lg text-[#756568] hover:text-[#A8485D] hover:bg-[#FDF2F5] cursor-pointer"
                        aria-label="Delete entry"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-[#4F4044] mt-3 leading-relaxed whitespace-pre-wrap">
                    {j.content}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit journal entry' : 'New journal entry'}
      >
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#756568] mb-1.5">Type</label>
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as JournalKind)}
                className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#B45A76]"
              >
                <option value="prayer">Prayer</option>
                <option value="mood">Mood</option>
                <option value="thesis">Thesis idea</option>
                <option value="reflection">Reflection</option>
                <option value="note">Note</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#756568] mb-1.5">Section</label>
              <select
                value={sectionId}
                onChange={(e) => setSectionId(e.target.value)}
                className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#B45A76]"
              >
                {sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#756568] mb-1.5">Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Entry title"
                className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#756568] mb-1.5">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-1.5">Mood (optional)</label>
            <input
              type="text"
              value={mood}
              onChange={(e) => setMood(e.target.value)}
              placeholder="e.g. Peaceful, grateful, reflective"
              className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-1.5">Entry</label>
            <textarea
              rows={5}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write freely..."
              className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2.5 rounded-xl text-sm text-[#756568] hover:bg-[#F6F1EE] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-sm font-medium text-white cursor-pointer"
              style={{ backgroundColor: accentColor }}
            >
              Save entry
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
