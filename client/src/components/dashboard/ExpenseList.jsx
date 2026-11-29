import KebabMenu from '../common/KebabMenu';
import CategoryIcon from '../common/CategoryIcon';
import PaymentIcon from '../common/PaymentIcon';
import { formatINR, capitalizeFirst as capitalize } from '../../utils/format';
import { useData } from '../../context/DataContext';


export default function ExpenseList({ items, onEdit, onDelete }) {
  const { categories, paymentMethods } = useData();
  const payTypeOf = (name) => paymentMethods.find((m) => m.name === name)?.type || name;
  const catOf = (name) => categories.find((c) => c.name === name);

  return (
    <ul className="expense-list">
      {items.map((e) => {
        const income = e.type === 'income';
        const cat = catOf(e.category);
        return (
          <li key={e.id} className="expense-item">
            <span className="cat-bubble" style={{ '--c': income ? 'var(--green)' : cat?.color }}><CategoryIcon category={cat} income={income} /></span>
            <div className="expense-main">
              <strong>{capitalize(e.merchant) || e.category}</strong>
              <small className="expense-meta">
                <span className="meta-item" style={{ color: income ? 'var(--green)' : cat?.color }}><CategoryIcon category={cat} income={income} /></span>
                <span>{income ? 'Income' : e.category}</span>
                {e.payment_mode && <><span className="meta-dot">·</span><span className="meta-item pay"><PaymentIcon type={payTypeOf(e.payment_mode)} /></span><span>{e.payment_mode}</span></>}
                {e.note && <><span className="meta-dot">·</span><span className="meta-note">{capitalize(e.note)}</span></>}
              </small>
            </div>
            <span className={`amount ${income ? 'income' : 'out'}`}>{income ? '+' : '−'}{formatINR(e.amount)}</span>
            {(onEdit || onDelete) && (
              <div className="item-actions">
                <KebabMenu
                  plain
                  label={`Options for ${e.merchant || e.category}`}
                  items={[
                    ...(onEdit ? [{ label: 'Edit', icon: 'edit', onClick: () => onEdit(e) }] : []),
                    ...(onDelete ? [{ label: 'Delete', icon: 'trash', danger: true, onClick: () => onDelete(e) }] : []),
                  ]}
                />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
