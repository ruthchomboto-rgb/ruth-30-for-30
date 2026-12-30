import { useMemo, useState } from 'react';
import {
  Plus,
  Check,
  Edit3,
  Trash2,
  Droplets,
  Moon,
  Search,
  Minus,
} from 'lucide-react';
import {
  BuiltinSectionType,
  Goal,
  Habit,
  HabitFrequency,
  JournalEntry,
  JournalKind,
  SectionConfig,
  SectionListItem,
  WellnessDailyLog,
} from '../types/planner';
import {
  calculateHabitStreak,
  formatMWK,
  formatReadableDate,
  isHabitCompletedForCurrentPeriod,
  todayIso,
} from '../lib/dates';
import { ProgressRing } from './ProgressRing';
import { SectionIcon } from './SectionIcon';
import { Modal } from './Modal';

interface SectionViewProps {
  section: SectionConfig;
  goals: Goal[];
  habits: Habit[];
  items: SectionListItem[];
  journals: JournalEntry[];
  wellnessLogs: Record<string, WellnessDailyLog>;
  birthdayDate: string;
  onSaveGoal: (goal: Goal) => void;
  onDeleteGoal: (id: string) => void;
  onSaveHabit: (habit: Habit) => void;
  onToggleHabitToday: (id: string) => void;
  onDeleteHabit: (id: string) => void;
  onSaveItem: (item: SectionListItem) => void;
  onDeleteItem: (id: string) => void;
  onSaveJournal: (entry: JournalEntry) => void;
  onDeleteJournal: (id: string) => void;
  onSaveWellnessLog: (log: WellnessDailyLog) => void;
  onEditSection: () => void;
}

const SECTION_GROUPS: Record<BuiltinSectionType, string[]> = {
  finances: ['Checklist'],
  faith: ['Reading Plan', 'Prayer Time'],
  career: ['Job Applications', 'Skills', 'Deadlines'],
  travel: ['Wish List', 'Trip Planner', 'Trip Budgets'],
  health: ['Healthy Eating', 'Exercise'],
  business: ['Ideas', 'Tasks', 'Sales', 'Expenses'],
  school: ['Modules', 'Assignments', 'Thesis Milestones', 'Thesis Ideas'],
  home: ['Shopping List', 'Mom', 'Bills'],
  growth: ['Reading List', 'Gardening', 'Hobbies'],
  birthday: ['Plans', 'Guest List', 'Outfits & Details', 'Budget'],
  custom: ['Items', 'Notes & Tasks'],
};

const BIRTHDAY_IMAGE = '/src/assets/images/thirty_birthday_keepsake_1798637879660.jpg';

const MOODS = ['Peaceful', 'Joyful', 'Grateful', 'Hopeful', 'Tired', 'Reflective', 'Stressed'];

function defaultJournalKind(type: BuiltinSectionType): JournalKind {
  if (type === 'faith') return 'prayer';
  if (type === 'health') return 'mood';
  if (type === 'school') return 'thesis';
  return 'reflection';
}

function journalSectionTitle(type: BuiltinSectionType): string {
  if (type === 'faith') return 'Prayer journal';
  if (type === 'health') return 'Mood journal';
  if (type === 'school') return 'Thesis ideas & notes';
  return 'Section journal';
}

