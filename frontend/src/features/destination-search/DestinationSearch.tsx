import { useState, type FormEvent } from 'react';
import Icon from '../../shared/ui/Icon';
import { peopleSuggestions } from '../../shared/people';
import { resolveCity, withoutCityDigits } from '../../shared/api/cities';
import './DestinationSearch.css';

export default function DestinationSearch() {
  const [error, setError] = useState('');
  const [searching, setSearching] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const city = String(formData.get('city') ?? '').trim();
    const date = String(formData.get('date') ?? '');
    const people = String(formData.get('people') ?? '');
    if (!city || searching) { if (!city) setError('Вкажіть місто для пошуку.'); return; }
    setError('');
    setSearching(true);
    try {
      const verifiedCity = await resolveCity(city);
      const query = new URLSearchParams({ city: verifiedCity });
      if (date) query.set('date', date);
      if (people) query.set('people', people);
      window.location.hash = `collection?${query}`;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Не вдалося перевірити місто.');
    } finally { setSearching(false); }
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
            <input name="city" type="text" inputMode="search" maxLength={100} placeholder="Введіть місто" aria-label="Місто" onInput={(event) => { event.currentTarget.value = withoutCityDigits(event.currentTarget.value); }} />
          </label>
          <label className="field">
            <Icon className="field-icon" name="calendar" />
            <input name="date" type="date" aria-label="Дата подорожі" />
          </label>
          <label className="field">
            <Icon className="field-icon" name="users" />
            <input name="people" type="number" min="1" max="1000" step="1" inputMode="numeric" list="destination-people" placeholder="Скільки вас?" aria-label="Кількість мандрівників" />
            <datalist id="destination-people">{peopleSuggestions.map((count) => <option key={count} value={count} />)}</datalist>
          </label>
          <button type="submit" disabled={searching}>{searching ? 'Перевіряємо…' : 'Пошук'}</button>
        </form>
        <div className="search-results" aria-live="polite">
          {error && <p className="search-message is-error" role="status">{error}</p>}
        </div>
      </div>
    </section>
  );
}
