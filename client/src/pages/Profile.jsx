import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProfile } from '../hooks/useProfile';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { resetTheme } from '../hooks/useTheme';
import { ThemeSegmented } from '../components/common/ThemeToggle';
import Avatar from '../components/common/Avatar';
import Icon from '../components/common/Icon';
import EditProfileModal from '../components/account/EditProfileModal';
import ResetDialog from '../components/account/ResetDialog';

const formatPhone = (p) => (p ? `+91 ${p.slice(0, 5)} ${p.slice(5)}` : '');

export default function Profile() {
  const { fullName, email, phone } = useProfile();
  const { resetAll, setTourPending } = useData();
  const toast = useToast();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const doReset = () => {
    setConfirmReset(false);
    resetTheme();
    resetAll();
    navigate('/', { replace: true });
    toast('MyWallet has been reset');
  };

  return (
    <div className="page account-grid">
      <section className="card greet profile-hero span-2">
        <Avatar size="lg" />
        <div className="profile-hero-text">
          <span className="eyebrow">My profile</span>
          <h2 className="greet-title"><span className="greet-name">{fullName || 'Your name'}</span></h2>
        </div>
      </section>

      <section className="card span-2">
        <div className="card-head">
          <span className="card-title"><span className="icon-badge"><Icon name="user" size={16} /></span>Personal details</span>
          <button className="btn btn-ghost btn-sm" onClick={() => setEditing(true)}><Icon name="edit" size={15} /> Edit</button>
        </div>
        <dl className="details">
          <div className="detail-row">
            <dt><Icon name="user" size={16} />Full name</dt>
            <dd>{fullName || <span className="muted">Not added</span>}</dd>
          </div>
          <div className="detail-row">
            <dt><Icon name="mail" size={16} />Email address</dt>
            <dd>{email || <span className="muted">Not added</span>}</dd>
          </div>
          <div className="detail-row">
            <dt><Icon name="phone" size={16} />Phone number</dt>
            <dd>{phone ? formatPhone(phone) : <span className="muted">Not added</span>}</dd>
          </div>
        </dl>
      </section>

      <section className="card span-2">
        <div className="card-head">
          <span className="card-title"><span className="icon-badge"><Icon name="sun" size={16} /></span>Appearance</span>
        </div>
        <div style={{ maxWidth: 420 }}><ThemeSegmented /></div>
      </section>

      <section className="card span-2">
        <div className="danger-row">
          <span className="icon-badge"><Icon name="sparkles" size={18} /></span>
          <div className="grow">
            <h3>Guided Tour</h3>
            <p className="muted small">A quick step-by-step look at every page and what each button does.</p>
          </div>
          <button className="btn btn-secondary" onClick={() => setTourPending(true)}><Icon name="sparkles" size={16} /> Start the tour</button>
        </div>
      </section>

      <section className="card danger-card span-2">
        <div className="danger-row">
          <span className="icon-badge danger"><Icon name="reset" size={18} /></span>
          <div className="grow">
            <h3>Reset app</h3>
            <p className="muted small">Delete all records, budgets, autopays, categories and profile details, and start fresh like a new user.</p>
          </div>
          <button className="btn btn-danger" onClick={() => setConfirmReset(true)}><Icon name="reset" size={16} /> Reset app</button>
        </div>
      </section>

      {editing && <EditProfileModal onClose={() => setEditing(false)} />}
      {confirmReset && <ResetDialog onCancel={() => setConfirmReset(false)} onConfirm={doReset} />}
    </div>
  );
}
