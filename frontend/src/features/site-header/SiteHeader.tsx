import { useState } from 'react';
import BrandLogo from '../../shared/ui/BrandLogo';
import './SiteHeader.css';

type SiteHeaderProps = { username: string | null; avatar: string | null; isPaused: boolean; collectionSearch: string; currentRoute: string };

export default function SiteHeader({ username, avatar, isPaused, collectionSearch, currentRoute }: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const params = new URLSearchParams(collectionSearch);
  const city = params.get('city') ?? '';
  const cityQuery = city ? `?city=${encodeURIComponent(city)}` : '';
  const navigationLinks = [
    { href: '#home', label: 'Головна' },
    ...(city ? [{ href: `#collection?${collectionSearch}`, label: 'Підбірка', isCollection: true }] : []),
    { href: city ? `#routes?${collectionSearch}` : '#routes', label: 'Маршрути' },
    { href: `#locations${cityQuery}`, label: 'Локації' },
    { href: `#posts${cityQuery}`, label: 'Пости' },
  ];
  return (
    <header className={`site-header${isPaused ? ' is-paused' : ''}`} aria-hidden={isPaused} inert={isPaused}>
      <a className="brand" href="#home" aria-label="TRAVELY — на головну">
        <BrandLogo className="brand-logo" />
      </a>
      <button className={`mobile-menu-toggle${username ? ' has-account' : ''}${menuOpen ? ' is-open' : ''}`} type="button" aria-label={menuOpen ? username ? 'Закрити меню профілю' : 'Закрити навігацію' : username ? 'Відкрити меню профілю' : 'Відкрити навігацію'} aria-expanded={menuOpen} aria-controls="main-navigation" onClick={() => setMenuOpen((open) => !open)}>
        {username ? avatar ? <img src={avatar} alt="" /> : <span aria-hidden="true">{username.slice(0, 1).toLocaleUpperCase('uk')}</span> : <span className="menu-icon" aria-hidden="true"><span /><span /><span /></span>}
      </button>
      <nav className={`main-nav${menuOpen ? ' is-open' : ''}`} id="main-navigation" aria-label="Головна навігація">
        {navigationLinks.map(({ href, label, isCollection }) => (
          <a key={label} className={isCollection ? 'collection-nav-link' : undefined} href={href} aria-current={currentRoute === href.split('?')[0] ? 'page' : undefined} onClick={() => setMenuOpen(false)}>
            {label}
          </a>
        ))}
        <div className="mobile-menu-account">
          {username ? <a href="#account" onClick={() => setMenuOpen(false)}>Мій профіль <span>{username}</span></a> : <>
            <a href="#login" onClick={() => setMenuOpen(false)}>Увійти</a>
            <a className="mobile-menu-register" href="#register" onClick={() => setMenuOpen(false)}>Зареєструватися</a>
          </>}
        </div>
      </nav>
      <div className="header-actions">
        {username ? <a className="header-login" href="#account" aria-label={`Профіль: ${username}`}>Профіль</a> : <>
          <a className="header-login" href="#login">Увійти</a>
          <a className="header-register" href="#register">Зареєструватися</a>
        </>}
      </div>
    </header>
  );
}
