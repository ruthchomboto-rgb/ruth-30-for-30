import { useState } from 'react';
import { Plus, Check, Trash2, Edit3 } from 'lucide-react';
import { Habit, HabitFrequency, SectionConfig } from '../types/planner';
import {
  calculateHabitStreak,
  getRecentDays,
  isHabitCompletedForCurrentPeriod,
  periodLabel,
} from '../lib/dates';
import { Modal } from './Modal';

interface HabitsViewProps {
  habits: Habit[];
  sections: SectionConfig[];
  accentColor: string;
  onSaveHabit: (habit: Habit) => void;
  onToggleHabitDate: (habitId: string, isoDate: string) => void;
  onDeleteHabit: (id: string) => void;
}

export function HabitsView({
  habits,
  sections,
  accentColor,
  onSaveHabit,
  onToggleHabitDate,
  onDeleteHabit,
}: HabitsViewProps) {
  const [freqFilter, setFreqFilter] = useState<'all' | HabitFrequency>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Habit | null>(null);
  const [name, setName] = useState('');
  const [sectionId, setSectionId] = useState(sections[0]?.id || 'faith');
  const [frequency, setFrequency] = useState<HabitFrequency>('daily');

  const recent7 = getRecentDays(7);
  const filtered = habits.filter((h) => freqFilter === 'all' || h.frequency === freqFilter);
  const sectionMap = new Map(sections.map((s) => [s.id, s]));

  const openAdd = () => {
    setEditing(null);
    setName('');
    setSectionId(sections[0]?.id || 'faith');
    setFrequency(freqFilter === 'all' ? 'daily' : freqFilter);
    setModalOpen(true);
  };

  const openEdit = (h: Habit) => {
    setEditing(h);
    setName(h.name);
    setSectionId(h.sectionId);
    setFrequency(h.frequency);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSaveHabit({
      id: editing ? editing.id : `h-${Date.now()}`,
      name: name.trim(),
      sectionId,
      frequency,
      targetPerPeriod: 1,
      completedDates: editing ? editing.completedDates : [],
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6 soft-reveal">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-[36px] leading-tight font-medium text-[#2F2427]">
            Habits & Streaks
          </h1>
          <p className="text-sm text-[#756568] mt-1">
            Gentle daily, weekly, and monthly rhythms that build momentum without pressure.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="px-4 py-2.5 rounded-xl text-sm font-medium text-white flex items-center gap-2 cursor-pointer whitespace-nowrap hover:opacity-90"
          style={{ backgroundColor: accentColor }}
        >
          <Plus className="w-4 h-4" />
          Add habit
        </button>
      </div>

      <div className="inline-flex items-center p-1 rounded-xl bg-[#F2EAE7]">
        {(['all', 'daily', 'weekly', 'monthly'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFreqFilter(f)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer transition-colors ${
              freqFilter === f ? 'bg-white text-[#2F2427] shadow-sm' : 'text-[#756568]'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E9DFDC] p-10 text-center text-sm text-[#756568]">
          No habits in this view yet. Add a daily devotional, water check-in, weekly thesis session, or monthly budget review.
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-[#E9DFDC] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="border-b border-[#EFE6E3] text-xs text-[#756568]">
                  <th className="py-3.5 pl-6 pr-4 font-medium">Habit</th>
                  <th className="py-3.5 px-3 font-medium">Streak</th>
                  {recent7.map((d) => (
                    <th key={d} className="py-3.5 px-1.5 text-center font-medium tabular-nums">
                      {new Date(`${d}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'narrow' })}
                      <span className="block text-[10px] font-normal text-[#9A8A8D]">
                        {d.slice(8)}
                      </span>
                    </th>
                  ))}
                  <th className="py-3.5 pr-6 pl-3 text-right font-medium">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4ECE9]">
                {filtered.map((h) => {
                  const sec = sectionMap.get(h.sectionId);
                  const streak = calculateHabitStreak(h);
                  const color = sec?.color || accentColor;
                  const doneCurrent = isHabitCompletedForCurrentPeriod(h);
                  return (
                    <tr key={h.id} className="hover:bg-[#FCF9F8]">
                      <td className="py-4 pl-6 pr-4">
                        <p className="text-sm font-medium text-[#2F2427]">{h.name}</p>
                        <p className="text-xs text-[#756568]">
                          {h.frequency.charAt(0).toUpperCase() + h.frequency.slice(1)}
                          {sec ? ` · ${sec.name}` : ''}
                          {doneCurrent ? ' · Done' : ''}
                        </p>
                      </td>
                      <td className="py-4 px-3 font-mono text-xs text-[#2F2427] tabular-nums whitespace-nowrap">
                        {streak} {periodLabel(h.frequency)}{streak === 1 ? '' : 's'}
                      </td>
                      {recent7.map((iso) => {
                        const checked = h.completedDates.includes(iso);
                        return (
                          <td key={iso} className="py-4 px-1.5 text-center">
                            <button
                              type="button"
                              onClick={() => onToggleHabitDate(h.id, iso)}
                              className="w-8 h-8 mx-auto rounded-full border flex items-center justify-center cursor-pointer transition-colors"
                              style={
                                checked
                                  ? { backgroundColor: color, borderColor: color, color: '#fff' }
                                  : { borderColor: '#DED1CE', backgroundColor: '#fff' }
                              }
                              aria-label={`${h.name} on ${iso}`}
                            >
                              {checked ? <Check className="w-3.5 h-3.5" /> : null}
                            </button>
                          </td>
                        );
                      })}
                      <td className="py-4 pr-6 pl-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEdit(h)}
                          className="p-1.5 rounded-lg text-[#756568] hover:bg-[#F2EAE7] cursor-pointer mr-1"
                          aria-label="Edit habit"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteHabit(h.id)}
                          className="p-1.5 rounded-lg text-[#756568] hover:text-[#A8485D] hover:bg-[#FDF2F5] cursor-pointer"
                          aria-label="Delete habit"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit habit' : 'Add habit'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-1.5">Habit name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Evening prayer & gratitude"
              className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
            <div>
              <label className="block text-xs font-medium text-[#756568] mb-1.5">Frequency</label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as HabitFrequency)}
                className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#B45A76]"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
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
              Save habit
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
