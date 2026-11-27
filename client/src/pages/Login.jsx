import { useState } from 'react';
import WalletIcon from '../components/common/WalletIcon';
import { useAuth } from '../context/AuthContext';
import Icon from '../components/common/Icon';
import OtpInput from '../components/common/OtpInput';
import { capitalizeFirst } from '../utils/format';
import { emailError, cleanPhone, isValidPhone, isValidEmail } from '../utils/validate';

const FEATURES = [
  { icon: 'wallet', title: 'A clear daily limit', text: 'Your monthly budget becomes one simple amount for each day.' },
  { icon: 'mic', title: 'Just say it', text: 'Add expenses by voice, in English or Hinglish.' },
  { icon: 'chart', title: 'See where it goes', text: 'Every rupee, by category and by day, at a glance.' },
];

export default function Login() {
  const { sendOtp, verifyOtp, accountExists } = useAuth();
  const [phone, setPhone] = useState('');
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [stage, setStage] = useState('email');
  const [demoCode, setDemoCode] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const run = (fn) => async (e) => {
    e?.preventDefault();
    setBusy(true); setError(null);
    try { await fn(); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  const switchMode = (m) => { setMode(m); setError(null); setStage('email'); };

  const onSend = run(async () => {
    const mail = email.trim().toLowerCase();
    if (mode === 'signup' && !name.trim()) throw new Error('Please enter your full name.');
    const emailProblem = emailError(mail);
    if (emailProblem) { setError(typeof emailProblem === 'string' ? emailProblem : { text: emailProblem.text, fix: emailProblem.suggestion }); return; }
    if (mode === 'signup' && !isValidPhone(phone)) throw new Error('Enter a valid 10-digit mobile number (starting with 6, 7, 8 or 9).');
    const exists = await accountExists(mail);
    if (mode === 'login' && exists === false) { setError({ text: 'No account found with this email.', action: 'signup' }); return; }
    if (mode === 'signup' && exists === true) { setError({ text: 'An account with this email already exists.', action: 'login' }); return; }
    const res = await sendOtp(mail);
    setDemoCode(res.demoCode);
    setCode('');
    setStage('otp');
  });
  const onVerify = run(async () => {
    const mail = email.trim().toLowerCase();
    if (mode === 'signup') {
      // Saved with the new account; the profile reads it on first load.
      try { sessionStorage.setItem('rozkharcha:newProfile', JSON.stringify({ email: mail, name: capitalizeFirst(name), phone: cleanPhone(phone) })); } catch { /* ignore */ }
    }
    await verifyOtp(mail, code.trim(), mode === 'signup' ? capitalizeFirst(name) : undefined);
  });

  return (
    <div className="auth">
      <aside className="auth-hero">
        <span className="blob blob-1" /><span className="blob blob-2" /><span className="blob blob-3" />
        <div className="hero-grid-bg" aria-hidden="true" />
        <div className="brand-row">
          <span className="brand-mark"><WalletIcon /></span>
          <div className="brand-name">MyWallet</div>
        </div>
        <div className="auth-hero-body">
          <span className="hero-pill"><Icon name="sparkles" size={14} /> Smart daily budgeting</span>
          <h1>Know exactly what you can <span className="hero-accent">spend today.</span></h1>
          <p className="sub">MyWallet turns your salary into a simple daily limit, so small spends never surprise you at the end of the month.</p>
          <ul className="features">
            {FEATURES.map((f) => (
              <li key={f.title}>
                <span className="feature-icon"><Icon name={f.icon} size={18} /></span>
                <div><strong>{f.title}</strong><small>{f.text}</small></div>
              </li>
            ))}
          </ul>
        </div>
        <footer className="auth-hero-foot">
          <span>© {new Date().getFullYear()} MyWallet</span>
          <span className="dot-sep" />
          <span><Icon name="shield" size={14} /> Your data is visible only to you</span>
        </footer>
      </aside>

      <main className="auth-main">
        <div className="auth-card">
          <div className="auth-card-brand">
            <span className="brand-mark"><WalletIcon /></span>
            <div className="brand-name">MyWallet</div>
          </div>

          {stage === 'email' ? (
            <>
              <div className="auth-tabs segmented" role="tablist" data-mode={mode}>
                <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'active' : ''} onClick={() => switchMode('login')}>Log in</button>
                <button type="button" role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'active' : ''} onClick={() => switchMode('signup')}>Sign up</button>
              </div>
              <div>
                <h2 className="auth-title">{mode === 'login' ? 'Welcome back 👋' : 'Create your account'}</h2>
              </div>
              <form id="auth-form" className="form" onSubmit={onSend} noValidate>
                {mode === 'signup' && (
                  <label className="field">
                    <span className="field-label">Full name</span>
                    <div className="input-icon">
                      <Icon name="user" size={18} />
                      <input required autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Karan Roshan" autoComplete="name" autoCapitalize="words" maxLength={40} />
                    </div>
                  </label>
                )}
                <label className="field">
                  <span className="field-label">Email address</span>
                  <div className="input-icon">
                    <Icon name="mail" size={18} />
                    <input type="email" required autoFocus={mode === 'login'} value={email} onChange={(e) => { setEmail(e.target.value); setError(null); }} placeholder="name@gmail.com" autoComplete="email" inputMode="email" aria-invalid={Boolean(email) && !isValidEmail(email)} />
                  </div>
                </label>
                {mode === 'signup' && (
                  <label className="field">
                    <span className="field-label">Phone number</span>
                    <div className="phone-input">
                      <span>+91</span>
                      <input type="tel" inputMode="numeric" required value={phone} onChange={(e) => { setPhone(e.target.value.replace(/\D/g, '').slice(0, 10)); setError(null); }} placeholder="9876543210" autoComplete="tel-national" maxLength={10} />
                    </div>
                  </label>
                )}
              </form>
            </>
          ) : (
            <>
              <div>
                <button className="btn-link" onClick={() => setStage('email')} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, paddingLeft: 0 }}>
                  <Icon name="arrowLeft" size={16} /> Back
                </button>
                <h2 style={{ marginTop: 8 }}>{demoCode ? 'Enter your code' : 'Check your inbox'}</h2>
                <p className="lead">Enter the 6-digit code {demoCode ? 'for' : 'sent to'} <strong style={{ color: 'var(--text)' }}>{email}</strong></p>
              </div>
              {demoCode ? (
                <div className="callout"><Icon name="info" /><div className="small">Your login code: <strong className="num" style={{ letterSpacing: '.15em' }}>{demoCode}</strong></div></div>
              ) : (
                <div className="callout"><Icon name="mail" /><div className="small">We’ve emailed you a 6-digit code. It can take a minute to arrive; check your spam folder too.</div></div>
              )}
              <form className="form" onSubmit={onVerify}>
                <OtpInput value={code} onChange={setCode} autoFocus />
                <button className="btn btn-primary btn-lg btn-block" disabled={busy || code.length < 6}>{busy ? 'Verifying…' : mode === 'login' ? 'Verify & log in' : 'Verify & create account'}</button>
              </form>
              <button className="btn btn-ghost" disabled={busy} onClick={onSend}>Resend code</button>
            </>
          )}

          {error && (
            <p className="error">
              <Icon name="alert" size={16} />
              {typeof error === 'string' ? error : error.text}
              {error.fix && (
                <button type="button" className="btn-link" onClick={() => { setEmail(error.fix); setError(null); }}>Use it</button>
              )}
              {error.action && (
                <button type="button" className="btn-link" onClick={() => switchMode(error.action)}>
                  {error.action === 'signup' ? 'Sign up instead' : 'Log in instead'}
                </button>
              )}
            </p>
          )}
          {stage === 'email' && (
            <div className="auth-actions">
              <button type="submit" form="auth-form" className="btn btn-primary btn-lg btn-block" disabled={busy}>
                {busy ? 'Sending…' : <>{mode === 'login' ? 'Log in' : 'Sign up'} with OTP <Icon name="arrowRight" size={18} /></>}
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

