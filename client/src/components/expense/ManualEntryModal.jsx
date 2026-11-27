import Modal from '../common/Modal';
import ExpenseForm from './ExpenseForm';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { formatINR } from '../../utils/format';

export default function ManualEntryModal({ expense, onClose }) {
  const { addExpenses, updateExpense } = useData();
  const toast = useToast();
  const save = (item) => {
    if (expense) { updateExpense(expense.id, item); toast('Entry updated'); }
    else { addExpenses([item]); toast(`${item.type === 'income' ? 'Income' : 'Expense'} of ${formatINR(item.amount)} added`); }
    onClose();
  };
  return (
    <Modal title={expense ? 'Edit entry' : 'Add entry'} onClose={onClose}>
      <ExpenseForm initial={expense} onSubmit={save} submitLabel={expense ? 'Save changes' : 'Add entry'} />
    </Modal>
  );
}
