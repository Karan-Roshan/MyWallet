import { useState } from 'react';
import WalletIcon from '../common/WalletIcon';
import Icon from '../common/Icon';
import AutopayEditor from './AutopayEditor';
import { useData } from '../../context/DataContext';
import { RoundingNote } from '../dashboard/BudgetModal';
import { cleanPhone, isValidPhone } from '../../utils/validate';
import { capitalizeFirst } from '../../utils/format';
import { useAuth } from '../../context/AuthContext';
import { baseDailyBudget, sumAutopays } from '../../utils/budget';
import { formatINR } from '../../utils/format';
import { toMonthKey, monthLabel } from '../../utils/date';

const STEPS = [
  { label: 'Budget', icon: 'wallet', title: 'Your monthly budget', text: 'How much money do you have this month? Your salary or a budget you set.' },
  { label: 'Autopays', icon: 'repeat', title: 'Bills already scheduled', text: 'Rent, EMI, Netflix, SIP… money that leaves automatically this month.' },
  { label: 'Savings', icon: 'piggy', title: 'Your savings goal', text: 'How much do you want to keep aside this month?' },
];

/** First-time setup: budget → autopays → savings goal. */
export default function SetupWizard() {
  const { saveMonthSettings, completeSetup, updateProfile, addAutopay, data } = useData();
  const [phone, setPhone] = useState(data.profile?.phone || '');
  const [phoneErr, setPhoneErr] = useState(null);
  const { user } = useAuth();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(data.profile?.name || user?.name || '');
  const [income, setIncome] = useState('');
  const [autopays, setAutopays] = useState([]);
  const [savingsGoal, setSavingsGoal] = useState('');
  const month = toMonthKey();
  const s = STEPS[step];

  const preview = baseDailyBudget({ income, autopays, savingsGoal }, month);
  const finish = () => {
    saveMonthSettings(month, { income: Number(income), savingsGoal: Number(savingsGoal || 0) });
    autopays.forEach((a) => addAutopay(a));
    updateProfile({ ...(name.trim() && { name: capitalizeFirst(name) }), phone: cleanPhone(phone), email: data.profile?.email || user?.email });
    completeSetup();
  };

  return (
    <div className="setup">
      <span className="blob blob-1" /><span className="blob blob-2" />
      <div style={{ width: '100%', maxWidth: 540 }}>
        <div className="setup-brand">
          <span className="brand-mark" style={{ background: 'rgba(255,255,255,.18)', boxShadow: 'none' }}><WalletIcon /></span>
          <span className="brand-name">Welcome{name.trim() ? `, ${name.trim().split(/\s+/)[0]}` : ''}!</span>
        </div>
        <div className="setup-card">
          <div className="stepper">
            {STEPS.map((st, i) => (
              <div key={st.label} className={`step${i < step ? ' done' : ''}${i === step ? ' active' : ''}`}>
                <div className="step-bar"><i /></div>
                <small>{i + 1}. {st.label}</small>
              </div>
            ))}
          </div>

          <div className="step-head">
            <span className="icon-badge"><Icon name={s.icon} size={22} /></span>
            <div><h2>{s.title}</h2><p>{s.text}</p></div>
          </div>

          <div className="step-body" key={step}>
            {step === 0 && (
              <form className="form" noValidate onSubmit={(e) => {
                e.preventDefault();
                if (!isValidPhone(phone)) { setPhoneErr('Enter a valid 10-digit mobile number (starting with 6, 7, 8 or 9).'); return; }
                if (Number(income) > 0) setStep(1);
              }}>
                <label className="field">
                  <span className="field-label">Your name</span>
                  <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Karan Roshan" maxLength={40} autoComplete="name" />
                </label>
                <label className="field">
                  <span className="field-label">Phone number</span>
                  <div className="phone-input">
                    <span>+91</span>
                    <input type="tel" inputMode="numeric" required value={phone} onChange={(e) => { setPhone(e.target.value.replace(/\D/g, '').slice(0, 10)); setPhoneErr(null); }} placeholder="9876543210" autoComplete="tel-national" maxLength={10} />
                  </div>
                  {phoneErr && <span className="error small">{phoneErr}</span>}
                </label>
                <span className="field-label">Monthly income</span>
                <div className="money-input big">
                  <span>₹</span>
                  <input type="number" min="1" required value={income} onChange={(e) => setIncome(e.target.value)} placeholder="1,00,000" aria-label="Monthly income" />
                </div>
                {Number(income) > 0 && <RoundingNote amount={income} monthKey={month} autopays={autopays} />}
                <span className="field-hint">For {monthLabel(month)}. This sets your daily spending limit.</span>
                <button className="btn btn-primary btn-lg btn-block" type="submit">Next <Icon name="arrowRight" size={18} /></button>
              </form>
            )}

            {step === 1 && (
              <div className="form">
                <AutopayEditor autopays={autopays} onChange={setAutopays} />
                <div className="highlight"><span className="muted small">Autopays this month</span><strong className="num">{formatINR(sumAutopays(autopays, month))}</strong></div>
                <div className="row">
                  <button className="btn btn-secondary" onClick={() => setStep(0)}><Icon name="arrowLeft" size={16} /> Back</button>
                  <button className="btn btn-primary" onClick={() => setStep(2)}>{autopays.length ? 'Continue' : 'Skip for now'} <Icon name="arrowRight" size={16} /></button>
                </div>
              </div>
            )}

            {step === 2 && (
              <form className="form" onSubmit={(e) => { e.preventDefault(); finish(); }}>
                <div className="money-input big">
                  <span>₹</span>
                  <input type="number" min="0" autoFocus value={savingsGoal} onChange={(e) => setSavingsGoal(e.target.value)} placeholder="20,000" aria-label="Savings goal" />
                </div>
                <div className="callout">
                  <Icon name="sparkles" />
                  <div>
                    <div>Your daily budget will be <strong className="num">{formatINR(preview)}</strong></div>
                  </div>
                </div>
                <div className="row">
                  <button type="button" className="btn btn-secondary" onClick={() => setStep(1)}><Icon name="arrowLeft" size={16} /> Back</button>
                  <button className="btn btn-primary" type="submit">Start tracking <Icon name="check" size={16} /></button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
