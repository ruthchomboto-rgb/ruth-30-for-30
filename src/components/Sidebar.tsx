import {
  LayoutGrid,
  CalendarDays,
  Image as ImageIcon,
  CheckSquare,
  BookText,
  Sparkles,
  Settings,
  Menu,
  X,
  Plus,
  Wallet,
} from 'lucide-react';
import { NavView, SectionConfig } from '../types/planner';
import { SectionIcon } from './SectionIcon';

interface SidebarProps {
  appTitle: string;
  activeView: NavView;
  onNavigate: (view: NavView) => void;
  sections: SectionConfig[];
  accentColor: string;
  mobileDrawerOpen: boolean;
  onCloseMobileDrawer: () => void;
  onOpenAddSection: () => void;
}

const CORE_NAV: Array<{ id: NavView; label: string; icon: typeof LayoutGrid }> = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'calendar', label: '2027 Calendar', icon: CalendarDays },
  { id: 'habits', label: 'Habits & Streaks', icon: CheckSquare },
  { id: 'journals', label: 'Journals', icon: BookText },
  { id: 'vision', label: 'Vision Board', icon: ImageIcon },
  { id: 'gratitude', label: 'Gratitude Box', icon: Sparkles },
];

export function Sidebar({
  appTitle,
  activeView,
  onNavigate,
  sections,
  accentColor,
  mobileDrawerOpen,
  onCloseMobileDrawer,
  onOpenAddSection,
}: SidebarProps) {
  const visibleSections = sections
    .filter((s) => s.visible)
    .sort((a, b) => a.order - b.order);

  const handleSelect = (view: NavView) => {
    onNavigate(view);
    onCloseMobileDrawer();
  };

  const navContent = (
    <div className="flex flex-col h-full bg-[#FCF9F7] border-r border-[#E9DFDC]">
      <div className="px-6 pt-7 pb-5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => handleSelect('overview')}
          className="text-left cursor-pointer group"
        >
          <span className="font-serif text-[26px] leading-none font-semibold tracking-tight text-[#2F2427] block">
            {appTitle}
          </span>
          <span className="text-xs text-[#756568] mt-1.5 block">
            2027 Season · Private Sanctuary
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobileDrawer}
          className="lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-[#756568] hover:bg-[#F2EAE7] cursor-pointer"
          aria-label="Close menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-6 space-y-6" aria-label="Main navigation">
        <div className="space-y-0.5">
          {CORE_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white text-[#2F2427] font-medium border border-[#E9DFDC]'
                    : 'text-[#6E5E61] hover:text-[#2F2427] hover:bg-[#F4ECE9]'
                }`}
              >
                <Icon
                  className="w-4 h-4 shrink-0"
                  style={active ? { color: accentColor } : undefined}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div>
          <div className="flex items-center justify-between px-3 mb-2">
            <span className="text-xs font-medium text-[#756568]">Life Sections</span>
            <button
              type="button"
              onClick={() => {
                onCloseMobileDrawer();
                onOpenAddSection();
              }}
              className="min-w-[28px] min-h-[28px] flex items-center justify-center rounded-lg text-[#756568] hover:text-[#2F2427] hover:bg-[#F4ECE9] cursor-pointer"
              title="Add new section"
              aria-label="Add new section"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-0.5">
            {visibleSections.map((sec) => {
              const viewId: NavView = `section:${sec.id}`;
              const active = activeView === viewId;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => handleSelect(viewId)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white text-[#2F2427] font-medium border border-[#E9DFDC]'
                      : 'text-[#6E5E61] hover:text-[#2F2427] hover:bg-[#F4ECE9]'
                  }`}
                >
                  <span
                    className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: `${sec.color}1C`,
                      color: sec.color,
                    }}
                  >
                    <SectionIcon name={sec.icon} className="w-3.5 h-3.5" />
                  </span>
                  <span className="truncate">{sec.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      <div className="p-3 border-t border-[#E9DFDC]">
        <button
          type="button"
          onClick={() => handleSelect('settings')}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors cursor-pointer whitespace-nowrap ${
            activeView === 'settings'
              ? 'bg-white text-[#2F2427] font-medium border border-[#E9DFDC]'
              : 'text-[#6E5E61] hover:text-[#2F2427] hover:bg-[#F4ECE9]'
          }`}
        >
          <Settings className="w-4 h-4 shrink-0" />
          <span>Customize & Backup</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-[260px] shrink-0 h-screen sticky top-0 z-20">
        {navContent}
      </aside>

      {mobileDrawerOpen ? (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-[#2F2427]/30 backdrop-blur-[2px]"
            onClick={onCloseMobileDrawer}
          />
          <div className="relative w-[280px] max-w-[85vw] h-full shadow-2xl soft-reveal">
            {navContent}
          </div>
        </div>
      ) : null}
    </>
  );
}

interface MobileBottomNavProps {
  activeView: NavView;
  onNavigate: (view: NavView) => void;
  onOpenMenu: () => void;
  accentColor: string;
}

export function MobileBottomNav({
  activeView,
  onNavigate,
  onOpenMenu,
  accentColor,
}: MobileBottomNavProps) {
  const financesActive = activeView === 'section:finances';
  const items = [
    { id: 'overview' as NavView, label: 'Home', icon: LayoutGrid, active: activeView === 'overview' },
    { id: 'calendar' as NavView, label: 'Calendar', icon: CalendarDays, active: activeView === 'calendar' },
    { id: 'section:finances' as NavView, label: 'Finances', icon: Wallet, active: financesActive },
    { id: 'gratitude' as NavView, label: 'Gratitude', icon: Sparkles, active: activeView === 'gratitude' },
  ];

  return (
    <nav
      className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E9DFDC] grid grid-cols-5 h-14 pb-safe"
      aria-label="Quick navigation"
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            className="flex flex-col items-center justify-center min-h-[44px] cursor-pointer transition-colors"
            style={{ color: item.active ? accentColor : '#756568' }}
          >
            <Icon className="w-[18px] h-[18px]" />
            <span className="text-[10px] font-medium mt-0.5 leading-none whitespace-nowrap">
              {item.label}
            </span>
          </button>
        );
      })}
      <button
        type="button"
        onClick={onOpenMenu}
        className="flex flex-col items-center justify-center min-h-[44px] text-[#756568] cursor-pointer"
        aria-label="Open all sections"
      >
        <Menu className="w-[18px] h-[18px]" />
        <span className="text-[10px] font-medium mt-0.5 leading-none whitespace-nowrap">
          Sections
        </span>
      </button>
    </nav>
  );
}
