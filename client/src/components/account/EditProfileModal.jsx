import { useRef, useState } from 'react';
import Modal from '../common/Modal';
import Avatar from '../common/Avatar';
import Icon from '../common/Icon';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { useProfile } from '../../hooks/useProfile';
import { imageToAvatar } from '../../utils/image';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[6-9]\d{9}$/; // Indian mobile number, 10 digits

/** Edit photo, name, email and phone number. */
export default function EditProfileModal({ onClose }) {
  const profile = useProfile();
  const { updateProfile } = useData();
  const toast = useToast();
  const fileRef = useRef(null);
  const [form, setForm] = useState({ name: profile.fullName, email: profile.email, phone: profile.phone, photo: profile.photo });
  const [errors, setErrors] = useState({});
  const [busyPhoto, setBusyPhoto] = useState(false);

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: null }));
  };

  const pickPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusyPhoto(true);
    try {
      const photo = await imageToAvatar(file);
      setForm((f) => ({ ...f, photo }));
      setErrors((er) => ({ ...er, photo: null }));
    } catch (err) {
      setErrors((er) => ({ ...er, photo: err.message }));
    } finally {
      setBusyPhoto(false);
    }
  };

  const save = (e) => {
    e.preventDefault();
    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();
    const phone = form.phone.replace(/\D/g, '');
    const next = {};
    if (!name) next.name = 'Please enter your name.';
    if (email && !EMAIL_RE.test(email)) next.email = 'Please enter a valid email address.';
    if (phone && !PHONE_RE.test(phone)) next.phone = 'Enter a 10-digit mobile number starting with 6, 7, 8 or 9.';
    setErrors(next);
    if (Object.keys(next).length) return;
    updateProfile({ name, email, phone, photo: form.photo || null });
    toast('Profile updated');
    onClose();
  };

  return (
    <Modal title="Edit profile" onClose={onClose}>
      <form className="form" onSubmit={save} noValidate>
        <div className="photo-edit">
          <div className="photo-wrap">
            <Avatar size="xl" src={form.photo} />
            <button type="button" className="photo-badge" onClick={() => fileRef.current?.click()} aria-label="Change photo">
              <Icon name="camera" size={16} />
            </button>
          </div>
          <div className="photo-actions">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => fileRef.current?.click()} disabled={busyPhoto}>
              <Icon name="camera" size={16} /> {busyPhoto ? 'Loading…' : form.photo ? 'Change photo' : 'Upload photo'}
            </button>
            {form.photo && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setForm((f) => ({ ...f, photo: null }))}>
                <Icon name="trash" size={16} /> Remove
              </button>
            )}
            <span className="field-hint">JPG or PNG. It’s cropped to a square.</span>
          </div>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={pickPhoto} />
        </div>
        {errors.photo && <p className="error"><Icon name="alert" size={16} />{errors.photo}</p>}

        <label className="field">
          <span className="field-label">Full name</span>
          <div className="input-icon">
            <Icon name="user" size={18} />
            <input value={form.name} onChange={set('name')} maxLength={40} autoComplete="name" placeholder="Karan Roshan" aria-invalid={!!errors.name} />
          </div>
          {errors.name && <span className="error small">{errors.name}</span>}
        </label>

        <label className="field">
          <span className="field-label">Email address</span>
          <div className="input-icon">
            <Icon name="mail" size={18} />
            <input type="email" value={form.email} onChange={set('email')} autoComplete="email" placeholder="you@example.com" aria-invalid={!!errors.email} />
          </div>
          {errors.email && <span className="error small">{errors.email}</span>}
        </label>

        <label className="field">
          <span className="field-label">Phone number</span>
          <div className="phone-input">
            <span>+91</span>
            <input type="tel" inputMode="numeric" value={form.phone} onChange={(e) => { setForm((f) => ({ ...f, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })); setErrors((er) => ({ ...er, phone: null })); }} maxLength={10} autoComplete="tel-national" placeholder="9876543210" aria-invalid={!!errors.phone} />
          </div>
          {errors.phone ? <span className="error small">{errors.phone}</span> : <span className="field-hint">Optional</span>}
        </label>

        <div className="row">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary">Save changes</button>
        </div>
      </form>
    </Modal>
  );
}
