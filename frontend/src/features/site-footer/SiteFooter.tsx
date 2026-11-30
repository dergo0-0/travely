import './SiteFooter.css';
import BrandLogo from '../../shared/ui/BrandLogo';
import statueOfLiberty from './assets/statue-of-liberty.webp';

export default function SiteFooter() {
  return (
    <footer className="site-footer" id="contact">
      <svg
        className="footer-waves"
        viewBox="0 0 1920 557"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M-93.0285 25.6788L-127.135 66.7509C-127.135 66.7509 100.227 -10.8637 336.414 67.7734C625.268 163.946 694.393 457.623 981.06 527.45C1231.47 588.446 1411.33 408.609 1658.27 506.414C1869.25 589.976 1958.76 842.533 1958.76 842.533C1973.34 825.32 1986.31 808.457 1986.31 808.457C1986.31 808.457 1880.13 549.657 1661.76 464.675C1408.97 366.302 1256.64 547.227 1001.36 485.609C714.812 416.446 629.495 133.551 340.362 38.4574Q102.258 -39.8537 -93.0285 25.6788Z" />
        <path d="M-86.2648 160.718L-120.372 201.79C-120.372 201.79 106.991 124.175 343.178 202.813C632.032 298.985 701.157 592.662 987.823 662.489C1238.24 723.485 1418.1 543.649 1665.04 641.453C1876.02 725.015 1965.53 977.572 1965.53 977.572C1980.1 960.359 1993.07 943.496 1993.07 943.496C1993.07 943.496 1886.9 684.696 1668.52 599.714C1415.73 501.341 1263.4 682.266 1008.12 620.648C721.576 551.485 636.259 268.591 347.126 173.496Q109.022 95.1853 -86.2648 160.718Z" />
      </svg>
      <div className="footer-content">
        <div className="footer-brand">
          <img
            className="liberty-statue"
            src={statueOfLiberty}
            alt="Статуя Свободи"
          />
          <a className="brand" href="#home" aria-label="TRAVELY — на головну">
            <BrandLogo className="brand-logo" />
          </a>
          <p>Відкривай нові місця. Створюй свої маршрути!</p>
        </div>
        <nav className="footer-links" aria-label="Навігація у підвалі">
          <a href="#home">Головна</a>
          <a href="#routes">Маршрути</a>
          <a href="#locations">Локації</a>
        </nav>
        <nav className="footer-links" aria-label="Інформація">
          <a href="#posts">Пости</a>
          <a href="#contact">Запитання</a>
        </nav>
      </div>
    </footer>
  );
}
