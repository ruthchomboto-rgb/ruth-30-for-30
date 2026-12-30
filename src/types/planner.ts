export type BuiltinSectionType =
  | 'finances'
  | 'faith'
  | 'career'
  | 'travel'
  | 'health'
  | 'business'
  | 'school'
  | 'home'
  | 'growth'
  | 'birthday'
  | 'custom';

export type NavView =
  | 'overview'
  | 'calendar'
  | 'vision'
  | 'habits'
  | 'journals'
  | 'gratitude'
  | 'settings'
  | `section:${string}`;

export type HabitFrequency = 'daily' | 'weekly' | 'monthly';

export type JournalKind = 'prayer' | 'mood' | 'thesis' | 'reflection' | 'note';

export interface SectionConfig {
  id: string;
  name: string;
  description: string;
  color: string;
  icon: string;
  type: BuiltinSectionType;
  order: number;
  visible: boolean;
}

export interface Goal {
  id: string;
  sectionId: string;
  title: string;
  current: number;
  target: number;
  unit: string;
  dueDate?: string;
  notes?: string;
}

export interface Habit {
  id: string;
  sectionId: string;
  name: string;
  frequency: HabitFrequency;
  targetPerPeriod: number;
  completedDates: string[]; // ISO yyyy-mm-dd
  color?: string;
  notes?: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // yyyy-mm-dd
  time?: string; // HH:mm
  sectionId: string;
  location?: string;
  notes?: string;
}

export interface BudgetCategory {
  id: string;
  name: string;
  monthlyLimit: number;
  color: string;
  type: 'expense' | 'income';
}

export interface Transaction {
  id: string;
  type: 'income' | 'expense';
  categoryId: string;
  amount: number;
  date: string; // yyyy-mm-dd
  note: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  currentAmount: number;
  targetAmount: number;
  targetDate?: string;
  notes?: string;
}

export interface JournalEntry {
  id: string;
  sectionId: string;
  kind: JournalKind;
  title: string;
  content: string;
  date: string; // yyyy-mm-dd
  mood?: string;
  answered?: boolean;
}

export interface SectionListItem {
  id: string;
  sectionId: string;
  group: string;
  title: string;
  subtitle?: string;
  status?: string;
  amount?: number;
  amountSecondary?: number;
  date?: string;
  time?: string;
  completed?: boolean;
  notes?: string;
  meta?: Record<string, string>;
}

export interface WellnessDailyLog {
  date: string; // yyyy-mm-dd
  waterGlasses: number;
  waterGoal: number;
  sleepHours: number;
  mood: string;
  mealsNote: string;
  exerciseNote: string;
}

export interface Countdown {
  id: string;
  title: string;
  date: string; // yyyy-mm-dd
  sectionId: string;
  note?: string;
}

export interface VisionItem {
  id: string;
  title: string;
  caption: string;
  category: string;
  imageUrl?: string; // Built-in path or inline thumbnail
  hasDbBlob?: boolean; // Full uploaded photo stored in IndexedDB
  dateAdded: string;
}

export interface GratitudeNote {
  id: string;
  text: string;
  date: string; // yyyy-mm-dd
  color: string;
  size: 'sm' | 'md' | 'lg';
}

export interface AppSettings {
  ownerName: string;
  appTitle: string;
  tagline: string;
  showButterflies: boolean;
  accentColor: string;
  birthdayDate: string; // yyyy-mm-dd
  currencyCode: string;
  lastExportedAt?: string;
}

export interface PlannerData {
  version: number;
  updatedAt: string;
  settings: AppSettings;
  sections: SectionConfig[];
  goals: Goal[];
  habits: Habit[];
  events: CalendarEvent[];
  budgetCategories: BudgetCategory[];
  transactions: Transaction[];
  savingsGoals: SavingsGoal[];
  journals: JournalEntry[];
  items: SectionListItem[];
  wellnessLogs: Record<string, WellnessDailyLog>;
  countdowns: Countdown[];
  visionItems: VisionItem[];
  gratitudeNotes: GratitudeNote[];
}
