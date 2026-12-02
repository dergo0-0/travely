import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { signIn, signOut, signUp } from '../../shared/api/client';
import { getProfile, saveProfile, type Profile } from '../../shared/api/profile';
import AvatarCropper from './AvatarCropper';
import './AuthPage.css';

type AuthMode = 'login' | 'register' | 'account';
type Props = { open: boolean; mode: AuthMode; username: string | null; onClose: () => void; onSuccess: (username: string) => void; onSignOut: () => void; onProfileChange: (profile: Profile) => void };

function PasswordField({ name, placeholder, autoComplete, required = true, disabled = false }: { name: string; placeholder: string; autoComplete: string; required?: boolean; disabled?: boolean }) {
  const [visible, setVisible] = useState(false);
  return <label className="auth-input-wrap">
    <span className="sr-only">{placeholder}</span>
    <input name={name} placeholder={placeholder} type={visible ? 'text' : 'password'} autoComplete={autoComplete} required={required} disabled={disabled} />
    <button className="password-toggle" type="button" aria-label={visible ? 'Приховати пароль' : 'Показати пароль'} aria-pressed={visible} onClick={() => setVisible(!visible)}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>{visible && <path d="m3 3 18 18"/>}</svg>
    </button>
  </label>;
}

export default function AuthPage({ open, mode, username, onClose, onSuccess, onSignOut, onProfileChange }: Props) {
  const dialogRef = useRef<HTMLElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileRetry, setProfileRetry] = useState(0);
  const [avatar, setAvatar] = useState<File | null>(null);
  const [avatarOriginal, setAvatarOriginal] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [cropSource, setCropSource] = useState<File | null>(null);
  const isRegister = mode === 'register';
  useEffect(() => { setError(''); }, [mode]);
  useEffect(() => {
    if (!avatar) { setAvatarPreview(null); return; }
    const url = URL.createObjectURL(avatar);
    setAvatarPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [avatar]);
  useEffect(() => {
    if (open && mode === 'account') return;
    setCropSource(null);
    setAvatar(null);
    setAvatarOriginal(null);
  }, [open, mode]);
  useEffect(() => {
    if (!open || mode !== 'account' || !username) return;
    const controller = new AbortController();
    setError('');
    void getProfile(undefined, controller.signal).then(setProfile).catch(() => { if (!controller.signal.aborted) setError('Не вдалося завантажити профіль.'); });
    return () => controller.abort();
  }, [open, mode, username, profileRetry]);

  async function handleProfileSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setError('');
    const form = new FormData(event.currentTarget);
    if (avatar) form.set('avatar', avatar);
    try {
      const saved = await saveProfile(form);
      setProfile(saved);
      setAvatar(null);
      setAvatarOriginal(null);
      onProfileChange(saved);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Не вдалося зберегти профіль.');
    } finally { setIsLoading(false); }
  }

  function handleAvatarSelection(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      setError('Оберіть JPG, PNG, WebP або GIF.');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError('Фото має бути не більше 8 МБ.');
      return;
    }
    setError('');
    setAvatarOriginal(file);
    setCropSource(file);
  }
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = 'hidden';
    const focusFrame = requestAnimationFrame(() => (dialogRef.current?.querySelector<HTMLElement>('input') ?? dialogRef.current?.querySelector<HTMLElement>('.auth-close'))?.focus());
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const controls = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), input:not(:disabled)'));
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelAnimationFrame(focusFrame);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      previousFocus?.focus();
    };
  }, [open, onClose]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const login = String(data.get('username') ?? '').trim();
    const password = String(data.get('password') ?? '');
    if (isRegister && password !== data.get('confirmation')) {
      setError('Паролі не збігаються. Перевірте підтвердження пароля.');
      return;
    }
    setIsLoading(true);
    setError('');
    try {
      if (isRegister) await signUp(login, password);
      else await signIn(login, password);
      onSuccess(login);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Сталася помилка. Спробуйте ще раз.');
    } finally { setIsLoading(false); }
  }

  return <div className="auth-page" data-open={open} data-mode={mode} aria-hidden={!open} inert={!open} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section ref={dialogRef} className={`auth-card${isRegister ? ' auth-card-register' : ''}`} data-mode={mode} role="dialog" aria-modal="true" aria-hidden={Boolean(cropSource)} inert={Boolean(cropSource)} aria-label={mode === 'account' ? 'Профіль' : isRegister ? 'Реєстрація' : 'Вхід'}>
      <button className="auth-close" type="button" aria-label="Закрити вікно" onClick={onClose}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="M5 5 19 19M19 5 5 19" /></svg></button>
      {mode === 'account' && username ? <div className="auth-account">
        <h1>Мій профіль</h1>
        {!profile && error && <p className="auth-error" role="alert">{error} <button type="button" onClick={() => setProfileRetry((value) => value + 1)}>Спробувати ще раз</button></p>}
        {!profile && !error && <p>Завантажуємо профіль…</p>}
        {profile && <form className="profile-form" key={`${profile.username}-${profile.nickname}-${profile.bio}-${profile.phone}`} onSubmit={handleProfileSave}>
          <div className="profile-avatar-row">
            <div className="profile-avatar-preview">{avatarPreview || profile.avatar ? <img src={avatarPreview || profile.avatar || ''} alt="Ваш аватар" /> : <span aria-hidden="true">{(profile.nickname || username).slice(0, 1).toUpperCase()}</span>}</div>
            <div className="profile-avatar-controls">
              <input ref={avatarInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={handleAvatarSelection} />
              <button className="profile-avatar-pick" type="button" onClick={() => avatarInputRef.current?.click()}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h3l1.5-2h7L17 7h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z" /><circle cx="12" cy="13" r="3.5" /></svg>{profile.avatar || avatar ? 'Змінити фото' : 'Додати фото'}</button>
              {avatar && avatarOriginal && <button className="profile-avatar-adjust" type="button" onClick={() => setCropSource(avatarOriginal)}>Змінити кадр</button>}
              <small>{avatar ? 'Новий аватар з’явиться після збереження профілю.' : 'JPG, PNG, WebP або GIF · до 8 МБ'}</small>
            </div>
          </div>
          <label>Нік<input name="nickname" defaultValue={profile.nickname} maxLength={60} placeholder="Як до вас звертатися" /></label>
          <label>Про себе<textarea name="bio" defaultValue={profile.bio} maxLength={1000} rows={3} placeholder="Кілька слів про ваші мандрівки" /></label>
          <label>Телефон (за бажанням)<input name="phone" type="tel" defaultValue={profile.phone} maxLength={32} placeholder="+380…" /><small>Якщо додасте номер, його бачитимуть усі користувачі.</small></label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="auth-submit" type="submit" disabled={isLoading}>{isLoading ? 'Зберігаємо…' : 'Зберегти профіль'}</button>
        </form>}
        {profile && <a href={`#profile?user=${profile.id}`}>Переглянути публічний профіль</a>}
        <button className="profile-signout" onClick={async () => { await signOut(); onSignOut(); }}>Вийти</button>
      </div> : <>
        <nav className="auth-tabs" aria-label="Авторизація">
          <a href="#login" aria-current={!isRegister ? 'page' : undefined}>Увійти</a>
          <a href="#register" aria-current={isRegister ? 'page' : undefined}>Зареєструватися</a>
        </nav>
        <h1 className="sr-only">{isRegister ? 'Реєстрація' : 'Увійти'}</h1>
        <form className="auth-form" onSubmit={handleSubmit}>
          <label className="auth-input-wrap">
            <span className="sr-only">Електронна пошта або ім’я користувача</span>
            <input name="username" placeholder="Електронна пошта" autoComplete="username" autoCapitalize="none" spellCheck={false} required />
          </label>
          <PasswordField name="password" placeholder="Пароль" autoComplete={isRegister ? 'new-password' : 'current-password'} />
          <div className="auth-confirmation" aria-hidden={!isRegister} inert={!isRegister}>
            <div className="auth-confirmation-inner"><PasswordField name="confirmation" placeholder="Підтвердити пароль" autoComplete="new-password" required={isRegister} disabled={!isRegister} /></div>
          </div>
          <div className="auth-forgot-panel" aria-hidden={isRegister} inert={isRegister}>
            <div className="auth-forgot-inner"><button className="auth-forgot" type="button" disabled={isRegister} onClick={() => setError('Відновлення пароля ще не підключене. Зверніться до адміністратора сайту.')}>Забули пароль?</button></div>
          </div>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="auth-submit" type="submit" disabled={isLoading}>
            {isLoading ? 'Зачекайте…' : <><span className="auth-submit-login" aria-hidden={isRegister}>Увійти</span><span className="auth-submit-register" aria-hidden={!isRegister}>Зареєструватися</span></>}
          </button>
        </form>
      </>}
    </section>
    {cropSource && <AvatarCropper file={cropSource} onApply={(cropped) => { setAvatar(cropped); setCropSource(null); }} onCancel={() => setCropSource(null)} />}
  </div>;
}
