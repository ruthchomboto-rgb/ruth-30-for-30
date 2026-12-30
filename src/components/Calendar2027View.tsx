import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  Trash2,
  Edit3,
  MapPin,
  Clock,
} from 'lucide-react';
import { CalendarEvent, SectionConfig } from '../types/planner';
import {
  DAY_SHORT,
  MONTH_NAMES,
  MONTH_SHORT,
  formatReadableDate,
  getMonthGrid,
} from '../lib/dates';
import { Modal } from './Modal';

interface Calendar2027ViewProps {
  events: CalendarEvent[];
  sections: SectionConfig[];
  accentColor: string;
  onSaveEvent: (event: CalendarEvent) => void;
  onDeleteEvent: (id: string) => void;
}

export function Calendar2027View({
  events,
  sections,
  accentColor,
  onSaveEvent,
  onDeleteEvent,
}: Calendar2027ViewProps) {
  const [month, setMonth] = useState(0);
  const [viewMode, setViewMode] = useState<'month' | 'agenda'>('month');
  const [selectedSection, setSelectedSection] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDay, setSelectedDay] = useState<string>('2027-01-01');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CalendarEvent | null>(null);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('2027-01-01');
  const [time, setTime] = useState('');
  const [sectionId, setSectionId] = useState(sections[0]?.id || 'birthday');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');

  const sectionMap = useMemo(
    () => new Map(sections.map((s) => [s.id, s])),
    [sections]
  );

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events
      .filter((ev) => {
        if (selectedSection !== 'all' && ev.sectionId !== selectedSection) return false;
        if (q) {
          const hay = `${ev.title} ${ev.location || ''} ${ev.notes || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || ''));
  }, [events, selectedSection, searchQuery]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const ev of filteredEvents) {
      const arr = map.get(ev.date) || [];
      arr.push(ev);
      map.set(ev.date, arr);
    }
    return map;
  }, [filteredEvents]);

  const cells = useMemo(() => getMonthGrid(2027, month), [month]);

  const monthPrefix = `2027-${String(month + 1).padStart(2, '0')}`;
  const monthEvents = useMemo(
    () => filteredEvents.filter((e) => e.date.startsWith(monthPrefix)),
    [filteredEvents, monthPrefix]
  );

  const dayEvents = eventsByDate.get(selectedDay) || [];

  const openCreate = (presetDate?: string) => {
    setEditing(null);
    setTitle('');
    setDate(presetDate || `${monthPrefix}-01`);
    setTime('');
    setSectionId(selectedSection !== 'all' ? selectedSection : sections[0]?.id || 'birthday');
    setLocation('');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (ev: CalendarEvent) => {
    setEditing(ev);
    setTitle(ev.title);
    setDate(ev.date);
    setTime(ev.time || '');
    setSectionId(ev.sectionId);
    setLocation(ev.location || '');
    setNotes(ev.notes || '');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) return;
    onSaveEvent({
      id: editing ? editing.id : `ev-${Date.now()}`,
      title: title.trim(),
      date,
      time: time || undefined,
      sectionId,
      location: location.trim() || undefined,
      notes: notes.trim() || undefined,
    });
    setSelectedDay(date);
    if (date.startsWith('2027-')) {
      const m = Number(date.slice(5, 7)) - 1;
      if (m >= 0 && m <= 11) setMonth(m);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6 soft-reveal">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-[36px] leading-tight font-medium text-[#2F2427]">
            2027 Calendar
          </h1>
          <p className="text-sm text-[#756568] mt-1">
            Tap any day to plan milestones, deadlines, trips, or quiet rest.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCreate(selectedDay)}
          className="px-4 py-2.5 rounded-xl text-sm font-medium text-white flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity"
          style={{ backgroundColor: accentColor }}
        >
          <Plus className="w-4 h-4" />
          Add event
        </button>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center p-1 rounded-xl bg-[#F2EAE7]">
            <button
              type="button"
              onClick={() => setViewMode('month')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                viewMode === 'month' ? 'bg-white text-[#2F2427] shadow-sm' : 'text-[#756568] hover:text-[#2F2427]'
              }`}
            >
              Month grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode('agenda')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                viewMode === 'agenda' ? 'bg-white text-[#2F2427] shadow-sm' : 'text-[#756568] hover:text-[#2F2427]'
              }`}
            >
              Agenda list
            </button>
          </div>

          <select
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value)}
            aria-label="Filter by section"
            className="rounded-xl border border-[#E5D7D4] bg-white px-3 py-2 text-xs text-[#2F2427] focus:outline-none focus:border-[#B45A76]"
          >
            <option value="all">All sections</option>
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-[#9A8A8D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search 2027 events..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E5D7D4] bg-white text-sm text-[#2F2427] placeholder:text-[#9A8A8D] focus:outline-none focus:border-[#B45A76]"
          />
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {MONTH_SHORT.map((label, idx) => {
          const active = month === idx;
          const prefix = `2027-${String(idx + 1).padStart(2, '0')}`;
          const hasEvents = filteredEvents.some((e) => e.date.startsWith(prefix));
          return (
            <button
              key={label}
              type="button"
              onClick={() => {
                setMonth(idx);
                setSelectedDay(`${prefix}-01`);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                active
                  ? 'text-white'
                  : 'bg-white text-[#6E5E61] border border-[#E9DFDC] hover:border-[#DEC5CB]'
              }`}
              style={active ? { backgroundColor: accentColor } : undefined}
            >
              <span>{label}</span>
              {hasEvents && !active ? (
                <span className="w-1.5 h-1.5 rounded-full bg-[#D88AA3]" aria-hidden="true" />
              ) : null}
            </button>
          );
        })}
      </div>

      {viewMode === 'month' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-8 bg-white rounded-3xl border border-[#E9DFDC] p-4 sm:p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#2F2427]">
                {MONTH_NAMES[month]} 2027
              </h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setMonth((m) => (m === 0 ? 11 : m - 1))}
                  className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#756568] hover:bg-[#F6F1EE] cursor-pointer"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setMonth((m) => (m === 11 ? 0 : m + 1))}
                  className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#756568] hover:bg-[#F6F1EE] cursor-pointer"
                  aria-label="Next month"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 mb-2">
              {DAY_SHORT.map((d) => (
                <div key={d} className="text-center text-xs font-medium text-[#8B7A7D] py-1.5">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {cells.map((cell) => {
                const cellEvents = eventsByDate.get(cell.date) || [];
                const isSelected = selectedDay === cell.date;
                return (
                  <button
                    key={cell.date}
                    type="button"
                    onClick={() => setSelectedDay(cell.date)}
                    className={`min-h-[56px] sm:min-h-[78px] rounded-xl p-1.5 sm:p-2 text-left flex flex-col justify-between transition-colors cursor-pointer border ${
                      isSelected
                        ? 'bg-[#FDF2F5] border-[#DC9AB0]'
                        : cell.inMonth
                        ? 'bg-[#FCF9F8] border-transparent hover:border-[#E5D7D4]'
                        : 'bg-transparent border-transparent text-[#BEB0AF]'
                    }`}
                  >
                    <span
                      className={`text-xs sm:text-[13px] tabular-nums ${
                        isSelected
                          ? 'font-semibold text-[#96455E]'
                          : cell.inMonth
                          ? 'text-[#2F2427]'
                          : 'text-[#C6B8B7]'
                      }`}
                    >
                      {cell.day}
                    </span>

                    {cellEvents.length > 0 ? (
                      <div className="space-y-0.5 mt-1 w-full">
                        {cellEvents.slice(0, 2).map((ev) => {
                          const sec = sectionMap.get(ev.sectionId);
                          return (
                            <div
                              key={ev.id}
                              className="text-[10px] leading-tight truncate rounded px-1 py-0.5 text-white hidden sm:block"
                              style={{ backgroundColor: sec?.color || accentColor }}
                            >
                              {ev.title}
                            </div>
                          );
                        })}
                        <div className="flex sm:hidden items-center gap-0.5 flex-wrap">
                          {cellEvents.slice(0, 3).map((ev) => {
                            const sec = sectionMap.get(ev.sectionId);
                            return (
                              <span
                                key={ev.id}
                                className="w-1.5 h-1.5 rounded-full"
                                style={{ backgroundColor: sec?.color || accentColor }}
                              />
                            );
                          })}
                        </div>
                        {cellEvents.length > 2 ? (
                          <span className="text-[10px] text-[#756568] hidden sm:block">
                            +{cellEvents.length - 2} more
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="xl:col-span-4 bg-white rounded-3xl border border-[#E9DFDC] p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-[#756568]">Selected date</p>
                <h3 className="font-serif text-2xl font-medium text-[#2F2427] mt-0.5">
                  {formatReadableDate(selectedDay)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => openCreate(selectedDay)}
                className="min-h-[38px] px-3 rounded-xl text-xs font-medium bg-[#FDF2F5] text-[#96455E] hover:bg-[#F7DFE7] flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>

            {dayEvents.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm text-[#756568]">Nothing scheduled on this day yet.</p>
                <button
                  type="button"
                  onClick={() => openCreate(selectedDay)}
                  className="mt-3 text-sm font-medium text-[#96455E] hover:underline cursor-pointer"
                >
                  Add an event
                </button>
              </div>
            ) : (
              <div className="mt-5 divide-y divide-[#F1E8E6]">
                {dayEvents.map((ev) => {
                  const sec = sectionMap.get(ev.sectionId);
                  return (
                    <div key={ev.id} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#2F2427]">{ev.title}</p>
                          <p className="text-xs text-[#756568] mt-1">
                            {sec?.name || 'General'}
                            {ev.time ? ` · ${ev.time}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEdit(ev)}
                            className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-[#756568] hover:bg-[#F6F1EE] cursor-pointer"
                            aria-label="Edit event"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteEvent(ev.id)}
                            className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-[#756568] hover:text-[#A8485D] hover:bg-[#FDF2F5] cursor-pointer"
                            aria-label="Delete event"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      {ev.location ? (
                        <p className="text-xs text-[#756568] mt-1.5 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          {ev.location}
                        </p>
                      ) : null}
                      {ev.notes ? (
                        <p className="text-xs text-[#6E5E61] mt-2 leading-relaxed">{ev.notes}</p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-6 pt-5 border-t border-[#F1E8E6]">
              <p className="text-xs font-medium text-[#756568] mb-3">
                All events in {MONTH_NAMES[month]} ({monthEvents.length})
              </p>
              {monthEvents.length === 0 ? (
                <p className="text-xs text-[#9A8A8D]">No events in this month yet.</p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {monthEvents.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setSelectedDay(ev.date)}
                      className="w-full text-left flex items-center justify-between gap-2 text-xs py-1.5 px-2 rounded-lg hover:bg-[#FAF5F3] cursor-pointer"
                    >
                      <span className="truncate text-[#2F2427]">{ev.title}</span>
                      <span className="text-[#756568] tabular-nums shrink-0">
                        {ev.date.slice(8)} {MONTH_SHORT[month]}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-[#E9DFDC] p-6">
          <h2 className="font-serif text-2xl font-medium text-[#2F2427] mb-5">
            2027 Agenda ({filteredEvents.length})
          </h2>
          {filteredEvents.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#756568]">
              No matching events yet. Add an event to start shaping your 2027.
            </div>
          ) : (
            <div className="divide-y divide-[#F1E8E6]">
              {filteredEvents.map((ev) => {
                const sec = sectionMap.get(ev.sectionId);
                return (
                  <div key={ev.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#2F2427]">{ev.title}</p>
                      <p className="text-xs text-[#756568] mt-1">
                        {formatReadableDate(ev.date)}
                        {ev.time ? ` · ${ev.time}` : ''}
                        {sec ? ` · ${sec.name}` : ''}
                        {ev.location ? ` · ${ev.location}` : ''}
                      </p>
                      {ev.notes ? (
                        <p className="text-xs text-[#6E5E61] mt-1">{ev.notes}</p>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {ev.time ? (
                        <span className="text-xs text-[#756568] flex items-center gap-1 tabular-nums mr-1">
                          <Clock className="w-3.5 h-3.5" />
                          {ev.time}
                        </span>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => openEdit(ev)}
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#756568] hover:bg-[#F6F1EE] cursor-pointer"
                        aria-label="Edit event"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteEvent(ev.id)}
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#756568] hover:text-[#A8485D] hover:bg-[#FDF2F5] cursor-pointer"
                        aria-label="Delete event"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit event' : 'Add 2027 event'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-1.5">Event title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. LUANAR thesis draft due"
              className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#756568] mb-1.5">Date</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#756568] mb-1.5">Time (optional)</label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
              />
            </div>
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
              <label className="block text-xs font-medium text-[#756568] mb-1.5">Location (optional)</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Lilongwe"
                className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-1.5">Notes (optional)</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Anything helpful to remember"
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
              Save event
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
