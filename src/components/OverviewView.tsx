import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  Check,
  Plus,
  Trash2,
  Edit3,
  Clock,
  Sparkles,
} from 'lucide-react';
import {
  CalendarEvent,
  Countdown,
  NavView,
  PlannerData,
} from '../types/planner';
import {
  calculateHabitStreak,
  formatMWK,
  formatReadableDate,
  getCountdown,
  isHabitCompletedForCurrentPeriod,
  todayIso,
} from '../lib/dates';
import { ProgressRing } from './ProgressRing';
import { SectionIcon } from './SectionIcon';
import { Modal } from './Modal';

interface OverviewViewProps {
  data: PlannerData;
  onNavigate: (view: NavView) => void;
  onToggleHabitToday: (habitId: string) => void;
  onAddGratitude: (text: string) => void;
  onSaveCountdown: (cd: Countdown) => void;
  onDeleteCountdown: (id: string) => void;
  onLoadSamples: () => void;
  onQuickAddEvent: (ev: CalendarEvent) => void;
}

const HERO_IMAGE = '/src/assets/images/overview_sanctuary_banner_1798637878753.jpg';

export function OverviewView({
  data,
  onNavigate,
  onToggleHabitToday,
  onAddGratitude,
  onSaveCountdown,
  onDeleteCountdown,
  onLoadSamples,
}: OverviewViewProps) {
  const [now, setNow] = useState(() => new Date());
  const [gratitudeDraft, setGratitudeDraft] = useState('');
  const [countdownModalOpen, setCountdownModalOpen] = useState(false);
  const [editingCd, setEditingCd] = useState<Countdown | null>(null);
  const [cdTitle, setCdTitle] = useState('');
  const [cdDate, setCdDate] = useState('2027-09-15');
  const [cdSectionId, setCdSectionId] = useState('birthday');
  const [cdNote, setCdNote] = useState('');
  const [heroError, setHeroError] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const accent = data.settings.accentColor;
  const visibleSections = data.sections.filter((s) => s.visible).sort((a, b) => a.order - b.order);

  const totalIncome = data.transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = data.transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);
  const netBalance = totalIncome - totalExpenses;

  const isFreshWorkspace =
    data.goals.length === 0 &&
    data.transactions.length === 0 &&
    data.events.length === 0 &&
    data.habits.length === 0 &&
    data.gratitudeNotes.length === 0;

  const today = todayIso();
  const upcomingEvents = data.events
    .filter((e) => e.date >= today || e.date.startsWith('2027'))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);

  const sectionGoalsSummary = visibleSections.map((sec) => {
    const secGoals = data.goals.filter((g) => g.sectionId === sec.id);
    if (secGoals.length === 0) return { section: sec, pct: 0, count: 0 };
    const avg =
      secGoals.reduce((sum, g) => sum + Math.min(1, g.target > 0 ? g.current / g.target : 0), 0) /
      secGoals.length;
    return { section: sec, pct: Math.round(avg * 100), count: secGoals.length };
  });

  const primaryCountdown = data.countdowns
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  const primaryCdTick = primaryCountdown ? getCountdown(primaryCountdown.date, now) : null;

  const openNewCountdown = () => {
    setEditingCd(null);
    setCdTitle('');
    setCdDate('2027-06-01');
    setCdSectionId(visibleSections[0]?.id || 'birthday');
    setCdNote('');
    setCountdownModalOpen(true);
  };

  const openEditCountdown = (cd: Countdown) => {
    setEditingCd(cd);
    setCdTitle(cd.title);
    setCdDate(cd.date);
    setCdSectionId(cd.sectionId);
    setCdNote(cd.note || '');
    setCountdownModalOpen(true);
  };

  const submitCountdown = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cdTitle.trim() || !cdDate) return;
    onSaveCountdown({
      id: editingCd ? editingCd.id : `cd-${Date.now()}`,
      title: cdTitle.trim(),
      date: cdDate,
      sectionId: cdSectionId,
      note: cdNote.trim() || undefined,
    });
    setCountdownModalOpen(false);
  };

  const handleGratitudeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gratitudeDraft.trim()) return;
    onAddGratitude(gratitudeDraft.trim());
    setGratitudeDraft('');
  };

  return (
    <div className="space-y-8 soft-reveal">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white rounded-3xl border border-[#E9DFDC] p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <p className="text-xs text-[#756568]">
              {new Date().toLocaleDateString('en-GB', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </p>
            <h1 className="font-serif text-[36px] sm:text-[46px] leading-[1.08] font-medium text-[#2F2427] mt-3">
              Welcome home, {data.settings.ownerName}.
            </h1>
            <p className="text-[15px] leading-relaxed text-[#756568] mt-3 max-w-xl">
              {data.settings.tagline}
            </p>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="px-5 py-2.5 rounded-xl text-sm font-medium text-white transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap"
              style={{ backgroundColor: accent }}
            >
              Open 2027 Calendar
            </button>
            <button
              type="button"
              onClick={() => onNavigate('section:finances')}
              className="px-5 py-2.5 rounded-xl text-sm font-medium text-[#2F2427] bg-[#F6F1EE] hover:bg-[#EFE7E2] transition-colors cursor-pointer whitespace-nowrap"
            >
              MWK Budget Planner
            </button>
            {isFreshWorkspace ? (
              <button
                type="button"
                onClick={onLoadSamples}
                className="px-4 py-2.5 rounded-xl text-sm text-[#756568] hover:text-[#2F2427] hover:bg-[#FDF2F5] transition-colors cursor-pointer whitespace-nowrap"
              >
                Try with optional examples
              </button>
            ) : null}
          </div>
        </div>

        <div className="lg:col-span-5 relative rounded-3xl overflow-hidden border border-[#E9DFDC] min-h-[220px] lg:min-h-[280px] bg-[#F3ECE8]">
          {!heroError ? (
            <img
              src={HERO_IMAGE}
              alt="Calm morning linen desk with a journal, porcelain teacup, and baby pink garden rose"
              referrerPolicy="no-referrer"
              onError={() => setHeroError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-6 text-center bg-gradient-to-br from-[#FDF2F5] to-[#F3ECE8]">
              <p className="font-serif text-2xl text-[#756568] italic">
                Calm focus on the road to thirty.
              </p>
            </div>
          )}
          {primaryCountdown && primaryCdTick ? (
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#2F2427]/80 via-[#2F2427]/45 to-transparent p-5 text-white">
              <p className="text-xs text-white/80">
                {primaryCdTick.isToday
                  ? 'Today is the day'
                  : primaryCdTick.isPast
                  ? 'Days since'
                  : 'Countdown to'}
                {' · '}
                {formatReadableDate(primaryCountdown.date)}
              </p>
              <div className="flex items-end justify-between gap-4 mt-1">
                <p className="font-serif text-2xl leading-tight">{primaryCountdown.title}</p>
                <div className="text-right tabular-nums shrink-0">
                  <span className="font-serif text-3xl leading-none font-medium">
                    {primaryCdTick.days}
                  </span>
                  <span className="text-xs text-white/85 block mt-0.5">
                    {primaryCdTick.days === 1 ? 'day' : 'days'}
                  </span>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('section:finances')}
          className="text-left bg-white rounded-2xl border border-[#E9DFDC] p-5 hover:border-[#DEC5CB] transition-colors cursor-pointer"
        >
          <span className="text-xs text-[#756568]">Net balance (MWK)</span>
          <p className="font-mono text-lg sm:text-xl font-medium text-[#2F2427] mt-2 tabular-nums truncate">
            {formatMWK(netBalance)}
          </p>
          <span className="text-xs text-[#756568] mt-1 block tabular-nums">
            {formatMWK(totalExpenses)} spent
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('calendar')}
          className="text-left bg-white rounded-2xl border border-[#E9DFDC] p-5 hover:border-[#DEC5CB] transition-colors cursor-pointer"
        >
          <span className="text-xs text-[#756568]">2027 events</span>
          <p className="font-serif text-3xl font-medium text-[#2F2427] mt-1 tabular-nums">
            {data.events.length}
          </p>
          <span className="text-xs text-[#756568] mt-1 block">
            Tap to view calendar
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('habits')}
          className="text-left bg-white rounded-2xl border border-[#E9DFDC] p-5 hover:border-[#DEC5CB] transition-colors cursor-pointer"
        >
          <span className="text-xs text-[#756568]">Habits checked</span>
          <p className="font-serif text-3xl font-medium text-[#2F2427] mt-1 tabular-nums">
            {data.habits.filter((h) => isHabitCompletedForCurrentPeriod(h)).length}/{data.habits.length}
          </p>
          <span className="text-xs text-[#756568] mt-1 block">
            Daily, weekly & monthly
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('gratitude')}
          className="text-left bg-white rounded-2xl border border-[#E9DFDC] p-5 hover:border-[#DEC5CB] transition-colors cursor-pointer"
        >
          <span className="text-xs text-[#756568]">Gratitude bubbles</span>
          <p className="font-serif text-3xl font-medium text-[#2F2427] mt-1 tabular-nums">
            {data.gratitudeNotes.length}
          </p>
          <span className="text-xs text-[#756568] mt-1 block">
            {data.journals.length} journal {data.journals.length === 1 ? 'entry' : 'entries'}
          </span>
        </button>
      </section>

      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-serif text-[28px] font-medium text-[#2F2427] leading-tight">
              Your life sections
            </h2>
            <p className="text-sm text-[#756568] mt-0.5">
              Each ring reflects progress across goals inside that section.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="text-sm text-[#756568] hover:text-[#2F2427] transition-colors whitespace-nowrap cursor-pointer"
          >
            Customize sections
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
          {sectionGoalsSummary.map(({ section, pct, count }) => (
            <button
              key={section.id}
              type="button"
              onClick={() => onNavigate(`section:${section.id}`)}
              className="group bg-white rounded-2xl border border-[#E9DFDC] p-5 flex flex-col items-center text-center hover:border-[#DEC5CB] transition-colors cursor-pointer"
            >
              <ProgressRing
                value={pct}
                max={100}
                size={76}
                strokeWidth={5.5}
                color={section.color}
                trackColor="#F3EBE8"
                label={`${pct}%`}
              />
              <div className="mt-3.5 flex items-center gap-1.5 text-[#2F2427] font-medium text-sm">
                <SectionIcon name={section.icon} className="w-3.5 h-3.5 shrink-0 text-[#756568]" />
                <span className="truncate max-w-[130px]">{section.name}</span>
              </div>
              <span className="text-xs text-[#756568] mt-0.5 tabular-nums">
                {count === 0 ? 'Add goals' : `${count} ${count === 1 ? 'goal' : 'goals'}`}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl border border-[#E9DFDC] p-6">
          <div className="flex items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-serif text-2xl font-medium text-[#2F2427]">
                Live countdowns
              </h2>
              <p className="text-xs text-[#756568] mt-0.5">
                Track milestones and celebrations that matter to you.
              </p>
            </div>
            <button
              type="button"
              onClick={openNewCountdown}
              className="min-h-[38px] px-3.5 rounded-xl text-xs font-medium bg-[#FDF2F5] text-[#96455E] hover:bg-[#F7E0E7] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add date
            </button>
          </div>

          {data.countdowns.length === 0 ? (
            <div className="py-8 text-center text-sm text-[#756568]">
              No countdowns yet. Add your 30th birthday, thesis date, or next trip.
            </div>
          ) : (
            <div className="divide-y divide-[#F1E8E6]">
              {data.countdowns.map((cd) => {
                const tick = getCountdown(cd.date, now);
                const sec = data.sections.find((s) => s.id === cd.sectionId);
                return (
                  <div key={cd.id} className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#2F2427] truncate">{cd.title}</p>
                      <p className="text-xs text-[#756568] mt-0.5">
                        {formatReadableDate(cd.date)}
                        {sec ? ` · ${sec.name}` : ''}
                      </p>
                      <p className="font-mono text-xs text-[#756568] mt-1 tabular-nums">
                        {tick.isToday
                          ? 'Today'
                          : `${tick.days}d · ${String(tick.hours).padStart(2, '0')}h · ${String(tick.minutes).padStart(2, '0')}m · ${String(tick.seconds).padStart(2, '0')}s ${tick.isPast ? 'ago' : 'left'}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditCountdown(cd)}
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#756568] hover:text-[#2F2427] hover:bg-[#F6F1EE] cursor-pointer"
                        aria-label={`Edit ${cd.title}`}
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCountdown(cd.id)}
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#756568] hover:text-[#A8485D] hover:bg-[#FDF2F5] cursor-pointer"
                        aria-label={`Delete ${cd.title}`}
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

        <div className="bg-white rounded-3xl border border-[#E9DFDC] p-6">
          <div className="flex items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-serif text-2xl font-medium text-[#2F2427]">
                Coming up in 2027
              </h2>
              <p className="text-xs text-[#756568] mt-0.5">
                Next dates on your calendar.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="text-xs font-medium text-[#96455E] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              Full calendar
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {upcomingEvents.length === 0 ? (
            <div className="py-8 text-center">
              <CalendarDays className="w-7 h-7 mx-auto text-[#C9B6B4] mb-2" />
              <p className="text-sm text-[#756568]">No events scheduled yet.</p>
              <button
                type="button"
                onClick={() => onNavigate('calendar')}
                className="mt-3 text-sm font-medium text-[#96455E] hover:underline cursor-pointer"
              >
                Add your first 2027 event
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#F1E8E6]">
              {upcomingEvents.map((ev) => {
                const sec = data.sections.find((s) => s.id === ev.sectionId);
                return (
                  <div key={ev.id} className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#2F2427] truncate">{ev.title}</p>
                      <p className="text-xs text-[#756568] mt-0.5">
                        {formatReadableDate(ev.date)}
                        {ev.time ? ` · ${ev.time}` : ''}
                        {sec ? ` · ${sec.name}` : ''}
                      </p>
                    </div>
                    {ev.time ? (
                      <span className="text-xs text-[#756568] flex items-center gap-1 shrink-0 tabular-nums">
                        <Clock className="w-3.5 h-3.5" />
                        {ev.time}
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl border border-[#E9DFDC] p-6">
          <div className="flex items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-serif text-2xl font-medium text-[#2F2427]">
                Habits & streaks
              </h2>
              <p className="text-xs text-[#756568] mt-0.5">
                Tap to check off for this period.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('habits')}
              className="text-xs font-medium text-[#96455E] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              Manage all
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {data.habits.length === 0 ? (
            <div className="py-6 text-center text-sm text-[#756568]">
              Add daily, weekly, or monthly habits to begin building calm streaks.
            </div>
          ) : (
            <div className="divide-y divide-[#F1E8E6]">
              {data.habits.slice(0, 5).map((habit) => {
                const done = isHabitCompletedForCurrentPeriod(habit);
                const streak = calculateHabitStreak(habit);
                return (
                  <button
                    key={habit.id}
                    type="button"
                    onClick={() => onToggleHabitToday(habit.id)}
                    className="w-full py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-left cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-6 h-6 rounded-full flex items-center justify-center border shrink-0 transition-colors"
                        style={
                          done
                            ? { backgroundColor: accent, borderColor: accent, color: '#fff' }
                            : { borderColor: '#D6C6C2' }
                        }
                      >
                        {done ? <Check className="w-3.5 h-3.5" /> : null}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-sm truncate ${
                            done ? 'text-[#756568] line-through' : 'text-[#2F2427] font-medium'
                          }`}
                        >
                          {habit.name}
                        </p>
                        <p className="text-xs text-[#756568]">
                          {habit.frequency.charAt(0).toUpperCase() + habit.frequency.slice(1)} · {streak} streak
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-gradient-to-br from-[#FDF2F5] via-white to-[#FAF6F4] rounded-3xl border border-[#E9DFDC] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-2xl font-medium text-[#2F2427]">
                  Gratitude Box
                </h2>
                <p className="text-xs text-[#756568] mt-0.5">
                  Drop a small moment you’re thankful for today.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('gratitude')}
                className="text-xs font-medium text-[#96455E] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                Open bubbles
                <Sparkles className="w-3.5 h-3.5" />
              </button>
            </div>

            {data.gratitudeNotes.length > 0 ? (
              <div className="mt-5 flex flex-wrap gap-2.5">
                {data.gratitudeNotes.slice(0, 3).map((note) => (
                  <div
                    key={note.id}
                    className="rounded-3xl px-4 py-2.5 text-sm text-[#3F3135] border border-[#F0D9E0] max-w-full"
                    style={{ backgroundColor: note.color || '#FDF2F5' }}
                  >
                    {note.text}
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-5 text-sm text-[#756568] italic">
                Your gratitude bubbles will gently float inside the box as you add them.
              </p>
            )}
          </div>

          <form onSubmit={handleGratitudeSubmit} className="mt-6 flex items-center gap-2">
            <input
              type="text"
              value={gratitudeDraft}
              onChange={(e) => setGratitudeDraft(e.target.value)}
              placeholder="Today I am grateful for..."
              className="flex-1 min-w-0 bg-white border border-[#E5D7D4] rounded-xl px-4 py-2.5 text-sm text-[#2F2427] placeholder:text-[#9A8A8D] focus:outline-none focus:border-[#B45A76]"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-white shrink-0 cursor-pointer transition-opacity hover:opacity-90"
              style={{ backgroundColor: accent }}
            >
              Save
            </button>
          </form>
        </div>
      </section>

      <Modal
        open={countdownModalOpen}
        onClose={() => setCountdownModalOpen(false)}
        title={editingCd ? 'Edit countdown' : 'Add live countdown'}
        description="Pick any date you want to look forward to."
      >
        <form onSubmit={submitCountdown} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-1.5">Title</label>
            <input
              type="text"
              required
              value={cdTitle}
              onChange={(e) => setCdTitle(e.target.value)}
              placeholder="e.g. My 30th Birthday"
              className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#756568] mb-1.5">Target date</label>
              <input
                type="date"
                required
                value={cdDate}
                onChange={(e) => setCdDate(e.target.value)}
                className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#756568] mb-1.5">Section</label>
              <select
                value={cdSectionId}
                onChange={(e) => setCdSectionId(e.target.value)}
                className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#B45A76]"
              >
                {data.sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-1.5">Note (optional)</label>
            <input
              type="text"
              value={cdNote}
              onChange={(e) => setCdNote(e.target.value)}
              placeholder="A reminder or hope for this day"
              className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCountdownModalOpen(false)}
              className="px-4 py-2.5 rounded-xl text-sm text-[#756568] hover:bg-[#F6F1EE] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-sm font-medium text-white cursor-pointer"
              style={{ backgroundColor: accent }}
            >
              Save countdown
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
