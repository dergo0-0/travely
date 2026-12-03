import { useEffect, useRef, useState, type FormEvent } from 'react';
import Icon from '../../shared/ui/Icon';
import CardCarousel from '../../shared/ui/CardCarousel';
import { getRoute, getRoutes, rateRoute, saveRoute, type RoutePoint, type TravelRoute } from '../../shared/api/routes';
import { searchLocations, type Location } from '../../shared/api/locations';
import { peopleSuggestions } from '../../shared/people';
import { canonicalCity } from '../../shared/city';
import { withoutCityDigits } from '../../shared/api/cities';
import RouteMap from './RouteMap';
import './RoutesPage.css';

type Props = { id?: number; create?: boolean; username: string | null; city?: string; date?: string; people?: number };

const plural = (count: number, one: string, few: string, many: string) => {
  const category = new Intl.PluralRules('uk').select(count);
  return `${count} ${category === 'one' ? one : category === 'few' ? few : many}`;
};

export default function RoutesPage({ id, create, username, city = '', date = '', people = 0 }: Props) {
  const [routes, setRoutes] = useState<TravelRoute[]>([]);
  const [route, setRoute] = useState<TravelRoute | null>(null);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState(city);
  const [dateFilter, setDateFilter] = useState(date);
  const [peopleFilter, setPeopleFilter] = useState(people);
  const [points, setPoints] = useState<RoutePoint[]>([]);
  const [mapCenter, setMapCenter] = useState<RoutePoint | undefined>();
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState('');
  const coverInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setQuery(city); setDateFilter(date); setPeopleFilter(people); }, [city, date, people]);

  useEffect(() => {
    if (!coverFile) { setCoverPreview(''); return; }
    const url = URL.createObjectURL(coverFile);
    setCoverPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [coverFile]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError('');
    const promise = id ? getRoute(id, controller.signal).then(setRoute) : getRoutes(controller.signal).then(setRoutes);
    void promise.catch((cause: unknown) => { if (!(cause instanceof Error && cause.name === 'AbortError')) setError('Не вдалося завантажити маршрути.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id, create]);

  useEffect(() => {
    if (!create) return;
    const controller = new AbortController();
    void searchLocations('', controller.signal).then(setLocations).catch(() => undefined);
    return () => controller.abort();
  }, [create]);

  const normalized = query.trim().toLocaleLowerCase('uk');
  const normalizedCity = canonicalCity(query.trim()).toLocaleLowerCase('uk');
  const visible = routes.filter((item) =>
    (!normalized || `${item.city} ${item.country} ${item.title}`.toLocaleLowerCase('uk').includes(normalized) || canonicalCity(item.city).toLocaleLowerCase('uk').includes(normalizedCity))
    && (!dateFilter || item.start_date === dateFilter)
    && (!peopleFilter || item.min_people <= peopleFilter)
  );

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (points.length < 2) { setError('Поставте на мапі щонайменше дві точки.'); return; }
    const form = new FormData(event.currentTarget);
    form.set('points', JSON.stringify(points));
    if (!form.get('start_date')) form.delete('start_date');
    if (!(form.get('image') instanceof File && (form.get('image') as File).size)) form.delete('image');
    setBusy(true); setError('');
    try { const saved = await saveRoute(form); window.location.hash = `#route?id=${saved.id}`; }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Не вдалося створити маршрут.'); }
    finally { setBusy(false); }
  }

  async function vote(score: number) {
    if (!route) return;
    setBusy(true); setError('');
    try { setRoute(await rateRoute(route.id, score)); }
    catch { setError('Не вдалося зберегти оцінку. Спробуйте ще раз.'); }
    finally { setBusy(false); }
  }

  if (create) return <main className="routes-page">
    <a className="routes-back" href="#routes"><Icon name="arrow-left" /> Усі маршрути</a>
    <div className="routes-heading"><p className="eyebrow">ВАША ПОДОРОЖ</p><h1>Створити маршрут</h1><p>Додайте точки на мапі в порядку подорожі та розкажіть про свій план.</p></div>
    {!username ? <p>Щоб створити маршрут, <a href="#register">зареєструйтеся</a> або <a href="#login">увійдіть</a>.</p> : <form className="route-form" onSubmit={submit}>
      <div className="route-form-grid"><label>Назва маршруту<input name="title" required maxLength={160} placeholder="Вихідні у Львові" /></label><label>Місто<input name="city" required maxLength={100} defaultValue={city} onInput={(event) => { event.currentTarget.value = withoutCityDigits(event.currentTarget.value); }} placeholder="Львів" /></label><label>Країна<input name="country" maxLength={100} placeholder="Україна" /></label><label>Дата подорожі<input name="start_date" type="date" defaultValue={date} /></label><label>Мінімум мандрівників<input name="min_people" type="number" min="1" max="1000" step="1" inputMode="numeric" list="route-people" defaultValue={1} required /><datalist id="route-people">{peopleSuggestions.map((count) => <option key={count} value={count} />)}</datalist></label></div>
      <label>Опис маршруту<textarea name="description" required rows={5} placeholder="Що варто побачити дорогою?" /></label>
      <div className="route-cover-field">
        <span className="route-cover-title">Фото обкладинки <small>за бажанням</small></span>
        <label className={`route-cover-picker${coverPreview ? ' has-preview' : ''}`}>
          <input ref={coverInputRef} name="image" type="file" accept="image/jpeg,image/png,image/webp,image/gif" aria-label="Обрати фото обкладинки" onChange={(event) => setCoverFile(event.target.files?.[0] ?? null)} />
          {coverPreview && <img className="route-cover-preview" src={coverPreview} alt="" />}
          <span className="route-cover-picker-content">
            <span className="route-cover-icon"><Icon name="image" /></span>
            <span className="route-cover-picker-text"><strong>{coverFile ? 'Змінити фото' : 'Обрати фото'}</strong><small>{coverFile ? coverFile.name : 'JPEG, PNG, WebP або GIF'}</small></span>
          </span>
        </label>
        {coverFile && <button className="route-cover-remove" type="button" onClick={() => { setCoverFile(null); if (coverInputRef.current) coverInputRef.current.value = ''; }}><Icon name="close" /> Прибрати фото</button>}
      </div>
      <div className="route-map-heading"><h2>Точки маршруту</h2><p>Натискайте на мапі, щоб додати зупинки. Можна також вибрати локацію нижче.</p></div>
      <RouteMap points={points} onAdd={(point) => setPoints((current) => [...current, point])} center={mapCenter} />
      <div className="route-point-actions"><select aria-label="Додати відому локацію" defaultValue="" onChange={(event) => { const found = locations.find((item) => item.id === Number(event.target.value)); if (found && found.latitude != null && found.longitude != null) { const point = { lat: found.latitude, lng: found.longitude }; setMapCenter(point); setPoints((current) => [...current, point]); } event.target.value = ''; }}><option value="">Додати відому локацію…</option>{locations.filter((item) => item.latitude != null && item.longitude != null).map((item) => <option key={item.id} value={item.id}>{item.name} · {item.city}</option>)}</select><button type="button" disabled={!points.length} onClick={() => setPoints((current) => current.slice(0, -1))}>Прибрати останню точку</button></div>
      <p className="route-point-count">Точок: {points.length} · потрібно щонайменше 2</p>
      {error && <p className="route-error" role="alert">{error}</p>}
      <button className="route-primary" disabled={busy} type="submit">{busy ? 'Публікуємо…' : 'Опублікувати маршрут'}</button>
    </form>}
  </main>;

  if (id) return <main className="routes-page"><a className="routes-back" href="#routes"><Icon name="arrow-left" /> Усі маршрути</a>
    {loading && <p>Завантажуємо маршрут…</p>}{error && <p className="route-error" role="alert">{error}</p>}
    {route && <article className="route-detail">
      {route.image && <img className="route-cover" src={route.image} alt="" />}
      <p className="eyebrow">МАРШРУТ МАНДРІВНИКА</p><h1>{route.title}</h1>
      <div className="route-meta"><span>{route.city}{route.country && `, ${route.country}`}</span><span>{route.start_date ? new Intl.DateTimeFormat('uk-UA', { dateStyle: 'long' }).format(new Date(`${route.start_date}T12:00:00`)) : 'Будь-яка дата'}</span><span>{route.min_people === 1 ? 'Будь-яка компанія' : `${route.min_people}+ мандрівників`}</span></div>
      <p className="route-description">{route.description}</p><RouteMap points={route.points} />
      <p>Автор: <a href={`#profile?user=${route.author_id}`}>{route.author}</a></p>
      <div className="route-rating"><strong>Оцінка: {route.rating ? `${route.rating} / 5` : 'ще немає'}</strong><span>{plural(route.ratings_count, 'оцінка', 'оцінки', 'оцінок')}</span><div aria-label="Оцінити маршрут">{[1, 2, 3, 4, 5].map((score) => <button key={score} type="button" disabled={busy || !username} aria-label={plural(score, 'зірка', 'зірки', 'зірок')} aria-pressed={route.my_rating === score} onClick={() => void vote(score)}>{score <= (route.my_rating ?? 0) ? '★' : '☆'}</button>)}</div>{!username && <a href="#login">Увійдіть, щоб оцінити</a>}</div>
    </article>}
  </main>;

  return <main className="routes-page"><div className="routes-heading"><p className="eyebrow">ПЛАНУЙТЕ ТА ВІДКРИВАЙТЕ</p><h1>Маршрути</h1><p>Мапи та плани подорожей від спільноти.</p></div>
    <div className="routes-filters"><label>Місто або назва<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Знайти маршрут" /></label><label>Дата<input type="date" value={dateFilter} onChange={(event) => setDateFilter(event.target.value)} /></label><label>Кількість людей<input type="number" min="1" max="1000" step="1" inputMode="numeric" list="filter-people" value={peopleFilter || ''} onChange={(event) => setPeopleFilter(event.target.value ? Number(event.target.value) : 0)} placeholder="Будь-яка" /><datalist id="filter-people">{peopleSuggestions.map((count) => <option key={count} value={count} />)}</datalist></label><a className="route-primary routes-create" href={username ? '#route/new' : '#register'}>Створити маршрут</a></div>
    {loading && <p>Завантажуємо маршрути…</p>}{error && <p className="route-error" role="alert">{error}</p>}
    {!loading && !error && visible.length === 0 && <div className="routes-empty" role="status"><Icon name="map" /><h2>{routes.length ? 'За цим запитом маршрутів немає' : 'Подорожі починаються з маршруту'}</h2><p>{routes.length ? 'Спробуйте інше місто, дату або кількість людей.' : 'Додайте свій улюблений шлях і поділіться ним із мандрівниками.'}</p><a className="route-primary" href={username ? '#route/new' : '#register'}>Створити маршрут</a></div>}
    {!loading && !error && visible.length > 0 && <CardCarousel className="routes-grid" items={visible} itemKey={(item) => item.id} label="Маршрути мандрівників" itemName="маршрут" desktop={2} tablet={2} renderItem={(item) => <a href={`#route?id=${item.id}`} className="route-card"><div className="route-card-art">{item.image ? <img src={item.image} alt="" /> : <Icon name="map" />}</div><div><small>{item.city} · {item.min_people === 1 ? 'Будь-яка компанія' : `${item.min_people}+ людей`}</small><h2>{item.title}</h2><p>{item.description}</p><span>★ {item.rating ?? '—'} · {plural(item.ratings_count, 'оцінка', 'оцінки', 'оцінок')}</span></div></a>} />}
  </main>;
}
