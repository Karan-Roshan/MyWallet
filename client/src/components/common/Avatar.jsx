import { useProfile } from '../../hooks/useProfile';

// Font Awesome "fa-solid fa-user" (Font Awesome Free, icons CC BY 4.0 — https://fontawesome.com/license/free).
const USER_PATH = 'M224 256A128 128 0 1 0 224 0a128 128 0 1 0 0 256zm-45.7 48C79.8 304 0 383.8 0 482.3C0 498.7 13.3 512 29.7 512H418.3c16.4 0 29.7-13.3 29.7-29.7C448 383.8 368.2 304 269.7 304H178.3z';

/** Profile photo, or a default person icon when no photo is set. Pass src to preview an unsaved photo. */
export default function Avatar({ size, src }) {
  const profile = useProfile();
  const photo = src === undefined ? profile.photo : src;
  return (
    <div className={`avatar${size ? ` ${size}` : ''}${photo ? '' : ' avatar-default'}`}>
      {photo ? (
        <img src={photo} alt="" />
      ) : (
        <svg viewBox="0 0 448 512" fill="currentColor" aria-hidden="true"><path d={USER_PATH} /></svg>
      )}
    </div>
  );
}
