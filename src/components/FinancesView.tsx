import { useMemo, useState } from 'react';
import {
  Plus,
  Download,
  Edit3,
  Trash2,
  Search,
} from 'lucide-react';
import {
  BudgetCategory,
  Goal,
  SavingsGoal,
  Transaction,
} from '../types/planner';
import {
  MONTH_SHORT,
  formatCompactMWK,
  formatMWK,
  formatReadableDate,
  todayIso,
} from '../lib/dates';
import { COLOR_SWATCHES } from '../lib/defaults';
import { exportTransactionsCsv } from '../lib/storage';
import { ProgressRing } from './ProgressRing';
import { Modal } from './Modal';

interface FinancesViewProps {
  categories: BudgetCategory[];
  transactions: Transaction[];
  savingsGoals: SavingsGoal[];
  sectionGoals: Goal[];
  accentColor: string;
  onSaveTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
  onSaveCategory: (cat: BudgetCategory) => void;
  onDeleteCategory: (id: string) => void;
  onSaveSavingsGoal: (goal: SavingsGoal) => void;
  onDeleteSavingsGoal: (id: string) => void;
  onSaveGoal: (goal: Goal) => void;
  onDeleteGoal: (id: string) => void;
}

export function FinancesView({
  categories,
  transactions,
  savingsGoals,
  accentColor,
  onSaveTransaction,
  onDeleteTransaction,
  onSaveCategory,
  onDeleteCategory,
  onSaveSavingsGoal,
  onDeleteSavingsGoal,
}: FinancesViewProps) {
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [search, setSearch] = useState('');

  const [txModal, setTxModal] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [txType, setTxType] = useState<'expense' | 'income'>('expense');
  const [txCategory, setTxCategory] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txDate, setTxDate] = useState(todayIso());
  const [txNote, setTxNote] = useState('');

  const [catModal, setCatModal] = useState(false);
  const [editingCat, setEditingCat] = useState<BudgetCategory | null>(null);
  const [catName, setCatName] = useState('');
  const [catType, setCatType] = useState<'expense' | 'income'>('expense');
  const [catLimit, setCatLimit] = useState('');
  const [catColor, setCatColor] = useState(COLOR_SWATCHES[0].value);

  const [savModal, setSavModal] = useState(false);
  const [editingSav, setEditingSav] = useState<SavingsGoal | null>(null);
  const [savName, setSavName] = useState('');
  const [savCurrent, setSavCurrent] = useState('');
  const [savTarget, setSavTarget] = useState('');
  const [savDate, setSavDate] = useState('');

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const monthScopedTx = useMemo(() => {
    if (selectedMonth === 'all') return transactions;
    return transactions.filter((t) => t.date.startsWith(selectedMonth));
  }, [transactions, selectedMonth]);

  const totalIncome = monthScopedTx
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = monthScopedTx
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);
  const balance = totalIncome - totalExpenses;

  const filteredTx = useMemo(() => {
    const q = search.trim().toLowerCase();
    return monthScopedTx
      .filter((t) => {
        if (typeFilter !== 'all' && t.type !== typeFilter) return false;
        if (q) {
          const catNameVal = categoryMap.get(t.categoryId)?.name || '';
          if (!`${t.note} ${catNameVal}`.toLowerCase().includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [monthScopedTx, typeFilter, search, categoryMap]);

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === 'expense'),
    [categories]
  );

  const categoryTotals = useMemo(() => {
    const sums = new Map<string, number>();
    for (const t of monthScopedTx) {
      if (t.type !== 'expense') continue;
      sums.set(t.categoryId, (sums.get(t.categoryId) || 0) + t.amount);
    }
    return expenseCategories
      .map((cat) => ({
        cat,
        spent: sums.get(cat.id) || 0,
      }))
      .sort((a, b) => b.spent - a.spent);
  }, [monthScopedTx, expenseCategories]);

  const totalBudgetLimit = expenseCategories.reduce((s, c) => s + (c.monthlyLimit || 0), 0);

  const donutSegments = useMemo(() => {
    const positive = categoryTotals.filter((x) => x.spent > 0);
    const total = positive.reduce((s, x) => s + x.spent, 0) || 1;
    let accum = 0;
    const r = 64;
    const circ = 2 * Math.PI * r;
    return positive.map((item) => {
      const frac = item.spent / total;
      const dash = frac * circ;
      const offset = -accum * circ;
      accum += frac;
      return { ...item, dash, circ, offset, pct: Math.round(frac * 100) };
    });
  }, [categoryTotals]);

  const monthlySeries = useMemo(() => {
    return MONTH_SHORT.map((label, idx) => {
      const key = `2027-${String(idx + 1).padStart(2, '0')}`;
      const income = transactions
        .filter((t) => t.type === 'income' && t.date.startsWith(key))
        .reduce((s, t) => s + t.amount, 0);
      const expense = transactions
        .filter((t) => t.type === 'expense' && t.date.startsWith(key))
        .reduce((s, t) => s + t.amount, 0);
      return { key, label, income, expense };
    });
  }, [transactions]);

  const maxMonthlyVal = Math.max(
    1,
    ...monthlySeries.map((m) => Math.max(m.income, m.expense))
  );

  const openAddTx = (presetType: 'expense' | 'income' = 'expense') => {
    setEditingTx(null);
    setTxType(presetType);
    const firstCat = categories.find((c) => c.type === presetType);
    setTxCategory(firstCat?.id || '');
    setTxAmount('');
    setTxDate(selectedMonth !== 'all' ? `${selectedMonth}-01` : todayIso());
    setTxNote('');
    setTxModal(true);
  };

  const openEditTx = (tx: Transaction) => {
    setEditingTx(tx);
    setTxType(tx.type);
    setTxCategory(tx.categoryId);
    setTxAmount(String(tx.amount));
    setTxDate(tx.date);
    setTxNote(tx.note);
    setTxModal(true);
  };

  const submitTx = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(txAmount);
    if (!Number.isFinite(num) || num <= 0 || !txDate) return;
    onSaveTransaction({
      id: editingTx ? editingTx.id : `tx-${Date.now()}`,
      type: txType,
      categoryId: txCategory || categories.find((c) => c.type === txType)?.id || '',
      amount: Math.round(num),
      date: txDate,
      note: txNote.trim(),
    });
    setTxModal(false);
  };

  const openAddCat = () => {
    setEditingCat(null);
    setCatName('');
    setCatType('expense');
    setCatLimit('');
    setCatColor(COLOR_SWATCHES[0].value);
    setCatModal(true);
  };

  const openEditCat = (cat: BudgetCategory) => {
    setEditingCat(cat);
    setCatName(cat.name);
    setCatType(cat.type);
    setCatLimit(cat.monthlyLimit ? String(cat.monthlyLimit) : '');
    setCatColor(cat.color);
    setCatModal(true);
  };

  const submitCat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    onSaveCategory({
      id: editingCat ? editingCat.id : `cat-${Date.now()}`,
      name: catName.trim(),
      type: catType,
      monthlyLimit: Math.max(0, Math.round(Number(catLimit) || 0)),
      color: catColor,
    });
    setCatModal(false);
  };

  const openAddSavings = () => {
    setEditingSav(null);
    setSavName('');
    setSavCurrent('0');
    setSavTarget('');
    setSavDate('');
    setSavModal(true);
  };

  const openEditSavings = (goal: SavingsGoal) => {
    setEditingSav(goal);
    setSavName(goal.name);
    setSavCurrent(String(goal.currentAmount));
    setSavTarget(String(goal.targetAmount));
    setSavDate(goal.targetDate || '');
    setSavModal(true);
  };

  const submitSavings = (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(savTarget);
    if (!savName.trim() || !Number.isFinite(target) || target <= 0) return;
    onSaveSavingsGoal({
      id: editingSav ? editingSav.id : `sg-${Date.now()}`,
      name: savName.trim(),
      currentAmount: Math.max(0, Math.round(Number(savCurrent) || 0)),
      targetAmount: Math.round(target),
      targetDate: savDate || undefined,
    });
    setSavModal(false);
  };

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    for (const m of MONTH_SHORT.map((_, i) => `2027-${String(i + 1).padStart(2, '0')}`)) {
      set.add(m);
    }
    for (const t of transactions) {
      if (t.date.length >= 7) set.add(t.date.slice(0, 7));
    }
    return Array.from(set).sort();
  }, [transactions]);

  return (
    <div className="space-y-8 soft-reveal">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-[36px] leading-tight font-medium text-[#2F2427]">
            Finances & MWK Budget
          </h1>
          <p className="text-sm text-[#756568] mt-1">
            Track income, spending, savings goals, and monthly trends in Malawi Kwacha.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => exportTransactionsCsv(transactions, categories)}
            className="px-4 py-2.5 rounded-xl text-sm font-medium text-[#2F2427] bg-white border border-[#E5D7D4] hover:bg-[#F6F1EE] flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => openAddTx('expense')}
            className="px-4 py-2.5 rounded-xl text-sm font-medium text-white flex items-center gap-2 cursor-pointer whitespace-nowrap hover:opacity-90 transition-opacity"
            style={{ backgroundColor: accentColor }}
          >
            <Plus className="w-4 h-4" />
            Log entry
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <label htmlFor="finance-month-select" className="text-xs text-[#756568]">
            Viewing period
          </label>
          <select
            id="finance-month-select"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="rounded-xl border border-[#E5D7D4] bg-white px-3 py-2 text-xs text-[#2F2427] focus:outline-none focus:border-[#B45A76]"
          >
            <option value="all">All recorded months</option>
            {availableMonths.map((ym) => (
              <option key={ym} value={ym}>
                {ym}
              </option>
            ))}
          </select>
        </div>
        <span className="text-xs text-[#756568] tabular-nums">
          Monthly expense budget total: {formatMWK(totalBudgetLimit)}
        </span>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-[#E9DFDC] p-5">
          <span className="text-xs text-[#756568]">Total income</span>
          <p className="font-mono text-2xl font-medium text-[#4A6B57] mt-2 tabular-nums">
            {formatMWK(totalIncome)}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#E9DFDC] p-5">
          <span className="text-xs text-[#756568]">Total expenses</span>
          <p className="font-mono text-2xl font-medium text-[#96455E] mt-2 tabular-nums">
            {formatMWK(totalExpenses)}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#E9DFDC] p-5">
          <span className="text-xs text-[#756568]">Remaining balance</span>
          <p className="font-mono text-2xl font-medium text-[#2F2427] mt-2 tabular-nums">
            {formatMWK(balance)}
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white rounded-3xl border border-[#E9DFDC] p-6">
          <h2 className="font-serif text-2xl font-medium text-[#2F2427]">
            Spending by category
          </h2>
          <p className="text-xs text-[#756568] mt-0.5 mb-5">
            {selectedMonth === 'all' ? 'All recorded expenses' : `Expenses in ${selectedMonth}`}
          </p>

          {donutSegments.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#756568]">
              Log an expense to see your category breakdown.
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-6">
              <div className="relative shrink-0" style={{ width: 164, height: 164 }}>
                <svg width={164} height={164} viewBox="0 0 164 164" className="-rotate-90">
                  <circle
                    cx={82}
                    cy={82}
                    r={64}
                    fill="none"
                    stroke="#F4ECE9"
                    strokeWidth={22}
                  />
                  {donutSegments.map((seg) => (
                    <circle
                      key={seg.cat.id}
                      cx={82}
                      cy={82}
                      r={64}
                      fill="none"
                      stroke={seg.cat.color}
                      strokeWidth={22}
                      strokeDasharray={`${seg.dash} ${seg.circ}`}
                      strokeDashoffset={seg.offset}
                    />
                  ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[11px] text-[#756568]">Total spent</span>
                  <span className="font-mono text-xs font-medium text-[#2F2427] mt-0.5 tabular-nums">
                    {formatCompactMWK(totalExpenses)}
                  </span>
                </div>
              </div>
              <div className="flex-1 w-full space-y-2.5">
                {donutSegments.slice(0, 6).map((seg) => (
                  <div key={seg.cat.id} className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: seg.cat.color }}
                      />
                      <span className="truncate text-[#2F2427]">{seg.cat.name}</span>
                    </div>
                    <span className="font-mono text-[#756568] tabular-nums shrink-0">
                      {seg.pct}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 bg-white rounded-3xl border border-[#E9DFDC] p-6">
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <h2 className="font-serif text-2xl font-medium text-[#2F2427]">
                Monthly flow (2027)
              </h2>
              <p className="text-xs text-[#756568] mt-0.5">
                Income compared with expenses across each month.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#756568] shrink-0">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#8CA896]" />
                Income
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#DF9BB0]" />
                Expenses
              </span>
            </div>
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="min-w-[460px] flex items-end justify-between gap-2 h-52 pt-4">
              {monthlySeries.map((m) => {
                const incH = m.income > 0 ? Math.max(4, Math.round((m.income / maxMonthlyVal) * 160)) : 2;
                const expH = m.expense > 0 ? Math.max(4, Math.round((m.expense / maxMonthlyVal) * 160)) : 2;
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setSelectedMonth(selectedMonth === m.key ? 'all' : m.key)}
                    title={`${m.label} 2027 — Income: ${formatMWK(m.income)} · Expenses: ${formatMWK(m.expense)}`}
                    className={`flex-1 flex flex-col items-center gap-2 rounded-xl py-1 cursor-pointer transition-colors ${
                      selectedMonth === m.key ? 'bg-[#FDF2F5]' : 'hover:bg-[#FAF5F3]'
                    }`}
                  >
                    <div className="flex items-end gap-1 h-40">
                      <div
                        className="w-2.5 sm:w-3 rounded-t-sm transition-all"
                        style={{
                          height: `${incH}px`,
                          backgroundColor: m.income > 0 ? '#8CA896' : '#F1E8E6',
                        }}
                      />
                      <div
                        className="w-2.5 sm:w-3 rounded-t-sm transition-all"
                        style={{
                          height: `${expH}px`,
                          backgroundColor: m.expense > 0 ? '#DF9BB0' : '#F1E8E6',
                        }}
                      />
                    </div>
                    <span className="text-[11px] text-[#756568]">{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-[26px] font-medium text-[#2F2427]">
              Savings goals
            </h2>
            <p className="text-xs text-[#756568] mt-0.5">
              Watch your MWK goals fill gently over time.
            </p>
          </div>
          <button
            type="button"
            onClick={openAddSavings}
            className="min-h-[38px] px-3.5 rounded-xl text-xs font-medium bg-[#FDF2F5] text-[#96455E] hover:bg-[#F7E0E7] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add goal
          </button>
        </div>

        {savingsGoals.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#E9DFDC] p-8 text-center text-sm text-[#756568]">
            Add a savings goal (emergency fund, travel, school fees, or your 30th birthday).
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {savingsGoals.map((g) => (
              <div
                key={g.id}
                className="bg-white rounded-2xl border border-[#E9DFDC] p-5 flex items-center gap-4"
              >
                <ProgressRing
                  value={g.currentAmount}
                  max={g.targetAmount}
                  size={74}
                  strokeWidth={6}
                  color={accentColor}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[#2F2427] truncate">{g.name}</p>
                  <p className="font-mono text-xs text-[#2F2427] mt-1 tabular-nums">
                    {formatMWK(g.currentAmount)}
                  </p>
                  <p className="font-mono text-[11px] text-[#756568] tabular-nums">
                    of {formatMWK(g.targetAmount)}
                  </p>
                  {g.targetDate ? (
                    <p className="text-[11px] text-[#756568] mt-1">
                      Target: {formatReadableDate(g.targetDate)}
                    </p>
                  ) : null}
                  <div className="flex items-center gap-2 mt-2">
                    <button
                      type="button"
                      onClick={() => openEditSavings(g)}
                      className="text-xs text-[#96455E] hover:underline cursor-pointer"
                    >
                      Update
                    </button>
                    <span className="text-[#D8CCC9]">·</span>
                    <button
                      type="button"
                      onClick={() => onDeleteSavingsGoal(g.id)}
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
        <div className="flex items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="font-serif text-2xl font-medium text-[#2F2427]">
              Budget categories
            </h2>
            <p className="text-xs text-[#756568] mt-0.5">
              Customize limits and colors for every income or expense category.
            </p>
          </div>
          <button
            type="button"
            onClick={openAddCat}
            className="min-h-[38px] px-3.5 rounded-xl text-xs font-medium bg-[#F6F1EE] text-[#2F2427] hover:bg-[#EDE4DF] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add category
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {categoryTotals.map(({ cat, spent }) => {
            const limit = cat.monthlyLimit || 0;
            const pct = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0;
            const over = limit > 0 && spent > limit;
            return (
              <div key={cat.id} className="p-4 rounded-2xl bg-[#FCF9F8] border border-[#F0E6E3]">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="text-sm font-medium text-[#2F2427] truncate">{cat.name}</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditCat(cat)}
                      className="min-w-[30px] min-h-[30px] flex items-center justify-center rounded-lg text-[#756568] hover:bg-white cursor-pointer"
                      aria-label={`Edit ${cat.name}`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCategory(cat.id)}
                      className="min-w-[30px] min-h-[30px] flex items-center justify-center rounded-lg text-[#756568] hover:text-[#A8485D] hover:bg-white cursor-pointer"
                      aria-label={`Delete ${cat.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="mt-2.5 flex items-baseline justify-between gap-2 font-mono text-xs tabular-nums">
                  <span className={over ? 'text-[#A8485D] font-medium' : 'text-[#2F2427]'}>
                    {formatMWK(spent)}
                  </span>
                  <span className="text-[#756568]">
                    {limit > 0 ? `/ ${formatMWK(limit)}` : 'No limit set'}
                  </span>
                </div>
                {limit > 0 ? (
                  <div className="mt-2 h-1.5 rounded-full bg-[#EFE6E3] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: over ? '#A8485D' : cat.color,
                      }}
                    />
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-white rounded-3xl border border-[#E9DFDC] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <h2 className="font-serif text-2xl font-medium text-[#2F2427]">
            Income & expenses ({filteredTx.length})
          </h2>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex items-center p-1 rounded-xl bg-[#F2EAE7]">
              {(['all', 'income', 'expense'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer transition-colors ${
                    typeFilter === t ? 'bg-white text-[#2F2427] shadow-sm' : 'text-[#756568]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#9A8A8D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search..."
                className="pl-8 pr-3 py-1.5 rounded-xl border border-[#E5D7D4] text-xs focus:outline-none focus:border-[#B45A76] w-40"
              />
            </div>
          </div>
        </div>

        {filteredTx.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#756568]">
            No entries yet. Click “Log entry” to record income or an expense in MWK.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[540px]">
              <thead>
                <tr className="border-b border-[#EFE6E3] text-xs text-[#756568]">
                  <th className="py-2.5 pr-4 font-medium">Date</th>
                  <th className="py-2.5 pr-4 font-medium">Category</th>
                  <th className="py-2.5 pr-4 font-medium">Note</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Amount</th>
                  <th className="py-2.5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4ECE9] text-sm">
                {filteredTx.map((tx) => {
                  const cat = categoryMap.get(tx.categoryId);
                  return (
                    <tr key={tx.id} className="hover:bg-[#FCF9F8]">
                      <td className="py-3 pr-4 text-xs text-[#756568] tabular-nums whitespace-nowrap">
                        {formatReadableDate(tx.date)}
                      </td>
                      <td className="py-3 pr-4 text-[#2F2427] whitespace-nowrap">
                        {cat?.name || 'Uncategorized'}
                      </td>
                      <td className="py-3 pr-4 text-[#6E5E61]">
                        {tx.note || '—'}
                      </td>
                      <td
                        className={`py-3 pr-4 font-mono text-xs text-right tabular-nums whitespace-nowrap font-medium ${
                          tx.type === 'income' ? 'text-[#4A6B57]' : 'text-[#96455E]'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'}{formatMWK(tx.amount)}
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditTx(tx)}
                          className="p-1.5 rounded-lg text-[#756568] hover:bg-[#F2EAE7] cursor-pointer mr-1"
                          aria-label="Edit transaction"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTransaction(tx.id)}
                          className="p-1.5 rounded-lg text-[#756568] hover:text-[#A8485D] hover:bg-[#FDF2F5] cursor-pointer"
                          aria-label="Delete transaction"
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
        )}
      </section>

      <Modal
        open={txModal}
        onClose={() => setTxModal(false)}
        title={editingTx ? 'Edit entry' : 'Log income or expense'}
      >
        <form onSubmit={submitTx} className="space-y-4">
          <div className="inline-flex w-full p-1 rounded-xl bg-[#F2EAE7]">
            <button
              type="button"
              onClick={() => {
                setTxType('expense');
                const first = categories.find((c) => c.type === 'expense');
                if (first) setTxCategory(first.id);
              }}
              className={`flex-1 py-2 rounded-lg text-sm font-medium cursor-pointer transition-colors ${
                txType === 'expense' ? 'bg-white text-[#2F2427] shadow-sm' : 'text-[#756568]'
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => {
                setTxType('income');
                const first = categories.find((c) => c.type === 'income');
                if (first) setTxCategory(first.id);
              }}
              className={`flex-1 py-2 rounded-lg text-sm font-medium cursor-pointer transition-colors ${
                txType === 'income' ? 'bg-white text-[#2F2427] shadow-sm' : 'text-[#756568]'
              }`}
            >
              Income
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#756568] mb-1.5">Amount (MWK)</label>
              <input
                type="number"
                required
                min="1"
                step="any"
                value={txAmount}
                onChange={(e) => setTxAmount(e.target.value)}
                placeholder="e.g. 45000"
                className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-[#B45A76]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#756568] mb-1.5">Date</label>
              <input
                type="date"
                required
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
                className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-1.5">Category</label>
            <select
              value={txCategory}
              onChange={(e) => setTxCategory(e.target.value)}
              className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#B45A76]"
            >
              {categories
                .filter((c) => c.type === txType)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-1.5">Note</label>
            <input
              type="text"
              value={txNote}
              onChange={(e) => setTxNote(e.target.value)}
              placeholder="e.g. Monthly groceries"
              className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTxModal(false)}
              className="px-4 py-2.5 rounded-xl text-sm text-[#756568] hover:bg-[#F6F1EE] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-sm font-medium text-white cursor-pointer"
              style={{ backgroundColor: accentColor }}
            >
              Save
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={catModal}
        onClose={() => setCatModal(false)}
        title={editingCat ? 'Edit category' : 'Add budget category'}
      >
        <form onSubmit={submitCat} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-1.5">Name</label>
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="e.g. Books & Stationery"
              className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#756568] mb-1.5">Type</label>
              <select
                value={catType}
                onChange={(e) => setCatType(e.target.value as 'expense' | 'income')}
                className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#B45A76]"
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#756568] mb-1.5">Monthly limit (MWK)</label>
              <input
                type="number"
                min="0"
                value={catLimit}
                onChange={(e) => setCatLimit(e.target.value)}
                placeholder="e.g. 100000"
                className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-[#B45A76]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-2">Color</label>
            <div className="flex flex-wrap gap-2">
              {COLOR_SWATCHES.map((sw) => (
                <button
                  key={sw.value}
                  type="button"
                  onClick={() => setCatColor(sw.value)}
                  className={`w-8 h-8 rounded-full cursor-pointer transition-transform ${
                    catColor === sw.value ? 'ring-2 ring-offset-2 ring-[#2F2427] scale-105' : ''
                  }`}
                  style={{ backgroundColor: sw.value }}
                  aria-label={sw.name}
                />
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCatModal(false)}
              className="px-4 py-2.5 rounded-xl text-sm text-[#756568] hover:bg-[#F6F1EE] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-sm font-medium text-white cursor-pointer"
              style={{ backgroundColor: accentColor }}
            >
              Save category
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={savModal}
        onClose={() => setSavModal(false)}
        title={editingSav ? 'Update savings goal' : 'Add savings goal'}
      >
        <form onSubmit={submitSavings} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-1.5">Goal name</label>
            <input
              type="text"
              required
              value={savName}
              onChange={(e) => setSavName(e.target.value)}
              placeholder="e.g. Emergency cushion"
              className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#756568] mb-1.5">Saved so far (MWK)</label>
              <input
                type="number"
                min="0"
                value={savCurrent}
                onChange={(e) => setSavCurrent(e.target.value)}
                className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-[#B45A76]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#756568] mb-1.5">Target amount (MWK)</label>
              <input
                type="number"
                required
                min="1"
                value={savTarget}
                onChange={(e) => setSavTarget(e.target.value)}
                className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-[#B45A76]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-1.5">Target date (optional)</label>
            <input
              type="date"
              value={savDate}
              onChange={(e) => setSavDate(e.target.value)}
              className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSavModal(false)}
              className="px-4 py-2.5 rounded-xl text-sm text-[#756568] hover:bg-[#F6F1EE] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-sm font-medium text-white cursor-pointer"
              style={{ backgroundColor: accentColor }}
            >
              Save goal
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
