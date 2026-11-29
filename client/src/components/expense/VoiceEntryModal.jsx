import { useState } from 'react';
import CategoryIcon from '../common/CategoryIcon';
import Modal from '../common/Modal';
import Icon from '../common/Icon';
import { useSpeechRecognition } from '../../hooks/useSpeechRecognition';
import { parseExpenses } from '../../services/expenseParser';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { formatINR } from '../../utils/format';
import { todayKey } from '../../utils/date';

const EXAMPLES = ['Spent 250 on coffee and 600 on Blinkit', 'Kal shaam 7 baje Swiggy pe 500', 'Uber 320 yesterday at 9 am by card'];

/** Speak (or type) → AI parses into JSON → confirmation card → save. */
export default function VoiceEntryModal({ onClose }) {
  const [lang, setLang] = useState('en-IN');
  const { addExpenses, categories } = useData();
  const toast = useToast();
  const [parsed, setParsed] = useState(null);
  const [source, setSource] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const catOf = (name) => categories.find((c) => c.name === name);

  const parseText = async (raw) => {
    const value = (raw || '').trim();
    if (!value) return;
    setBusy(true); setError(null);
    const result = await parseExpenses(value);
    setBusy(false);
    if (!result.expenses.length) { setError(`Heard “${value}” but couldn’t find an amount. Try “coffee 250”.`); return; }
    setParsed(result.expenses); setSource(result.source);
  };

  // When the mic stops with something heard, read the expenses straight away.
  const speech = useSpeechRecognition(lang, { onDone: parseText });
  const text = speech.transcript;
  const parse = () => parseText(text);

  const edit = (i, key, value) => setParsed((p) => p.map((e, idx) => (idx === i ? { ...e, [key]: value } : e)));
  const remove = (i) => setParsed((p) => p.filter((_, idx) => idx !== i));
  const total = parsed?.reduce((s, e) => s + Number(e.amount || 0), 0) || 0;
  const save = () => {
    addExpenses(parsed.map((e) => ({ ...e, amount: Number(e.amount) })));
    toast(`${parsed.length} expense${parsed.length > 1 ? 's' : ''} added · ${formatINR(total)}`);
    onClose();
  };

  return (
    <Modal title={parsed ? 'Confirm expenses' : 'Speak your expenses'} onClose={onClose}>
      {!parsed ? (
        <div className="voice">
          <div className="segmented">
            <button className={lang === 'en-IN' ? 'active' : ''} onClick={() => setLang('en-IN')}>English</button>
            <button className={lang === 'hi-IN' ? 'active' : ''} onClick={() => setLang('hi-IN')}>हिंदी · Hinglish</button>
          </div>

          <div className={`mic-wrap${speech.listening ? ' listening' : ''}`}>
            <button
              className="mic-btn"
              onClick={speech.listening ? speech.stop : speech.start}
              aria-label={speech.listening ? 'Stop listening' : 'Start listening'}
            >
              <Icon name={speech.listening ? 'x' : 'mic'} size={34} />
            </button>
          </div>
          <div className="voice-status">
            {speech.listening
              ? <span className="listening-hint"><span className="wave" aria-hidden="true"><span /><span /><span /><span /><span /></span> Listening… tap the mic again when you’re done</span>
              : busy ? 'Reading your expenses…' : 'Tap the mic and speak naturally'}
          </div>

          <textarea
            rows={3}
            placeholder="…or type it: coffee 250, blinkit 600"
            value={text}
            onChange={(e) => speech.setTranscript(e.target.value)}
            aria-label="Expense text"
          />
          <div className="chips">
            {EXAMPLES.map((ex) => (
              <button key={ex} type="button" className="chip" onClick={() => speech.setTranscript(ex)}>
                <Icon name="sparkles" size={14} />{ex}
              </button>
            ))}
          </div>
          {(speech.error || error) && <p className="error"><Icon name="alert" size={16} />{speech.error || error}</p>}
          <button className="btn btn-primary btn-lg btn-block" disabled={!text.trim() || busy} onClick={parse}>
            {busy ? 'Reading…' : <>Continue <Icon name="arrowRight" size={18} /></>}
          </button>
        </div>
      ) : (
        <div className="confirm">
          <div className="callout">
            <Icon name="sparkles" />
            <div>
              <strong>Add {parsed.length === 1 ? 'this expense' : `these ${parsed.length} expenses`}?</strong>
              <p className="small muted">
                {source === 'offline' ? 'AI was unavailable, so this was read with simple matching. Please check it.' : 'Check the amounts. Speech can mishear numbers.'}
              </p>
            </div>
          </div>
          {parsed.map((e, i) => (
            <div className="confirm-item" key={i} style={{ animationDelay: `${i * 60}ms` }}>
              <span className="cat-bubble" style={{ '--c': catOf(e.category)?.color }}><CategoryIcon category={catOf(e.category)} /></span>
              <div className="confirm-fields">
                <div className="money-input"><span>₹</span><input type="number" value={e.amount} onChange={(ev) => edit(i, 'amount', ev.target.value)} aria-label="Amount" /></div>
                <input value={e.merchant} onChange={(ev) => edit(i, 'merchant', ev.target.value)} aria-label="Merchant" />
                <select value={e.category} onChange={(ev) => edit(i, 'category', ev.target.value)} aria-label="Category">
                  {categories.map((c) => <option key={c.id}>{c.name}</option>)}
                </select>
                <div className="confirm-when">
                  <input type="date" value={e.date} max={todayKey()} onChange={(ev) => ev.target.value && edit(i, 'date', ev.target.value)} aria-label="Date" />
                  <input type="time" value={e.time || ''} onChange={(ev) => ev.target.value && edit(i, 'time', ev.target.value)} aria-label="Time" />
                </div>
                <span className="meta">{e.payment_mode}</span>
              </div>
              <button className="icon-btn sm danger" onClick={() => remove(i)} aria-label="Remove"><Icon name="trash" size={16} /></button>
            </div>
          ))}
          <div className="row">
            <button className="btn btn-secondary" onClick={() => setParsed(null)}><Icon name="arrowLeft" size={16} /> Back</button>
            <button className="btn btn-primary" disabled={!parsed.length} onClick={save}>Save {formatINR(total)}</button>
          </div>
        </div>
      )}
    </Modal>
  );
}
