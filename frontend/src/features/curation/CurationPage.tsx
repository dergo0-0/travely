import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import Icon from '../../shared/ui/Icon';
import CardCarousel from '../../shared/ui/CardCarousel';
import { canonicalCity } from '../../shared/city';
import { resolveCity, withoutCityDigits } from '../../shared/api/cities';
import { peopleSuggestions } from '../../shared/people';
import { searchLocations, type Location } from '../../shared/api/locations';
import { getCityCovers, getCityPosts, saveCityCover, saveCityPost, type CityCover, type CityPost } from '../../shared/api/cityContent';
import { curatedLocations } from '../locations/curatedLocations';
import tokyoHero from './assets/tokyo-hero.webp';
import './CurationPage.css';

type Props = { query: string; date?: string; people?: string; username: string | null; userId: number | null; editPostId?: number };

type CollectionPlace = { key: string; name: string; image: string | null; category: string; place: string; href: string; rating?: string; reviews?: string };

function LocationCarousel({ title, places }: { title: string; places: CollectionPlace[] }) {
  const track = useRef<HTMLDivElement>(null);
  const currentIndex = useRef(places.length);
  const [visibleCards, setVisibleCards] = useState(() => window.innerWidth <= 700 ? 1 : window.innerWidth <= 900 ? 2 : 4);
  const looping = places.length > visibleCards;
  const signature = places.map((place) => place.key).join('|');
  const copies = looping ? [0, 1, 2] : [1];
  const gap = visibleCards === 1 ? 13 : visibleCards === 2 ? 16 : 20;
  const stageStyle = looping ? undefined : { '--card-width': `calc((100% - ${(places.length - 1) * gap}px) / ${places.length})` } as CSSProperties;

  useEffect(() => {
    const updateVisibleCards = () => setVisibleCards(window.innerWidth <= 700 ? 1 : window.innerWidth <= 900 ? 2 : 4);
    window.addEventListener('resize', updateVisibleCards);
    return () => window.removeEventListener('resize', updateVisibleCards);
  }, []);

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
    if (next < 0 || next >= places.length * 3) return;
    currentIndex.current = next;
    element.scrollTo({ left: cardPosition(next), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }

  useLayoutEffect(() => {
    const element = track.current;
    if (!element || !looping) return;
    currentIndex.current = places.length;
    element.scrollTo({ left: cardPosition(currentIndex.current), behavior: 'instant' });

    function wrapAtEnd() {
      if (!element) return;
      const index = nearestIndex();
      currentIndex.current = index;
      if (index < places.length || index >= places.length * 2) {
        const middleIndex = places.length + ((index % places.length) + places.length) % places.length;
        currentIndex.current = middleIndex;
        element.scrollTo({ left: cardPosition(middleIndex), behavior: 'instant' });
      }
    }
    function keepPosition() { element?.scrollTo({ left: cardPosition(currentIndex.current), behavior: 'instant' }); }
    element.addEventListener('scrollend', wrapAtEnd);
    window.addEventListener('resize', keepPosition);
    return () => { element.removeEventListener('scrollend', wrapAtEnd); window.removeEventListener('resize', keepPosition); };
  }, [signature, looping]);

  useEffect(() => {
    if (!looping || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      if (document.hidden || track.current?.contains(document.activeElement)) return;
      move(1);
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [signature, looping]);

  return <section className="curation-carousel" aria-label={title}>
    <div className="curation-carousel-heading"><h2>{title}</h2></div>
    <div className="curation-carousel-stage" style={stageStyle}>
      <div className="curation-carousel-track" ref={track}>
      {copies.flatMap((copy) => places.map((place) => <a className="curation-place-card" href={place.href} key={`${copy}-${place.key}`} aria-hidden={looping && copy !== 1 ? true : undefined} tabIndex={looping && copy !== 1 ? -1 : undefined}>
        <span className="curation-place-image">{place.image ? <img src={place.image} alt="" loading="lazy" /> : <Icon name="map" />}</span>
        <strong>{place.name}</strong>
        <span className="curation-place-meta">{place.rating && <>{place.rating} <span className="curation-stars" aria-label="Рейтинг">★★★★★</span> {place.reviews && <span>({place.reviews})</span>} · </>}{place.place}</span>
        <span className="curation-place-category">{place.category}</span>
      </a>))}
      </div>
      {looping && <div className="curation-carousel-arrows">
        <button type="button" aria-label={`Попереднє місце: ${title}`} onClick={() => move(-1)}><Icon name="arrow-left" /></button>
        <button type="button" aria-label={`Наступне місце: ${title}`} onClick={() => move(1)}><Icon name="arrow-right" /></button>
      </div>}
    </div>
  </section>;
}

export default function CurationPage({ query, date = '', people = '', username, userId, editPostId }: Props) {
  const destination = canonicalCity(query || 'Tokyo');
  const isTokyo = /^(токіо|токио|tokyo)$/i.test(destination);
  const [input, setInput] = useState(destination);
  const [citySearchError, setCitySearchError] = useState('');
  const [citySearching, setCitySearching] = useState(false);
  const [tripDate, setTripDate] = useState(date);
  const [tripPeople, setTripPeople] = useState(people);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [category, setCategory] = useState('');
  const [placeSearch, setPlaceSearch] = useState('');
  const [cover, setCover] = useState<CityCover | null>(null);
  const [posts, setPosts] = useState<CityPost[]>([]);
  const [postSearch, setPostSearch] = useState('');
  const [contentLoading, setContentLoading] = useState(true);
  const [contentError, setContentError] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<number | null>(null);
  const [postTitle, setPostTitle] = useState('');
  const [postBody, setPostBody] = useState('');
  const [postImage, setPostImage] = useState<File | null>(null);
  const [coverImage, setCoverImage] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const postFormRef = useRef<HTMLFormElement>(null);
  const openedEditRef = useRef<number | null>(null);

  useEffect(() => { setInput(destination); setPlaceSearch(''); }, [destination]);
  useEffect(() => { setTripDate(date); setTripPeople(people); }, [date, people]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setCategory('');
    void searchLocations(destination, controller.signal)
      .then((results) => setLocations(results))
      .catch((cause: unknown) => {
        if (cause instanceof Error && cause.name === 'AbortError') return;
        setLocations([]);
        setError('Не вдалося завантажити локації. Спробуйте ще раз пізніше.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [destination]);

  useEffect(() => {
    const controller = new AbortController();
    setContentLoading(true);
    setContentError(false);
    setCover(null);
    setPosts([]);
    setPostSearch('');
    setFormOpen(false);
    setEditingPost(null);
    setSaveError('');
    void Promise.allSettled([getCityCovers(destination, controller.signal), getCityPosts(destination, controller.signal)])
      .then(([covers, cityPosts]) => {
        if (controller.signal.aborted) return;
        if (covers.status === 'fulfilled') setCover(covers.value[0] ?? null);
        if (cityPosts.status === 'fulfilled') setPosts(cityPosts.value);
        setContentError(cityPosts.status === 'rejected');
      })
      .finally(() => { if (!controller.signal.aborted) setContentLoading(false); });
    return () => controller.abort();
  }, [destination]);

  const featured = curatedLocations.filter((place) => canonicalCity(place.city) === destination);
  const categories = [...new Set([...featured.map((place) => place.category), ...locations.map((location) => location.category)].filter(Boolean))];
  const searchTerm = placeSearch.trim().toLocaleLowerCase('uk');
  const matchesPlace = (place: { name: string; category: string; city: string }) => !searchTerm || `${place.name} ${place.category} ${place.city}`.toLocaleLowerCase('uk').includes(searchTerm);
  const visibleFeatured = featured.filter((place) => (!category || place.category === category) && matchesPlace(place));
  const visibleLocations = locations.filter((location) => (!category || location.category === category) && matchesPlace(location));
  const collectionPlaces: CollectionPlace[] = [
    ...visibleFeatured.map((place) => ({ key: place.slug, name: place.name, image: place.image, category: place.category, place: place.city, href: `#location?curated=${place.slug}&from=collection`, rating: place.rating, reviews: place.reviews })),
    ...visibleLocations.map((place) => ({ key: `user-${place.id}`, name: place.name, image: place.image || place.photos?.[0] || null, category: place.category || 'Місця мандрівників', place: [place.city, place.country].filter(Boolean).join(', '), href: `#location?id=${place.id}&from=collection` })),
  ];
  const groups = [...new Set(collectionPlaces.map((place) => place.category))]
    .sort((left, right) => (left === 'Культурні об’єкти та пам’ятки' ? -1 : right === 'Культурні об’єкти та пам’ятки' ? 1 : 0))
    .map((title) => ({ title, places: collectionPlaces.filter((place) => place.category === title) }));
  const visiblePosts = posts.filter((post) => `${post.title} ${post.body}`.toLocaleLowerCase('uk').includes(postSearch.trim().toLocaleLowerCase('uk')));

  useEffect(() => {
    if (!editPostId || openedEditRef.current === editPostId || contentLoading) return;
    const post = posts.find((item) => item.id === editPostId && item.author_id === userId);
    if (post) {
      openedEditRef.current = editPostId;
      startPost(post);
    }
  }, [editPostId, contentLoading, posts, userId]);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (citySearching) return;
    setCitySearchError('');
    setCitySearching(true);
    try {
      const next = await resolveCity(input);
      const params = new URLSearchParams({ city: next });
      if (tripDate) params.set('date', tripDate);
      if (tripPeople) params.set('people', tripPeople);
      const nextHash = `#collection?${params}`;
      if (window.location.hash === nextHash) {
        setInput(next);
        return;
      }
      window.location.hash = nextHash;
    } catch (cause) {
      setCitySearchError(cause instanceof Error ? cause.message : 'Не вдалося перевірити місто.');
    } finally { setCitySearching(false); }
  }

  function startPost(post?: CityPost) {
    setEditingPost(post?.id ?? null);
    setPostTitle(post?.title ?? '');
    setPostBody(post?.body ?? '');
    setPostImage(null);
    setSaveError('');
    setFormOpen(true);
    window.setTimeout(() => postFormRef.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'center' }), 50);
  }

  async function handlePostSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setSaveError('');
    try {
      const saved = await saveCityPost(destination, postTitle.trim(), postBody.trim(), postImage, editingPost ?? undefined);
      setPosts((current) => editingPost ? current.map((post) => post.id === saved.id ? saved : post) : [saved, ...current]);
      setFormOpen(false);
      setEditingPost(null);
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : 'Не вдалося зберегти допис.');
    } finally { setSaving(false); }
  }

  async function handleCoverSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!coverImage) return;
    setSaving(true);
    setSaveError('');
    try {
      setCover(await saveCityCover(destination, coverImage, cover?.uploaded_by_id === userId ? cover.id : undefined));
      setCoverImage(null);
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : 'Не вдалося зберегти фото.');
    } finally { setSaving(false); }
  }

  return (
    <main className="curation-page">
      <section className={`curation-hero${isTokyo ? ' is-tokyo' : ''}`} aria-labelledby="curation-title">
        {(cover || isTokyo) && <img className="curation-hero-image" src={cover?.image || tokyoHero} alt={cover ? `Головне фото міста ${destination}` : 'Пагода, цвітіння сакури та гора Фудзі'} />}
        <h1 id="curation-title">{isTokyo ? 'TOKYO' : destination.toLocaleUpperCase('uk')}</h1>
        <form className="curation-hero-fields" onSubmit={handleSearch} aria-label="Параметри подорожі">
          <label className="curation-field">
            <Icon name="location" />
            <input value={input} onChange={(event) => { setInput(withoutCityDigits(event.target.value)); setCitySearchError(''); }} placeholder="Введіть місто" aria-label="Місто" maxLength={100} required />
          </label>
          <label className="curation-field">
            <Icon name="calendar" />
            <input type="date" value={tripDate} onChange={(event) => setTripDate(event.target.value)} aria-label="Дата маршруту" />
          </label>
          <label className="curation-field">
            <Icon name="users" />
            <input type="number" min="1" max="1000" step="1" inputMode="numeric" list="curation-people" value={tripPeople} onChange={(event) => setTripPeople(event.target.value)} placeholder="Скільки вас?" aria-label="Кількість мандрівників" />
            <datalist id="curation-people">{peopleSuggestions.map((count) => <option key={count} value={count} />)}</datalist>
          </label>
          <button className="curation-search-button" type="submit" disabled={citySearching}>{citySearching ? 'Перевіряємо…' : 'Пошук'}</button>
          {citySearchError && <p className="curation-city-error" role="alert">{citySearchError}</p>}
        </form>
      </section>

      <section className="curation-results" id="collection-results" aria-labelledby="curation-results-title">
        <div className="curation-location-search-row">
          <label className="curation-location-search"><Icon name="location" /><input type="search" value={placeSearch} onChange={(event) => setPlaceSearch(event.target.value)} placeholder="Пошук місця у підбірці" aria-label="Пошук місця у підбірці" /></label>
          <div className="curation-location-actions">
            <a className="curation-primary-button" href={username ? '#location/new' : '#register'}>Додати місце</a>
            <button className={`curation-filter-button${filtersOpen ? ' is-active' : ''}`} type="button" onClick={() => setFiltersOpen((open) => !open)} aria-expanded={filtersOpen} aria-controls="curation-filters">
              <Icon name="filter" />
              <span>Фільтри</span>
            </button>
          </div>
        </div>
        <div className="curation-controls">
          <p id="curation-results-title">Місця та історії мандрівників у напрямку «{destination}»</p>
        </div>
        {filtersOpen && (
          <div className="curation-filters" id="curation-filters">
            <label htmlFor="curation-category">Категорія</label>
            <select id="curation-category" value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="">Усі категорії</option>
              {categories.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>
        )}

        <div className="curation-places" aria-live="polite" aria-busy={loading}>
          {groups.map((group) => <LocationCarousel key={group.title} title={group.title} places={group.places} />)}
          {loading && !groups.length && <p className="curation-state">Шукаємо цікаві місця…</p>}
          {error && <p className="curation-inline-error" role="status">Користувацькі місця зараз не завантажилися. Спробуйте ще раз пізніше.</p>}
          {!loading && !error && groups.length === 0 && <p className="curation-state" role="status">За цим запитом місць поки немає. Спробуйте іншу назву або додайте локацію.</p>}
        </div>
        <div className="curation-explore-links">
          <a className="curation-secondary-button" href={`#locations?city=${encodeURIComponent(destination)}`}>Переглянути всі локації <Icon name="arrow-up-right" /></a>
          <a className="curation-secondary-button" href={`#routes?${new URLSearchParams({ city: destination, ...(tripDate ? { date: tripDate } : {}), ...(tripPeople ? { people: tripPeople } : {}) })}`}>Переглянути маршрути <Icon name="arrow-up-right" /></a>
        </div>

        <section className="curation-posts" aria-labelledby="curation-posts-title">
          <div className="curation-section-heading">
            <div><p className="eyebrow">ІСТОРІЇ МАНДРІВНИКІВ</p><h2 id="curation-posts-title">Пости про місто «{destination}»</h2></div>
            {username && posts.length === 0 && <button className="curation-primary-button" type="button" onClick={() => startPost()}>Написати пост</button>}
          </div>
          <a className="curation-secondary-button curation-all-posts" href={`#posts?city=${encodeURIComponent(destination)}`}>Переглянути всі пости <Icon name="arrow-up-right" /></a>
          {!contentLoading && !contentError && posts.length > 0 && <div className="curation-post-tools"><label className="curation-post-search"><Icon name="location" /><input value={postSearch} onChange={(event) => setPostSearch(event.target.value)} placeholder="Пошук серед постів" aria-label="Пошук серед постів" /></label>{username && <button className="curation-primary-button" type="button" onClick={() => startPost()}>Написати пост</button>}</div>}
          {contentLoading && <p className="curation-state">Завантажуємо історії…</p>}
          {contentError && <div className="curation-empty-city" role="status"><Icon name="map" /><h3>Розкажіть про своє місто</h3><p>Зараз не вдалося перевірити пости й фото для «{destination}». Коли сервіс відновиться, зареєстровані мандрівники зможуть додавати історії та головне фото.</p>{!username && <a className="curation-primary-button" href="#register">Зареєструватися</a>}</div>}
          {!contentLoading && !contentError && posts.length > 0 && visiblePosts.length === 0 && <p className="curation-state">За цим запитом постів немає. Спробуйте інші слова.</p>}
          {!contentLoading && !contentError && visiblePosts.length > 0 && <CardCarousel className="curation-post-grid" items={visiblePosts} itemKey={(post) => post.id} label={`Пости про місто ${destination}`} itemName="пост" desktop={2} tablet={1} renderItem={(post) => <article className="curation-post-card">
              {post.image && <img src={post.image} alt="" />}
              <div className="curation-post-copy">
                <span className="curation-post-meta">{post.author} · {new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(post.created_at))}</span>
                <h3><a href={`#post?id=${post.id}&city=${encodeURIComponent(destination)}`}>{post.title}</a></h3><p>{post.body}</p>
                {post.author_id === userId && <button type="button" className="curation-text-button" onClick={() => startPost(post)}>Редагувати</button>}
              </div>
            </article>} />}
          {!contentLoading && !contentError && posts.length === 0 && !cover && !isTokyo && <div className="curation-empty-city" role="status">
            <Icon name="map" />
            <h3>Покажіть своє місто світові</h3>
            <p>Для «{destination}» поки немає постів і головного фото. Зареєструйтеся, щоб додати фото та розповісти про місця, які варто відвідати.</p>
            {username ? <button className="curation-primary-button" type="button" onClick={() => startPost()}>Додати перший пост</button> : <a className="curation-primary-button" href="#register">Зареєструватися</a>}
          </div>}
          {!contentLoading && !contentError && posts.length === 0 && (cover || isTokyo) && <div className="curation-empty-city" role="status"><h3>Історії ще попереду</h3><p>Поки що немає постів про «{destination}». {username ? 'Розкажіть про нього першим.' : 'Зареєструйтеся, щоб поділитися своєю історією.'}</p>{username ? <button className="curation-primary-button" type="button" onClick={() => startPost()}>Написати пост</button> : <a className="curation-primary-button" href="#register">Зареєструватися</a>}</div>}
          {username && !contentLoading && !contentError && (!cover || cover.uploaded_by_id === userId) && <form className="curation-cover-form" onSubmit={handleCoverSave}>
            <div><h3>{cover ? 'Оновити головне фото' : 'Додати головне фото міста'}</h3><p>Фото з’явиться на обкладинці підбірки для «{destination}».</p></div>
            <label className="curation-file-picker">
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" aria-label="Головне фото міста" onChange={(event) => setCoverImage(event.target.files?.[0] ?? null)} required />
              <span>Обрати фото</span>
            </label>
            <span className="curation-file-name" title={coverImage?.name}>{coverImage?.name || 'Файл не обрано'}</span>
            <button className="curation-primary-button" type="submit" disabled={!coverImage || saving}>Зберегти фото</button>
          </form>}
          {username && formOpen && <form className="curation-post-form" ref={postFormRef} onSubmit={handlePostSave}>
            <h3>{editingPost ? 'Редагувати пост' : `Новий пост про ${destination}`}</h3>
            <label>Назва поста<input value={postTitle} onChange={(event) => setPostTitle(event.target.value)} maxLength={160} required /></label>
            <label>Ваша історія<textarea value={postBody} onChange={(event) => setPostBody(event.target.value)} rows={6} required /></label>
            <label>Фото (необов’язково)<span className="curation-file-picker"><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => setPostImage(event.target.files?.[0] ?? null)} /><span>Обрати фото</span></span><span className="curation-file-name" title={postImage?.name}>{postImage?.name || 'Файл не обрано'}</span></label>
            <div className="curation-form-actions"><button className="curation-primary-button" type="submit" disabled={saving}>{saving ? 'Зберігаємо…' : 'Зберегти пост'}</button><button className="curation-text-button" type="button" onClick={() => setFormOpen(false)}>Скасувати</button></div>
          </form>}
          {saveError && <p className="curation-form-error" role="alert">{saveError}</p>}
        </section>
      </section>
    </main>
  );
}
