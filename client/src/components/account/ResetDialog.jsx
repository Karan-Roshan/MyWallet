import Modal from '../common/Modal';
import Icon from '../common/Icon';

const WILL_DELETE = [
  { icon: 'records', text: 'All expense and income records' },
  { icon: 'wallet', text: 'Monthly budgets and savings goals' },
  { icon: 'repeat', text: 'All autopays' },
  { icon: 'tag', text: 'Your custom categories' },
  { icon: 'card', text: 'Your Payment Methods' },
  { icon: 'user', text: 'Profile details: photo, name, email and phone' },
  { icon: 'sun', text: 'Appearance settings' },
];

/** Confirmation before wiping the app back to its first-run state. */
export default function ResetDialog({ onCancel, onConfirm }) {
  return (
    <Modal title="Reset MyWallet?" onClose={onCancel}>
      <div className="form">
        <div className="danger-callout">
          <span className="danger-icon"><Icon name="alert" size={22} /></span>
          <p>This deletes all your data and details. <strong>This can’t be undone.</strong></p>
        </div>
        <div>
          <span className="field-label">The following will be permanently deleted:</span>
          <ul className="delete-list">
            {WILL_DELETE.map((i) => <li key={i.text}><Icon name={i.icon} size={16} />{i.text}</li>)}
          </ul>
        </div>
        <p className="field-hint">You’ll stay logged in and go straight to the Report page.</p>
        <div className="row">
          <button type="button" className="btn btn-secondary" onClick={onCancel} autoFocus>Cancel</button>
          <button type="button" className="btn btn-danger-solid" onClick={onConfirm}><Icon name="trash" size={16} /> Delete</button>
        </div>
      </div>
    </Modal>
  );
}