export function SectionView({
  section,
  goals,
  habits,
  items,
  journals,
  wellnessLogs,
  birthdayDate,
  onSaveGoal,
  onDeleteGoal,
  onSaveHabit,
  onToggleHabitToday,
  onDeleteHabit,
  onSaveItem,
  onDeleteItem,
  onSaveJournal,
  onDeleteJournal,
  onSaveWellnessLog,
  onEditSection,
}: SectionViewProps) {
  const groups = SECTION_GROUPS[section.type] || ['Items'];
  const [activeGroup, setActiveGroup] = useState<string>(groups[0]);
  const [journalSearch, setJournalSearch] = useState('');
  const [bdayImgErr, setBdayImgErr] = useState(false);

  const [goalModal, setGoalModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [gTitle, setGTitle] = useState('');
  const [gCurrent, setGCurrent] = useState('0');
  const [gTarget, setGTarget] = useState('10');
  const [gUnit, setGUnit] = useState('steps');
  const [gDue, setGDue] = useState('');

  const [itemModal, setItemModal] = useState(false);
  const [editingItem, setEditingItem] = useState<SectionListItem | null>(null);
  const [iGroup, setIGroup] = useState(groups[0]);
  const [iTitle, setITitle] = useState('');
  const [iSubtitle, setISubtitle] = useState('');
  const [iStatus, setIStatus] = useState('');
  const [iAmount, setIAmount] = useState('');
  const [iDate, setIDate] = useState('');
  const [iTime, setITime] = useState('');

  const [habitModal, setHabitModal] = useState(false);
  const [hName, setHName] = useState('');
  const [hFreq, setHFreq] = useState<HabitFrequency>('daily');

  const [journalModal, setJournalModal] = useState(false);
  const [editingJournal, setEditingJournal] = useState<JournalEntry | null>(null);
  const [jTitle, setJTitle] = useState('');
  const [jContent, setJContent] = useState('');
  const [jDate, setJDate] = useState(todayIso());
  const [jMood, setJMood] = useState('');

  const sectionGoals = goals.filter((g) => g.sectionId === section.id);
  const sectionHabits = habits.filter((h) => h.sectionId === section.id);
  const sectionItems = items.filter((it) => it.sectionId === section.id);
  const sectionJournals = useMemo(() => {
    const q = journalSearch.trim().toLowerCase();
    return journals
      .filter((j) => j.sectionId === section.id)
      .filter((j) =>
        q ? `${j.title} ${j.content} ${j.mood || ''}`.toLowerCase().includes(q) : true
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [journals, section.id, journalSearch]);

  const effectiveGroup = groups.includes(activeGroup) ? activeGroup : groups[0];
  const groupItems = sectionItems.filter((it) => it.group === effectiveGroup);

  const avgPct =
    sectionGoals.length > 0
      ? Math.round(
          (sectionGoals.reduce(
            (s, g) => s + Math.min(1, g.target > 0 ? g.current / g.target : 0),
            0
          ) /
            sectionGoals.length) *
            100
        )
      : 0;

  const bizSales = sectionItems
    .filter((i) => i.group === 'Sales')
    .reduce((s, i) => s + (i.amount || 0), 0);
  const bizExpenses = sectionItems
    .filter((i) => i.group === 'Expenses')
    .reduce((s, i) => s + (i.amount || 0), 0);
  const bizProfit = bizSales - bizExpenses;

  const today = todayIso();
  const wellness: WellnessDailyLog = wellnessLogs[today] || {
    date: today,
    waterGlasses: 0,
    waterGoal: 8,
    sleepHours: 0,
    mood: '',
    mealsNote: '',
    exerciseNote: '',
  };

  const bdayBudgetTotal = sectionItems
    .filter((i) => i.group === 'Budget' || i.group === 'Plans')
    .reduce((s, i) => s + (i.amount || 0), 0);

  const travelBudgetTotal = sectionItems
    .filter((i) => i.amount && i.amount > 0)
    .reduce((s, i) => s + (i.amount || 0), 0);

  const billsTotal = sectionItems
    .filter((i) => i.group === 'Bills')
    .reduce((s, i) => s + (i.amount || 0), 0);

  const showAmountField = ['travel', 'business', 'home', 'birthday', 'finances'].includes(
    section.type
  );

  const openAddGoal = () => {
    setEditingGoal(null);
    setGTitle('');
    setGCurrent('0');
    setGTarget('10');
    setGUnit('steps');
    setGDue('');
    setGoalModal(true);
  };

  const openEditGoal = (g: Goal) => {
    setEditingGoal(g);
    setGTitle(g.title);
    setGCurrent(String(g.current));
    setGTarget(String(g.target));
    setGUnit(g.unit);
    setGDue(g.dueDate || '');
    setGoalModal(true);
  };

  const submitGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gTitle.trim()) return;
    onSaveGoal({
      id: editingGoal ? editingGoal.id : `goal-${Date.now()}`,
      sectionId: section.id,
      title: gTitle.trim(),
      current: Math.max(0, Number(gCurrent) || 0),
      target: Math.max(1, Number(gTarget) || 1),
      unit: gUnit.trim() || 'steps',
      dueDate: gDue || undefined,
    });
    setGoalModal(false);
  };

  const openAddItem = (presetGroup?: string) => {
    setEditingItem(null);
    setIGroup(presetGroup || effectiveGroup);
    setITitle('');
    setISubtitle('');
    setIStatus('');
    setIAmount('');
    setIDate('');
    setITime('');
    setItemModal(true);
  };

  const openEditItem = (item: SectionListItem) => {
    setEditingItem(item);
    setIGroup(item.group);
    setITitle(item.title);
    setISubtitle(item.subtitle || '');
    setIStatus(item.status || '');
    setIAmount(item.amount ? String(item.amount) : '');
    setIDate(item.date || '');
    setITime(item.time || '');
    setItemModal(true);
  };

  const submitItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!iTitle.trim()) return;
    onSaveItem({
      id: editingItem ? editingItem.id : `it-${Date.now()}`,
      sectionId: section.id,
      group: iGroup,
      title: iTitle.trim(),
      subtitle: iSubtitle.trim() || undefined,
      status: iStatus.trim() || undefined,
      amount: iAmount ? Math.max(0, Number(iAmount) || 0) : undefined,
      date: iDate || undefined,
      time: iTime || undefined,
      completed: editingItem?.completed ?? false,
    });
    setActiveGroup(iGroup);
    setItemModal(false);
  };

  const submitHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hName.trim()) return;
    onSaveHabit({
      id: `h-${Date.now()}`,
      sectionId: section.id,
      name: hName.trim(),
      frequency: hFreq,
      targetPerPeriod: 1,
      completedDates: [],
    });
    setHName('');
    setHabitModal(false);
  };

  const openAddJournal = () => {
    setEditingJournal(null);
    setJTitle('');
    setJContent('');
    setJDate(todayIso());
    setJMood('');
    setJournalModal(true);
  };

  const openEditJournal = (j: JournalEntry) => {
    setEditingJournal(j);
    setJTitle(j.title);
    setJContent(j.content);
    setJDate(j.date);
    setJMood(j.mood || '');
    setJournalModal(true);
  };

  const submitJournal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!jTitle.trim() && !jContent.trim()) return;
    onSaveJournal({
      id: editingJournal ? editingJournal.id : `j-${Date.now()}`,
      sectionId: section.id,
      kind: editingJournal?.kind || defaultJournalKind(section.type),
      title: jTitle.trim() || 'Untitled note',
      content: jContent.trim(),
      date: jDate,
      mood: jMood || undefined,
    });
    setJournalModal(false);
  };

  return (
    <div className="space-y-8 soft-reveal">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-3xl border border-[#E9DFDC] p-6">
        <div className="flex items-center gap-4 min-w-0">
          <ProgressRing
            value={avgPct}
            max={100}
            size={72}
            strokeWidth={5.5}
            color={section.color}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-[#756568]">
              <SectionIcon name={section.icon} className="w-3.5 h-3.5" />
              <span>Section progress</span>
            </div>
            <h1 className="font-serif text-[32px] sm:text-[38px] leading-tight font-medium text-[#2F2427] truncate">
              {section.name}
            </h1>
            <p className="text-sm text-[#756568] mt-0.5">{section.description}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onEditSection}
          className="self-start sm:self-center px-4 py-2 rounded-xl text-xs font-medium text-[#2F2427] bg-[#F6F1EE] hover:bg-[#EDE3DF] cursor-pointer whitespace-nowrap shrink-0"
        >
          Edit section
        </button>
      </div>

      {section.type === 'birthday' ? (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
          <div className="md:col-span-5 rounded-3xl overflow-hidden border border-[#E9DFDC] bg-[#F4ECE9] min-h-[200px]">
            {!bdayImgErr ? (
              <img
                src={BIRTHDAY_IMAGE}
                alt="Minimalist ivory 30th birthday cake with pressed pale pink blossoms and a lit taper candle"
                referrerPolicy="no-referrer"
                onError={() => setBdayImgErr(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center p-6 text-center bg-[#FDF2F5]">
                <span className="font-serif text-2xl text-[#96455E]">Chapter Thirty</span>
              </div>
            )}
          </div>
          <div className="md:col-span-7 bg-gradient-to-br from-[#FDF2F5] to-white rounded-3xl border border-[#E9DFDC] p-6 flex flex-col justify-center">
            <span className="text-xs text-[#756568]">Milestone celebration</span>
            <h2 className="font-serif text-3xl font-medium text-[#2F2427] mt-1">
              Turning 30 · {formatReadableDate(birthdayDate)}
            </h2>
            <p className="text-sm text-[#6E5E61] mt-2 leading-relaxed">
              Keep your guest list, celebration vision, outfit inspiration, and estimated budget all in one calm place.
            </p>
            <div className="mt-5 flex flex-wrap gap-6 text-sm tabular-nums">
              <div>
                <span className="text-xs text-[#756568] block">Estimated budget</span>
                <span className="font-mono font-medium text-[#2F2427]">
                  {formatMWK(bdayBudgetTotal)}
                </span>
              </div>
              <div>
                <span className="text-xs text-[#756568] block">Saved items</span>
                <span className="font-serif text-2xl text-[#2F2427] leading-none">
                  {sectionItems.length}
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {section.type === 'business' ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-[#E9DFDC] p-5">
            <span className="text-xs text-[#756568]">Sales</span>
            <p className="font-mono text-2xl font-medium text-[#4A6B57] mt-1 tabular-nums">
              {formatMWK(bizSales)}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-[#E9DFDC] p-5">
            <span className="text-xs text-[#756568]">Expenses</span>
            <p className="font-mono text-2xl font-medium text-[#96455E] mt-1 tabular-nums">
              {formatMWK(bizExpenses)}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-[#E9DFDC] p-5">
            <span className="text-xs text-[#756568]">Profit</span>
            <p className="font-mono text-2xl font-medium text-[#2F2427] mt-1 tabular-nums">
              {formatMWK(bizProfit)}
            </p>
          </div>
        </div>
      ) : null}

      {section.type === 'travel' && travelBudgetTotal > 0 ? (
        <div className="bg-white rounded-2xl border border-[#E9DFDC] p-5 flex items-center justify-between gap-4">
          <span className="text-sm text-[#756568]">Total planned travel budgets</span>
          <span className="font-mono text-lg font-medium text-[#2F2427] tabular-nums">
            {formatMWK(travelBudgetTotal)}
          </span>
        </div>
      ) : null}

      {section.type === 'home' && billsTotal > 0 ? (
        <div className="bg-white rounded-2xl border border-[#E9DFDC] p-5 flex items-center justify-between gap-4">
          <span className="text-sm text-[#756568]">Total household bills listed</span>
          <span className="font-mono text-lg font-medium text-[#2F2427] tabular-nums">
            {formatMWK(billsTotal)}
          </span>
        </div>
      ) : null}

      {section.type === 'health' ? (
        <div className="bg-white rounded-3xl border border-[#E9DFDC] p-6 space-y-5">
          <div>
            <h2 className="font-serif text-2xl font-medium text-[#2F2427]">
              Today’s wellness check-in
            </h2>
            <p className="text-xs text-[#756568] mt-0.5">{formatReadableDate(today)}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-4 rounded-2xl bg-[#FCF9F8] border border-[#F0E6E3]">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-[#2F2427] flex items-center gap-2">
                  <Droplets className="w-4 h-4 text-[#7390A8]" />
                  Water intake
                </span>
                <span className="font-mono text-xs text-[#756568] tabular-nums">
                  {wellness.waterGlasses} / {wellness.waterGoal} glasses
                </span>
              </div>
              <div className="flex items-center gap-3 mt-4">
                <button
                  type="button"
                  onClick={() =>
                    onSaveWellnessLog({
                      ...wellness,
                      waterGlasses: Math.max(0, wellness.waterGlasses - 1),
                    })
                  }
                  className="min-w-[40px] min-h-[40px] rounded-xl bg-white border border-[#E5D7D4] flex items-center justify-center cursor-pointer hover:bg-[#F6F1EE]"
                  aria-label="Remove one glass of water"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <div className="flex-1 h-2.5 rounded-full bg-[#EFE6E3] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#7390A8] transition-all"
                    style={{
                      width: `${Math.min(100, Math.round((wellness.waterGlasses / Math.max(1, wellness.waterGoal)) * 100))}%`,
                    }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onSaveWellnessLog({
                      ...wellness,
                      waterGlasses: wellness.waterGlasses + 1,
                    })
                  }
                  className="min-w-[40px] min-h-[40px] rounded-xl text-white flex items-center justify-center cursor-pointer"
                  style={{ backgroundColor: section.color }}
                  aria-label="Add one glass of water"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#FCF9F8] border border-[#F0E6E3]">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-[#2F2427] flex items-center gap-2">
                  <Moon className="w-4 h-4 text-[#9C7B96]" />
                  Sleep hours
                </span>
                <span className="font-mono text-xs text-[#756568] tabular-nums">
                  {wellness.sleepHours} hrs
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={12}
                step={0.5}
                value={wellness.sleepHours}
                onChange={(e) =>
                  onSaveWellnessLog({
                    ...wellness,
                    sleepHours: Number(e.target.value),
                  })
                }
                className="w-full mt-5 accent-[#B45A76] cursor-pointer"
                aria-label="Hours slept last night"
              />
              <div className="flex justify-between text-[11px] text-[#756568] mt-1 tabular-nums">
                <span>0h</span>
                <span>6h</span>
                <span>8h</span>
                <span>12h</span>
              </div>
            </div>
          </div>

          <div>
            <span className="text-xs font-medium text-[#756568] block mb-2">How are you feeling today?</span>
            <div className="flex flex-wrap gap-2">
              {MOODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onSaveWellnessLog({ ...wellness, mood: m })}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    wellness.mood === m
                      ? 'text-white'
                      : 'bg-[#F6F1EE] text-[#6E5E61] hover:text-[#2F2427]'
                  }`}
                  style={wellness.mood === m ? { backgroundColor: section.color } : undefined}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-serif text-[26px] font-medium text-[#2F2427]">
            Goals ({sectionGoals.length})
          </h2>
          <button
            type="button"
            onClick={openAddGoal}
            className="min-h-[38px] px-3.5 rounded-xl text-xs font-medium bg-[#FDF2F5] text-[#96455E] hover:bg-[#F7E0E7] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add goal
          </button>
        </div>

        {sectionGoals.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E9DFDC] p-7 text-center text-sm text-[#756568]">
            No goals in {section.name} yet. Add your first milestone to see its progress ring.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {sectionGoals.map((g) => (
              <div
                key={g.id}
                className="bg-white rounded-2xl border border-[#E9DFDC] p-5 flex items-center gap-4"
              >
                <ProgressRing
                  value={g.current}
                  max={g.target}
                  size={70}
                  strokeWidth={5.5}
                  color={section.color}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[#2F2427] truncate">{g.title}</p>
                  <p className="text-xs text-[#756568] mt-1 tabular-nums">
                    {g.current.toLocaleString()} / {g.target.toLocaleString()} {g.unit}
                  </p>
                  {g.dueDate ? (
                    <p className="text-[11px] text-[#756568] mt-0.5">
                      Due {formatReadableDate(g.dueDate)}
                    </p>
                  ) : null}
                  <div className="flex items-center gap-2 mt-2">
                    <button
                      type="button"
                      onClick={() => openEditGoal(g)}
                      className="text-xs text-[#96455E] hover:underline cursor-pointer"
                    >
                      Update
                    </button>
                    <span className="text-[#D8CCC9]">·</span>
                    <button
                      type="button"
                      onClick={() => onDeleteGoal(g.id)}
                      className="text-xs text-[#756568] hover:text-[#A8485D] cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="bg-white rounded-3xl border border-[#E9DFDC] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {groups.map((grp) => (
              <button
                key={grp}
                type="button"
                onClick={() => setActiveGroup(grp)}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  effectiveGroup === grp
                    ? 'text-white'
                    : 'bg-[#F6F1EE] text-[#6E5E61] hover:text-[#2F2427]'
                }`}
                style={effectiveGroup === grp ? { backgroundColor: section.color } : undefined}
              >
                {grp}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => openAddItem(effectiveGroup)}
            className="min-h-[38px] px-3.5 rounded-xl text-xs font-medium bg-[#FDF2F5] text-[#96455E] hover:bg-[#F7E0E7] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add to {effectiveGroup}
          </button>
        </div>

        {groupItems.length === 0 ? (
          <div className="py-8 text-center text-sm text-[#756568]">
            Nothing in {effectiveGroup} yet. Add your first note, task, or plan.
          </div>
        ) : (
          <div className="divide-y divide-[#F1E8E6]">
            {groupItems.map((item) => (
              <div
                key={item.id}
                className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-4"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => onSaveItem({ ...item, completed: !item.completed })}
                    className="mt-0.5 w-5 h-5 rounded-full border flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                    style={
                      item.completed
                        ? { backgroundColor: section.color, borderColor: section.color, color: '#fff' }
                        : { borderColor: '#CFC0BC' }
                    }
                    aria-label={item.completed ? 'Mark incomplete' : 'Mark complete'}
                  >
                    {item.completed ? <Check className="w-3 h-3" /> : null}
                  </button>
                  <div className="min-w-0">
                    <p
                      className={`text-sm ${
                        item.completed ? 'line-through text-[#756568]' : 'text-[#2F2427] font-medium'
                      }`}
                    >
                      {item.title}
                    </p>
                    <p className="text-xs text-[#756568] mt-0.5">
                      {[
                        item.subtitle,
                        item.status,
                        item.date ? formatReadableDate(item.date) : '',
                        item.time ? item.time : '',
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'No extra details'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {typeof item.amount === 'number' && item.amount > 0 ? (
                    <span className="font-mono text-xs text-[#2F2427] tabular-nums mr-1">
                      {formatMWK(item.amount)}
                    </span>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => openEditItem(item)}
                    className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-[#756568] hover:bg-[#F6F1EE] cursor-pointer"
                    aria-label="Edit item"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.id)}
                    className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-[#756568] hover:text-[#A8485D] hover:bg-[#FDF2F5] cursor-pointer"
                    aria-label="Delete item"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-3xl border border-[#E9DFDC] p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="font-serif text-2xl font-medium text-[#2F2427]">
              Habits
            </h2>
            <button
              type="button"
              onClick={() => setHabitModal(true)}
              className="text-xs font-medium text-[#96455E] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add habit
            </button>
          </div>
          {sectionHabits.length === 0 ? (
            <p className="text-sm text-[#756568] py-4">
              No habits linked to {section.name} yet.
            </p>
          ) : (
            <div className="divide-y divide-[#F1E8E6]">
              {sectionHabits.map((h) => {
                const done = isHabitCompletedForCurrentPeriod(h);
                const streak = calculateHabitStreak(h);
                return (
                  <div key={h.id} className="py-3 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleHabitToday(h.id)}
                      className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <span
                        className="w-5 h-5 rounded-full border flex items-center justify-center shrink-0"
                        style={
                          done
                            ? { backgroundColor: section.color, borderColor: section.color, color: '#fff' }
                            : { borderColor: '#CFC0BC' }
                        }
                      >
                        {done ? <Check className="w-3 h-3" /> : null}
                      </span>
                      <div className="min-w-0">
                        <p className={`text-sm truncate ${done ? 'line-through text-[#756568]' : 'text-[#2F2427]'}`}>
                          {h.name}
                        </p>
                        <p className="text-xs text-[#756568]">
                          {h.frequency} · {streak} streak
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteHabit(h.id)}
                      className="p-1.5 rounded-lg text-[#756568] hover:text-[#A8485D] cursor-pointer"
                      aria-label="Delete habit"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="bg-white rounded-3xl border border-[#E9DFDC] p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="font-serif text-2xl font-medium text-[#2F2427]">
              {journalSectionTitle(section.type)}
            </h2>
            <button
              type="button"
              onClick={openAddJournal}
              className="text-xs font-medium text-[#96455E] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New entry
            </button>
          </div>
          <div className="relative mb-4">
            <Search className="w-3.5 h-3.5 text-[#9A8A8D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={journalSearch}
              onChange={(e) => setJournalSearch(e.target.value)}
              placeholder="Search entries..."
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#E5D7D4] text-xs focus:outline-none focus:border-[#B45A76]"
            />
          </div>
          {sectionJournals.length === 0 ? (
            <p className="text-sm text-[#756568] py-4">
              No entries yet. Write your first reflection anytime.
            </p>
          ) : (
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {sectionJournals.map((j) => (
                <div key={j.id} className="p-4 rounded-2xl bg-[#FCF9F8] border border-[#F0E6E3]">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#2F2427]">{j.title}</p>
                      <p className="text-[11px] text-[#756568] mt-0.5">
                        {formatReadableDate(j.date)}
                        {j.mood ? ` · ${j.mood}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditJournal(j)}
                        className="p-1 text-[#756568] hover:text-[#2F2427] cursor-pointer"
                        aria-label="Edit entry"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteJournal(j.id)}
                        className="p-1 text-[#756568] hover:text-[#A8485D] cursor-pointer"
                        aria-label="Delete entry"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-[#594A4E] mt-2 leading-relaxed whitespace-pre-wrap">
                    {j.content}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <Modal
        open={goalModal}
        onClose={() => setGoalModal(false)}
        title={editingGoal ? 'Update goal' : `Add goal to ${section.name}`}
      >
        <form onSubmit={submitGoal} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-1.5">Goal title</label>
            <input
              type="text"
              required
              value={gTitle}
              onChange={(e) => setGTitle(e.target.value)}
              placeholder="e.g. Finish thesis draft"
              className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#756568] mb-1.5">Current</label>
              <input
                type="number"
                min="0"
                step="any"
                value={gCurrent}
                onChange={(e) => setGCurrent(e.target.value)}
                className="w-full rounded-xl border border-[#E5D7D4] px-3 py-2.5 text-sm font-mono focus:outline-none focus:border-[#B45A76]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#756568] mb-1.5">Target</label>
              <input
                type="number"
                required
                min="1"
                step="any"
                value={gTarget}
                onChange={(e) => setGTarget(e.target.value)}
                className="w-full rounded-xl border border-[#E5D7D4] px-3 py-2.5 text-sm font-mono focus:outline-none focus:border-[#B45A76]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#756568] mb-1.5">Unit</label>
              <input
                type="text"
                value={gUnit}
                onChange={(e) => setGUnit(e.target.value)}
                placeholder="chapters"
                className="w-full rounded-xl border border-[#E5D7D4] px-3 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-1.5">Due date (optional)</label>
            <input
              type="date"
              value={gDue}
              onChange={(e) => setGDue(e.target.value)}
              className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setGoalModal(false)}
              className="px-4 py-2.5 rounded-xl text-sm text-[#756568] hover:bg-[#F6F1EE] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-sm font-medium text-white cursor-pointer"
              style={{ backgroundColor: section.color }}
            >
              Save goal
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={itemModal}
        onClose={() => setItemModal(false)}
        title={editingItem ? 'Edit item' : `Add to ${iGroup}`}
      >
        <form onSubmit={submitItem} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-1.5">Group</label>
            <select
              value={iGroup}
              onChange={(e) => setIGroup(e.target.value)}
              className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#B45A76]"
            >
              {groups.map((grp) => (
                <option key={grp} value={grp}>
                  {grp}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-1.5">Title</label>
            <input
              type="text"
              required
              value={iTitle}
              onChange={(e) => setITitle(e.target.value)}
              placeholder="Write a clear title..."
              className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#756568] mb-1.5">Details (optional)</label>
              <input
                type="text"
                value={iSubtitle}
                onChange={(e) => setISubtitle(e.target.value)}
                placeholder="Note or context"
                className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#756568] mb-1.5">Status (optional)</label>
              <input
                type="text"
                value={iStatus}
                onChange={(e) => setIStatus(e.target.value)}
                placeholder="e.g. In progress"
                className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#756568] mb-1.5">Date (optional)</label>
              <input
                type="date"
                value={iDate}
                onChange={(e) => setIDate(e.target.value)}
                className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
              />
            </div>
            {section.type === 'faith' ? (
              <div>
                <label className="block text-xs font-medium text-[#756568] mb-1.5">Prayer time</label>
                <input
                  type="time"
                  value={iTime}
                  onChange={(e) => setITime(e.target.value)}
                  className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
                />
              </div>
            ) : showAmountField ? (
              <div>
                <label className="block text-xs font-medium text-[#756568] mb-1.5">Amount (MWK)</label>
                <input
                  type="number"
                  min="0"
                  value={iAmount}
                  onChange={(e) => setIAmount(e.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-[#B45A76]"
                />
              </div>
            ) : null}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setItemModal(false)}
              className="px-4 py-2.5 rounded-xl text-sm text-[#756568] hover:bg-[#F6F1EE] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-sm font-medium text-white cursor-pointer"
              style={{ backgroundColor: section.color }}
            >
              Save
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={habitModal} onClose={() => setHabitModal(false)} title="Add habit">
        <form onSubmit={submitHabit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-1.5">Habit name</label>
            <input
              type="text"
              required
              value={hName}
              onChange={(e) => setHName(e.target.value)}
              placeholder="e.g. Morning devotional"
              className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-1.5">Frequency</label>
            <select
              value={hFreq}
              onChange={(e) => setHFreq(e.target.value as HabitFrequency)}
              className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#B45A76]"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setHabitModal(false)}
              className="px-4 py-2.5 rounded-xl text-sm text-[#756568] hover:bg-[#F6F1EE] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-sm font-medium text-white cursor-pointer"
              style={{ backgroundColor: section.color }}
            >
              Save habit
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={journalModal}
        onClose={() => setJournalModal(false)}
        title={editingJournal ? 'Edit entry' : `New ${journalSectionTitle(section.type).toLowerCase()} entry`}
      >
        <form onSubmit={submitJournal} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#756568] mb-1.5">Title</label>
              <input
                type="text"
                value={jTitle}
                onChange={(e) => setJTitle(e.target.value)}
                placeholder="A gentle title..."
                className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#756568] mb-1.5">Date</label>
              <input
                type="date"
                value={jDate}
                onChange={(e) => setJDate(e.target.value)}
                className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
              />
            </div>
          </div>
          {section.type === 'health' ? (
            <div>
              <label className="block text-xs font-medium text-[#756568] mb-1.5">Mood</label>
              <select
                value={jMood}
                onChange={(e) => setJMood(e.target.value)}
                className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#B45A76]"
              >
                <option value="">Optional mood...</option>
                {MOODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-1.5">Entry</label>
            <textarea
              rows={5}
              required
              value={jContent}
              onChange={(e) => setJContent(e.target.value)}
              placeholder="Write freely..."
              className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setJournalModal(false)}
              className="px-4 py-2.5 rounded-xl text-sm text-[#756568] hover:bg-[#F6F1EE] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-sm font-medium text-white cursor-pointer"
              style={{ backgroundColor: section.color }}
            >
              Save entry
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
