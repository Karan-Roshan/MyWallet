import { useState } from 'react';
import Modal from '../common/Modal';
import Icon from '../common/Icon';
import PaymentIcon from '../common/PaymentIcon';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { PAYMENT_TYPES } from '../../constants/categories';
import { capitalizeFirst } from '../../utils/format';

const COLORS = ['#8b5cf6', '#6366f1', '#0ea5e9', '#14b8a6', '#16a34a', '#f97316', '#ef4444', '#ec4899'];
const PLACEHOLDERS = { Card: 'HDFC Credit Card', UPI: 'GPay', Wallet: 'Paytm Wallet', 'Net Banking': 'SBI Net Banking', Cash: 'Cash' };

/** Dialog for adding — or, with `method`, editing — a payment method, with a live card preview. */
export default function AddPaymentMethodModal({ onClose, method }) {
  const { paymentMethods, addPaymentMethod, updatePaymentMethod } = useData();
  const editing = Boolean(method);
  const toast = useToast();
  const [type, setType] = useState(method?.type || 'Card');
  const [name, setName] = useState(method?.name || '');
  const [color, setColor] = useState(method?.color || COLORS[0]);
  const [error, setError] = useState(null);

  const full = capitalizeFirst(name) || PLACEHOLDERS[type];

  const save = (e) => {
    e.preventDefault();
    const finalName = capitalizeFirst(name);
    if (!finalName) { setError(`Please enter a name, e.g. “${PLACEHOLDERS[type]}”.`); return; }
    if (paymentMethods.some((m) => m.id !== method?.id && m.name.toLowerCase() === finalName.toLowerCase())) {
      setError(`You already have “${finalName}”. Try a different name, e.g. “${finalName} (Home)”.`);
      return;
    }
    if (editing) {
      updatePaymentMethod(method.id, { name: finalName, type, color });
      toast(`${finalName} updated`);
    } else {
      addPaymentMethod({ name: finalName, type, color });
      toast(`${finalName} added`);
    }
    onClose();
  };

  return (
    <Modal title={editing ? 'Edit Payment Method' : 'Add a Payment Method'} onClose={onClose}>
      <form className="form hscroll-form" onSubmit={save} noValidate>
        <article className="pay-card preview" style={{ '--c': color }} aria-hidden="true">
          <div className="pay-top"><span className="pay-icon"><PaymentIcon type={type} /></span></div>
          <div className="pay-name"><strong>{full}</strong><small>{type}</small></div>
          <div className="pay-bottom"><span className="pay-amount num">₹0</span><small>Preview</small></div>
        </article>

        <div className="field">
          <span className="field-label">Type</span>
          <div className="chips">
            {PAYMENT_TYPES.map((t) => (
              <button type="button" key={t.type} className={`chip${type === t.type ? ' active' : ''}`} onClick={() => {
                setType(t.type);
                setError(null);
                // Cash is named "Cash" by default; switching away clears that default.
                if (t.type === 'Cash' && !name.trim()) setName('Cash');
                else if (t.type !== 'Cash' && name === 'Cash') setName('');
              }}>
                <PaymentIcon type={t.type} />{t.type}
              </button>
            ))}
          </div>
        </div>

        <label className="field">
          <span className="field-label">Name</span>
          <input value={name} onChange={(e) => { setName(e.target.value); setError(null); }} maxLength={30} placeholder={PLACEHOLDERS[type]} autoFocus autoCapitalize="words" />
        </label>

        <div className="field">
          <span className="field-label">Card colour</span>
          <div className="swatches">
            {COLORS.map((c) => <button type="button" key={c} className={`swatch${color === c ? ' active' : ''}`} style={{ background: c }} onClick={() => setColor(c)} aria-label={`Colour ${c}`} />)}
          </div>
        </div>

        {error && <p className="error"><Icon name="alert" size={16} />{error}</p>}

        <div className="row">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary">{editing ? <><Icon name="check" size={16} /> Save changes</> : <><Icon name="plus" size={16} /> Add Payment Method</>}</button>
        </div>
      </form>
    </Modal>
  );
}
