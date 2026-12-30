/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Menu, Download } from 'lucide-react';
import {
  AppSettings,
  BudgetCategory,
  CalendarEvent,
  Countdown,
  Goal,
  Habit,
  JournalEntry,
  NavView,
  PlannerData,
  SavingsGoal,
  SectionConfig,
  SectionListItem,
  Transaction,
  VisionItem,
  WellnessDailyLog,
  GratitudeNote,
} from './types/planner';
import {
  clearAllVisionPhotos,
  exportFullBackupJson,
  loadPlannerData,
  savePlannerData,
} from './lib/storage';
import { buildSampleData, COLOR_SWATCHES, createEmptyPlannerData, SECTION_ICON_OPTIONS } from './lib/defaults';
import { todayIso } from './lib/dates';
import { Butterflies } from './components/Butterflies';
import { Sidebar, MobileBottomNav } from './components/Sidebar';
import { OverviewView } from './components/OverviewView';
import { Calendar2027View } from './components/Calendar2027View';
import { FinancesView } from './components/FinancesView';
import { SectionView } from './components/SectionView';
import { VisionBoardView } from './components/VisionBoardView';
import { GratitudeBoxView } from './components/GratitudeBoxView';
import { HabitsView } from './components/HabitsView';
import { JournalsView } from './components/JournalsView';
import { SettingsView } from './components/SettingsView';
import { Modal } from './components/Modal';
import { SectionIcon } from './components/SectionIcon';

function upsertById<T extends { id: string }>(list: T[], item: T): T[] {
  const idx = list.findIndex((x) => x.id === item.id);
  if (idx === -1) return [...list, item];
  const next = list.slice();
  next[idx] = item;
  return next;
}

