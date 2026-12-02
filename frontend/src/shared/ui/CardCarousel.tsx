import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import Icon from './Icon';
import './CardCarousel.css';

type Props<T> = {
  items: T[];
  itemKey: (item: T) => string | number;
  renderItem: (item: T) => ReactNode;
  label: string;
  itemName: string;
  desktop?: number;
  tablet?: number;
  className?: string;
};

function columns(desktop: number, tablet: number) {
  return window.innerWidth <= 700 ? 1 : window.innerWidth <= 900 ? tablet : desktop;
}

export default function CardCarousel<T>({ items, itemKey, renderItem, label, itemName, desktop = 3, tablet = 2, className = '' }: Props<T>) {
  const track = useRef<HTMLDivElement>(null);
  const currentIndex = useRef(items.length);
  const [visibleCards, setVisibleCards] = useState(() => columns(desktop, tablet));
  const looping = items.length > visibleCards;
  const signature = items.map(itemKey).join('|');
  const gap = visibleCards === 1 ? 14 : visibleCards === 2 ? 18 : 22;
  const cardWidth = looping
      ? `calc((100% - ${(visibleCards - 1) * gap}px) / ${visibleCards})`
      : `min(calc((100% - ${(items.length - 1) * gap}px) / ${items.length}), 540px)`;
  const style = { '--carousel-gap': `${gap}px`, '--carousel-card-width': cardWidth } as CSSProperties;

  useEffect(() => {
    const update = () => setVisibleCards(columns(desktop, tablet));
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [desktop, tablet]);

  function cardPosition(index: number) {
    const element = track.current;
    const first = element?.firstElementChild as HTMLElement | null;
    const card = element?.children[index] as HTMLElement | undefined;
    return first && card ? card.offsetLeft - first.offsetLeft : 0;
  }

  function nearestIndex() {
    const element = track.current;
    const first = element?.firstElementChild as HTMLElement | null;
    const second = element?.children[1] as HTMLElement | undefined;
    if (!element || !first || !second) return 0;
    const step = second.offsetLeft - first.offsetLeft;
    return step > 0 ? Math.round(element.scrollLeft / step) : 0;
  }

  function move(direction: -1 | 1) {
    const element = track.current;
    if (!element || !looping) return;
    const next = currentIndex.current + direction;
    if (next < 0 || next >= items.length * 3) return;
    currentIndex.current = next;
    element.scrollTo({ left: cardPosition(next), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }

  useLayoutEffect(() => {
    const element = track.current;
    if (!element) return;
    if (!looping) { element.scrollTo({ left: 0, behavior: 'instant' }); return; }
    currentIndex.current = items.length;
    element.scrollTo({ left: cardPosition(currentIndex.current), behavior: 'instant' });

    function wrapAtEnd() {
      const index = nearestIndex();
      currentIndex.current = index;
      if (index < items.length || index >= items.length * 2) {
        const middleIndex = items.length + ((index % items.length) + items.length) % items.length;
        currentIndex.current = middleIndex;
        element?.scrollTo({ left: cardPosition(middleIndex), behavior: 'instant' });
      }
    }
    function keepPosition() { element?.scrollTo({ left: cardPosition(currentIndex.current), behavior: 'instant' }); }
    element.addEventListener('scrollend', wrapAtEnd);
    window.addEventListener('resize', keepPosition);
    return () => { element.removeEventListener('scrollend', wrapAtEnd); window.removeEventListener('resize', keepPosition); };
  }, [signature, looping, visibleCards]);

  useEffect(() => {
    if (!looping || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      if (document.hidden || track.current?.contains(document.activeElement)) return;
      move(1);
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [signature, looping, visibleCards]);

  const copies = looping ? [0, 1, 2] : [1];
  return <section className={`card-carousel ${className}`} style={style} role="region" aria-roledescription="карусель" aria-label={label}>
    {looping && <div className="card-carousel-controls">
      <button type="button" aria-label={`Назад: ${itemName}`} onClick={() => move(-1)}><Icon name="arrow-left" /></button>
      <button type="button" aria-label={`Далі: ${itemName}`} onClick={() => move(1)}><Icon name="arrow-right" /></button>
    </div>}
    <div className="card-carousel-track" ref={track} aria-live="off">
      {copies.flatMap((copy) => items.map((item) => <div className="card-carousel-slot" key={`${copy}-${itemKey(item)}`} aria-hidden={copy !== 1 || undefined} inert={copy !== 1 || undefined}>
        {renderItem(item)}
      </div>))}
    </div>
  </section>;
}
