import { useState } from 'react';
import BrandLogo from '../../shared/ui/BrandLogo';
import './SiteHeader.css';

const navigationLinks = [
  { href: '#home', label: 'Головна сторінка' },
  { href: '#routes', label: 'Маршрути' },
  { href: '#locations', label: 'Локації' },
  { href: '#posts', label: 'Пости' },
];

type SiteHeaderProps = { username: string | null; isPaused: boolean };

export default function SiteHeader({ username, isPaused }: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <header className={`site-header${isPaused ? ' is-paused' : ''}`} aria-hidden={isPaused} inert={isPaused}>
      <a className="brand" href="#home" aria-label="TRAVELY — на головну">
        <BrandLogo className="brand-logo" />
      </a>
      <button className="mobile-menu-toggle" type="button" aria-label="Відкрити навігацію" aria-expanded={menuOpen} aria-controls="main-navigation" onClick={() => setMenuOpen((open) => !open)}>☰</button>
      <nav className={`main-nav${menuOpen ? ' is-open' : ''}`} id="main-navigation" aria-label="Головна навігація">
        {navigationLinks.map(({ href, label }) => (
          <a key={href} href={href} onClick={() => setMenuOpen(false)}>
            {label}
          </a>
        ))}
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