export default function App() {
  const [data, setData] = useState<PlannerData>(() => loadPlannerData());
  const [activeView, setActiveView] = useState<NavView>('overview');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Quick add/edit section modal
  const [sectionModalOpen, setSectionModalOpen] = useState(false);
  const [editingSection, setEditingSection] = useState<SectionConfig | null>(null);
  const [secName, setSecName] = useState('');
  const [secDesc, setSecDesc] = useState('');
  const [secColor, setSecColor] = useState(COLOR_SWATCHES[0].value);
  const [secIcon, setSecIcon] = useState('star');

  useEffect(() => {
    savePlannerData(data);
  }, [data]);

  const showNotice = (message: string) => {
    setNotice(message);
    window.setTimeout(() => {
      setNotice((prev) => (prev === message ? null : prev));
    }, 3200);
  };

  const accent = data.settings.accentColor || '#B45A76';

  const updateSettings = (patch: Partial<AppSettings>) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  // Sections
  const saveSection = (section: SectionConfig) => {
    setData((prev) => ({
      ...prev,
      sections: upsertById(prev.sections, section),
    }));
  };

  const reorderSection = (id: string, dir: 'up' | 'down') => {
    setData((prev) => {
      const sorted = prev.sections.slice().sort((a, b) => a.order - b.order);
      const idx = sorted.findIndex((s) => s.id === id);
      if (idx === -1) return prev;
      const swapIdx = dir === 'up' ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= sorted.length) return prev;
      const temp = sorted[idx];
      sorted[idx] = sorted[swapIdx];
      sorted[swapIdx] = temp;
      return {
        ...prev,
        sections: sorted.map((s, i) => ({ ...s, order: i })),
      };
    });
  };

  const deleteSection = (id: string) => {
    setData((prev) => ({
      ...prev,
      sections: prev.sections.filter((s) => s.id !== id),
    }));
    if (activeView === `section:${id}`) setActiveView('overview');
    showNotice('Section removed.');
  };

  const openAddSectionModal = () => {
    setEditingSection(null);
    setSecName('');
    setSecDesc('');
    setSecColor(COLOR_SWATCHES[0].value);
    setSecIcon('star');
    setSectionModalOpen(true);
  };

  const openEditSectionModal = (sec: SectionConfig) => {
    setEditingSection(sec);
    setSecName(sec.name);
    setSecDesc(sec.description);
    setSecColor(sec.color);
    setSecIcon(sec.icon);
    setSectionModalOpen(true);
  };

  const submitSectionModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!secName.trim()) return;
    if (editingSection) {
      saveSection({
        ...editingSection,
        name: secName.trim(),
        description: secDesc.trim() || 'Custom life section.',
        color: secColor,
        icon: secIcon,
      });
    } else {
      const newSec: SectionConfig = {
        id: `custom-${Date.now()}`,
        name: secName.trim(),
        description: secDesc.trim() || 'Custom life section.',
        color: secColor,
        icon: secIcon,
        type: 'custom',
        order: data.sections.length,
        visible: true,
      };
      saveSection(newSec);
      setActiveView(`section:${newSec.id}`);
    }
    setSectionModalOpen(false);
  };

  // Goals
  const saveGoal = (g: Goal) => setData((p) => ({ ...p, goals: upsertById(p.goals, g) }));
  const deleteGoal = (id: string) => setData((p) => ({ ...p, goals: p.goals.filter((x) => x.id !== id) }));

  // Habits
  const saveHabit = (h: Habit) => setData((p) => ({ ...p, habits: upsertById(p.habits, h) }));
  const deleteHabit = (id: string) => setData((p) => ({ ...p, habits: p.habits.filter((x) => x.id !== id) }));
  const toggleHabitDate = (habitId: string, isoDate: string) => {
    setData((p) => ({
      ...p,
      habits: p.habits.map((h) => {
        if (h.id !== habitId) return h;
        const exists = h.completedDates.includes(isoDate);
        return {
          ...h,
          completedDates: exists
            ? h.completedDates.filter((d) => d !== isoDate)
            : [...h.completedDates, isoDate],
        };
      }),
    }));
  };

  // Events
  const saveEvent = (ev: CalendarEvent) => setData((p) => ({ ...p, events: upsertById(p.events, ev) }));
  const deleteEvent = (id: string) => setData((p) => ({ ...p, events: p.events.filter((x) => x.id !== id) }));

  // Finances
  const saveTx = (tx: Transaction) => setData((p) => ({ ...p, transactions: upsertById(p.transactions, tx) }));
  const deleteTx = (id: string) => setData((p) => ({ ...p, transactions: p.transactions.filter((x) => x.id !== id) }));
  const saveCategory = (cat: BudgetCategory) =>
    setData((p) => ({ ...p, budgetCategories: upsertById(p.budgetCategories, cat) }));
  const deleteCategory = (id: string) =>
    setData((p) => ({ ...p, budgetCategories: p.budgetCategories.filter((x) => x.id !== id) }));
  const saveSavingsGoal = (sg: SavingsGoal) =>
    setData((p) => ({ ...p, savingsGoals: upsertById(p.savingsGoals, sg) }));
  const deleteSavingsGoal = (id: string) =>
    setData((p) => ({ ...p, savingsGoals: p.savingsGoals.filter((x) => x.id !== id) }));

  // Items / Journals / Wellness
  const saveItem = (it: SectionListItem) => setData((p) => ({ ...p, items: upsertById(p.items, it) }));
  const deleteItem = (id: string) => setData((p) => ({ ...p, items: p.items.filter((x) => x.id !== id) }));
  const saveJournal = (j: JournalEntry) => setData((p) => ({ ...p, journals: upsertById(p.journals, j) }));
  const deleteJournal = (id: string) => setData((p) => ({ ...p, journals: p.journals.filter((x) => x.id !== id) }));
  const saveWellnessLog = (log: WellnessDailyLog) =>
    setData((p) => ({
      ...p,
      wellnessLogs: { ...p.wellnessLogs, [log.date]: log },
    }));

  // Countdowns
  const saveCountdown = (cd: Countdown) =>
    setData((p) => ({ ...p, countdowns: upsertById(p.countdowns, cd) }));
  const deleteCountdown = (id: string) =>
    setData((p) => ({ ...p, countdowns: p.countdowns.filter((x) => x.id !== id) }));

  // Vision Board
  const saveVisionItem = (item: VisionItem) =>
    setData((p) => ({ ...p, visionItems: upsertById(p.visionItems, item) }));
  const deleteVisionItem = (id: string) =>
    setData((p) => ({ ...p, visionItems: p.visionItems.filter((x) => x.id !== id) }));

  // Gratitude Box
  const addGratitude = (text: string, color?: string) => {
    const sizes: Array<'sm' | 'md' | 'lg'> = ['sm', 'md', 'lg'];
    const note: GratitudeNote = {
      id: `gr-${Date.now()}`,
      text,
      date: todayIso(),
      color: color || ['#FBE3EB', '#F6ECE9', '#FCEEF3', '#F2E8EC'][data.gratitudeNotes.length % 4],
      size: text.length > 52 ? 'lg' : text.length < 28 ? 'sm' : sizes[data.gratitudeNotes.length % 3],
    };
    setData((p) => ({ ...p, gratitudeNotes: [note, ...p.gratitudeNotes] }));
    showNotice('Added to your Gratitude Box.');
  };
  const updateGratitude = (note: GratitudeNote) =>
    setData((p) => ({ ...p, gratitudeNotes: upsertById(p.gratitudeNotes, note) }));
  const deleteGratitude = (id: string) =>
    setData((p) => ({ ...p, gratitudeNotes: p.gratitudeNotes.filter((x) => x.id !== id) }));

  const handleLoadSamples = () => {
    setData(buildSampleData());
    showNotice('Optional sample entries added — edit or clear them anytime.');
  };

  const handleClearAll = async () => {
    await clearAllVisionPhotos();
    setData(createEmptyPlannerData());
    setActiveView('overview');
    showNotice('All entries cleared back to a fresh canvas.');
  };

  const handleQuickBackup = async () => {
    await exportFullBackupJson(data);
    updateSettings({ lastExportedAt: new Date().toISOString() });
    showNotice('Backup file downloaded.');
  };

  const currentSection = activeView.startsWith('section:')
    ? data.sections.find((s) => `section:${s.id}` === activeView)
    : undefined;

  const pageLabel = (() => {
    if (activeView === 'overview') return 'Overview';
    if (activeView === 'calendar') return '2027 Calendar';
    if (activeView === 'habits') return 'Habits & Streaks';
    if (activeView === 'journals') return 'Journals';
    if (activeView === 'vision') return 'Vision Board';
    if (activeView === 'gratitude') return 'Gratitude Box';
    if (activeView === 'settings') return 'Customize & Backup';
    return currentSection?.name || 'Overview';
  })();

  return (
    <div className="min-h-screen bg-[#FAF8F6] text-[#2F2427] flex relative">
      <Butterflies enabled={data.settings.showButterflies} />

      <Sidebar
        appTitle={data.settings.appTitle}
        activeView={activeView}
        onNavigate={(v) => {
          setActiveView(v);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        sections={data.sections}
        accentColor={accent}
        mobileDrawerOpen={mobileDrawerOpen}
        onCloseMobileDrawer={() => setMobileDrawerOpen(false)}
        onOpenAddSection={openAddSectionModal}
      />

      <div className="flex-1 min-w-0 flex flex-col relative z-10">
        {/* Compact Top Header */}
        <header className="sticky top-0 z-20 h-[52px] lg:h-[60px] bg-[#FAF8F6]/90 backdrop-blur-md border-b border-[#E9DFDC] px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden min-w-[40px] min-h-[40px] -ml-2 flex items-center justify-center rounded-xl text-[#2F2427] hover:bg-[#F1E8E6] cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-serif text-xl lg:text-2xl font-medium text-[#2F2427] truncate">
              {pageLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={handleQuickBackup}
            className="min-h-[36px] px-3.5 rounded-xl text-xs font-medium bg-white border border-[#E5D7D4] text-[#2F2427] hover:bg-[#FDF2F5] hover:border-[#E2BFCF] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            title="Download full JSON backup"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Backup</span>
          </button>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-10 py-6 lg:py-9 pb-24 lg:pb-12">
          {activeView === 'overview' ? (
            <OverviewView
              data={data}
              onNavigate={(v) => {
                setActiveView(v);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onToggleHabitToday={(id) => toggleHabitDate(id, todayIso())}
              onAddGratitude={(text) => addGratitude(text)}
              onSaveCountdown={saveCountdown}
              onDeleteCountdown={deleteCountdown}
              onLoadSamples={handleLoadSamples}
              onQuickAddEvent={saveEvent}
            />
          ) : activeView === 'calendar' ? (
            <Calendar2027View
              events={data.events}
              sections={data.sections}
              accentColor={accent}
              onSaveEvent={saveEvent}
              onDeleteEvent={deleteEvent}
            />
          ) : activeView === 'habits' ? (
            <HabitsView
              habits={data.habits}
              sections={data.sections}
              accentColor={accent}
              onSaveHabit={saveHabit}
              onToggleHabitDate={toggleHabitDate}
              onDeleteHabit={deleteHabit}
            />
          ) : activeView === 'journals' ? (
            <JournalsView
              journals={data.journals}
              sections={data.sections}
              accentColor={accent}
              onSaveJournal={saveJournal}
              onDeleteJournal={deleteJournal}
            />
          ) : activeView === 'vision' ? (
            <VisionBoardView
              items={data.visionItems}
              accentColor={accent}
              onSaveItem={saveVisionItem}
              onDeleteItem={deleteVisionItem}
            />
          ) : activeView === 'gratitude' ? (
            <GratitudeBoxView
              notes={data.gratitudeNotes}
              accentColor={accent}
              onAddNote={addGratitude}
              onUpdateNote={updateGratitude}
              onDeleteNote={deleteGratitude}
            />
          ) : activeView === 'settings' ? (
            <SettingsView
              data={data}
              onUpdateSettings={updateSettings}
              onSaveSection={saveSection}
              onReorderSection={reorderSection}
              onDeleteSection={deleteSection}
              onReplaceAllData={setData}
              onLoadSamples={handleLoadSamples}
              onClearAll={handleClearAll}
              onShowNotice={showNotice}
            />
          ) : currentSection?.type === 'finances' ? (
            <FinancesView
              categories={data.budgetCategories}
              transactions={data.transactions}
              savingsGoals={data.savingsGoals}
              sectionGoals={data.goals.filter((g) => g.sectionId === currentSection.id)}
              accentColor={currentSection.color || accent}
              onSaveTransaction={saveTx}
              onDeleteTransaction={deleteTx}
              onSaveCategory={saveCategory}
              onDeleteCategory={deleteCategory}
              onSaveSavingsGoal={saveSavingsGoal}
              onDeleteSavingsGoal={deleteSavingsGoal}
              onSaveGoal={saveGoal}
              onDeleteGoal={deleteGoal}
            />
          ) : currentSection ? (
            <SectionView
              section={currentSection}
              goals={data.goals}
              habits={data.habits}
              items={data.items}
              journals={data.journals}
              wellnessLogs={data.wellnessLogs}
              birthdayDate={data.settings.birthdayDate}
              onSaveGoal={saveGoal}
              onDeleteGoal={deleteGoal}
              onSaveHabit={saveHabit}
              onToggleHabitToday={(id) => toggleHabitDate(id, todayIso())}
              onDeleteHabit={deleteHabit}
              onSaveItem={saveItem}
              onDeleteItem={deleteItem}
              onSaveJournal={saveJournal}
              onDeleteJournal={deleteJournal}
              onSaveWellnessLog={saveWellnessLog}
              onEditSection={() => openEditSectionModal(currentSection)}
            />
          ) : null}
        </main>
      </div>

      <MobileBottomNav
        activeView={activeView}
        onNavigate={(v) => {
          setActiveView(v);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenMenu={() => setMobileDrawerOpen(true)}
        accentColor={accent}
      />

      {/* Quiet Toast Feedback */}
      {notice ? (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-40 bg-[#2F2427] text-white text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-lg soft-reveal"
        >
          {notice}
        </div>
      ) : null}

      {/* Quick Add/Edit Section Modal */}
      <Modal
        open={sectionModalOpen}
        onClose={() => setSectionModalOpen(false)}
        title={editingSection ? 'Edit section' : 'Add a new section'}
      >
        <form onSubmit={submitSectionModal} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-1.5">Name</label>
            <input
              type="text"
              required
              value={secName}
              onChange={(e) => setSecName(e.target.value)}
              placeholder="e.g. Creativity & Craft"
              className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-1.5">Description</label>
            <input
              type="text"
              value={secDesc}
              onChange={(e) => setSecDesc(e.target.value)}
              placeholder="What belongs in this space?"
              className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-2">Colour</label>
            <div className="flex flex-wrap gap-2">
              {COLOR_SWATCHES.map((sw) => (
                <button
                  key={sw.value}
                  type="button"
                  onClick={() => setSecColor(sw.value)}
                  className={`w-8 h-8 rounded-full cursor-pointer transition-transform ${
                    secColor === sw.value ? 'ring-2 ring-offset-2 ring-[#2F2427] scale-105' : ''
                  }`}
                  style={{ backgroundColor: sw.value }}
                  aria-label={sw.name}
                />
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-2">Icon</label>
            <div className="grid grid-cols-8 gap-2">
              {SECTION_ICON_OPTIONS.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  onClick={() => setSecIcon(ic)}
                  className={`w-9 h-9 rounded-xl flex items-center justify-center border cursor-pointer ${
                    secIcon === ic
                      ? 'bg-[#FDF2F5] border-[#B45A76] text-[#96455E]'
                      : 'border-[#EFE6E3] text-[#756568] hover:bg-[#F6F1EE]'
                  }`}
                  aria-label={ic}
                >
                  <SectionIcon name={ic} className="w-4 h-4" />
                </button>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSectionModalOpen(false)}
              className="px-4 py-2.5 rounded-xl text-sm text-[#756568] hover:bg-[#F6F1EE] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-sm font-medium text-white cursor-pointer"
              style={{ backgroundColor: accent }}
            >
              Save
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
