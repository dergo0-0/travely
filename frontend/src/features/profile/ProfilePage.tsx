import { useEffect, useState } from 'react';
import Icon from '../../shared/ui/Icon';
import { getProfile, type Profile } from '../../shared/api/profile';
import './ProfilePage.css';

export default function ProfilePage({ user, currentUserId }: { user: number; currentUserId: number | null }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    setError('');
    setProfile(null);
    if (!Number.isInteger(user) || user < 1) { setError('Профіль не знайдено.'); return; }
    const controller = new AbortController();
    void getProfile(user, controller.signal)
      .then((loadedProfile) => {
        if (controller.signal.aborted) return;
        setProfile(loadedProfile);
        setError('');
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted || (cause instanceof Error && cause.name === 'AbortError')) return;
        setError('Профіль не знайдено.');
      });
    return () => controller.abort();
  }, [user]);
  return <main className="public-profile">
    <a href="#posts"><Icon name="arrow-left" /> До постів</a>
    {!profile && error && <p role="alert">{error}</p>}
    {!profile && !error && <p>Завантажуємо профіль…</p>}
    {profile && <article className="public-profile-card">
      {profile.avatar ? <img className="public-profile-avatar" src={profile.avatar} alt="" /> : <span className="public-profile-avatar placeholder" aria-hidden="true">{profile.nickname.slice(0, 1).toUpperCase()}</span>}
      <p className="eyebrow">ПРОФІЛЬ МАНДРІВНИКА</p>
      <h1>{profile.nickname}</h1>
      {profile.bio && <p>{profile.bio}</p>}
      {profile.phone && <a href={`tel:${profile.phone.replace(/[^+\d]/g, '')}`}>{profile.phone}</a>}
      {currentUserId === profile.id && <a className="public-profile-edit" href="#account">Редагувати профіль</a>}
    </article>}
  </main>;
}
