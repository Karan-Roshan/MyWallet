import { useState } from 'react';
import { useData } from '../context/DataContext';
import { useProfile } from '../hooks/useProfile';
import TodayCard from '../components/dashboard/TodayCard';
import MonthBudgetCard from '../components/dashboard/MonthBudgetCard';
import BudgetModal from '../components/dashboard/BudgetModal';
import Transactions from '../components/transactions/Transactions';
import GreetingHeader from '../components/dashboard/GreetingHeader';
import ManualEntryModal from '../components/expense/ManualEntryModal';
import VoiceEntryModal from '../components/expense/VoiceEntryModal';
import Icon from '../components/common/Icon';
import MonthSwitcher from '../components/common/MonthSwitcher';
import { dayBudget, sumAutopays, spentOn, statusFor, budgetIncome } from '../utils/budget';
import { todayKey, toMonthKey } from '../utils/date';

export default function Dashboard() {
  const { data, month, settings, hasBudget, monthExpenses, totalSaved, savedIn } = useData();
  const { firstName } = useProfile();
  const [modal, setModal] = useState(null);

  const isCurrentMonth = month === toMonthKey();
  const today = todayKey();

  // Today: no carry-forward. Each expense today comes straight off today's base budget.
  const base = hasBudget ? dayBudget(settings, today) : 0;
  const spentToday = spentOn(data.expenses, today);
  const leftToday = base - spentToday;
  const status = statusFor(spentToday, base);

  /*
   * My savings = total actually saved till date: the leftover (Base / day − spent) of every finished day,
   * across all months with a budget. Setting a savings goal does not add anything by itself.
   * Today's leftover is added once the day ends.
   */
  const savings = { total: totalSaved, thisMonth: savedIn(month), earlier: totalSaved - savedIn(month), finishedDays: Number(today.slice(8)) - 1, monthKey: month };

  const monthSpent = monthExpenses.filter((e) => e.type !== 'income').reduce((s, e) => s + e.amount, 0);
  const monthBudget = hasBudget ? Math.max(budgetIncome(settings) - sumAutopays(settings.autopays, month), 0) : 0; // savings goal is a target, not subtracted

  return (
    <div className="page">
      <GreetingHeader name={firstName} />
      <MonthSwitcher />

      {isCurrentMonth ? (
        <>
        <TodayCard
          base={base} spent={spentToday} left={leftToday} status={status} monthBudget={monthBudget} savings={savings}
          hasBudget={hasBudget} onEdit={() => setModal({ type: 'budget' })}
        />
        <Transactions />
        </>
      ) : (
        <>
          <MonthBudgetCard monthKey={month} settings={settings} hasBudget={hasBudget} spent={monthSpent} onEdit={() => setModal({ type: 'budget' })} />
          <Transactions />
        </>
      )}

      {/* Floating round buttons, bottom right: Add on top, Speak below */}
      <div className="fab-stack">
        <button className="fab-round secondary" onClick={() => setModal({ type: 'manual' })} aria-label="Add by typing" data-tip="Add by typing">
          <Icon name="plus" size={24} stroke={2.5} />
        </button>
        <button className="fab-round" onClick={() => setModal({ type: 'voice' })} aria-label="Speak an expense" data-tip="Speak an expense">
          <Icon name="mic" size={24} />
        </button>
      </div>

      {modal?.type === 'manual' && <ManualEntryModal onClose={() => setModal(null)} />}
      {modal?.type === 'edit' && <ManualEntryModal expense={modal.expense} onClose={() => setModal(null)} />}
      {modal?.type === 'voice' && <VoiceEntryModal onClose={() => setModal(null)} />}
      {modal?.type === 'budget' && <BudgetModal monthKey={month} onClose={() => setModal(null)} />}
    </div>
  );
}
