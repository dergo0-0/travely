import { useState, type FormEvent } from 'react';
import Icon from '../../shared/ui/Icon';
import './DestinationSearch.css';

export default function DestinationSearch() {
  const [error, setError] = useState('');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const city = String(formData.get('city') ?? '').trim();
    const date = String(formData.get('date') ?? '');
    const people = String(formData.get('people') ?? '');
    setError('');
    const query = new URLSearchParams();
    if (city) query.set('city', city);
    if (date) query.set('date', date);
    if (people) query.set('people', people);
    window.location.hash = `routes?${query}`;
  }

  return (
    <section className="search-section" id="destinations">
      <div className="search-content">
        <p className="eyebrow light">ТВОЯ НАСТУПНА ПРИГОДА</p>
        <h2>ОБЕРІТЬ НАПРЯМОК</h2>
        <p className="search-intro">
          Знаходьте цікаві місця, збирайте ідеї та відкривайте світ по-новому.
        </p>
        <form className="search-form" onSubmit={handleSubmit}>
          <label className="field">
            <Icon className="field-icon" name="location" />
            <input name="city" type="text" inputMode="search" placeholder="Місто або місце" aria-label="Місто або місце" />
          </label>
          <label className="field">
            <Icon className="field-icon" name="calendar" />
            <input name="date" type="date" aria-label="Дата подорожі" />
          </label>
          <label className="field">
            <Icon className="field-icon" name="users" />
            <select name="people" aria-label="Кількість мандрівників"><option value="">Мандрівники</option><option value="5">5+</option><option value="10">10+</option><option value="20">20+</option></select>
          </label>
          <button type="submit">Пошук</button>
        </form>
        <div className="search-results" aria-live="polite">
          {error && <p className="search-message is-error" role="status">{error}</p>}
        </div>
      </div>
    </section>
  );
}
