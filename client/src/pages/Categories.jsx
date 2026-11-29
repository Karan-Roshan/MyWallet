import { useState } from 'react';
import CategoryIcon from '../components/common/CategoryIcon';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { DEFAULT_CATEGORIES } from '../constants/categories';
import Icon from '../components/common/Icon';
import MonthSwitcher from '../components/common/MonthSwitcher';
import KebabMenu from '../components/common/KebabMenu';
import CategoryForm from '../components/categories/CategoryForm';
import Modal from '../components/common/Modal';
import EditCategoryModal from '../components/categories/EditCategoryModal';
import { formatINR } from '../utils/format';

export default function Categories() {
  const { categories, monthExpenses, addCategory, deleteCategory, restoreCategory } = useData();
  const toast = useToast();
  const [editing, setEditing] = useState(null);
  const [adding, setAdding] = useState(false);
  const isDefault = (id) => DEFAULT_CATEGORIES.some((c) => c.id === id);
  const otherName = categories.find((c) => c.id === 'other')?.name || 'Other';

  const spends = monthExpenses.filter((e) => e.type !== 'income');
  const total = spends.reduce((s, e) => s + e.amount, 0);
  const totalFor = (n) => spends.filter((e) => e.category === n).reduce((s, e) => s + e.amount, 0);
  const countFor = (n) => spends.filter((e) => e.category === n).length;

  const create = (values) => {
    if (categories.some((c) => c.name.toLowerCase() === values.name.toLowerCase())) return `You already have a category called “${values.name}”.`;
    addCategory(values);
    toast(`Category “${values.name}” added`);
    setAdding(false);
    return null;
  };

  const remove = (c) => {
    deleteCategory(c.id);
    toast(`Deleted ${c.name} · its expenses moved to ${otherName}`, { action: { label: 'Undo', onClick: () => restoreCategory(c) }, duration: 6000 });
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>Categories</h1>
        <MonthSwitcher />
      </div>

      <div className="cat-tiles">
        {categories.map((c) => {
          const amt = totalFor(c.name);
          const count = countFor(c.name);
          const share = total ? (amt / total) * 100 : 0;
          return (
            <article key={c.id} className={`cat-tile${amt === 0 ? ' is-empty' : ''}`} style={{ '--c': c.color }}>
              <span className="cat-tile-icon"><CategoryIcon category={c} /></span>
              <div className="cat-tile-info">
                <strong>
                  {c.name}
                  {!isDefault(c.id) && <span className="badge">Custom</span>}
                </strong>
                <small>{count} expense{count === 1 ? '' : 's'} · {share.toFixed(0)}%</small>
              </div>
              <span className="cat-tile-amount num">{formatINR(amt)}</span>
              <div className="cat-tile-del">
                <KebabMenu
                  label={`Options for ${c.name}`}
                  items={[
                    { label: 'Edit', icon: 'edit', onClick: () => setEditing(c) },
                    c.id === 'other'
                      ? { label: 'Delete', icon: 'trash', danger: true, disabled: true, title: `${c.name} can’t be deleted: it collects expenses from deleted categories`, onClick: () => {} }
                      : { label: 'Delete', icon: 'trash', danger: true, onClick: () => remove(c) },
                  ]}
                />
              </div>
              <div className="cat-tile-bar" title={`${share.toFixed(0)}% of this month’s spending`}><i style={{ width: `${share}%` }} /></div>
            </article>
          );
        })}
        <button type="button" className="pay-add add-row" onClick={() => setAdding(true)}>
          <span className="pay-add-icon"><Icon name="plus" size={22} /></span>
          <span>
            <strong>Create a category</strong>
            <small>Pets, Gym, Rent… with your own icon and colour</small>
          </span>
        </button>
      </div>

      {adding && (
        <Modal title="Create a category" onClose={() => setAdding(false)}>
          <CategoryForm submitLabel="Add category" onSubmit={create} onCancel={() => setAdding(false)} />
        </Modal>
      )}

      {editing && <EditCategoryModal category={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
