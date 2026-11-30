import { useEffect, useState, type FormEvent } from 'react';
import Icon from '../../shared/ui/Icon';
import { createLocation, getLocation, type LocationDetail } from '../../shared/api/locationDetails';
import RouteMap from '../routes/RouteMap';
import { getCuratedLocation } from './curatedLocations';
import './LocationPage.css';

type Props = { id?: number; curatedSlug?: string; username: string | null; collectionHref?: string };

const emptyForm = {
  name: '', country: '', city: '', category: '', address: '', description: '', latitude: '', longitude: '',
};

export default function LocationPage({ id, curatedSlug, username, collectionHref }: Props) {
  const [location, setLocation] = useState<LocationDetail | null>(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [loadError, setLoadError] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [images, setImages] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'description' | 'information' | 'location'>('description');
  const curated = curatedSlug ? getCuratedLocation(curatedSlug) : undefined;
  const place = curated ?? location;
  const photos = place ? [place.image, ...(place.photos || [])].filter((image): image is string => Boolean(image)) : [];

  useEffect(() => { setActiveTab('description'); }, [id, curatedSlug]);

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    setLoading(true);
    setLocation(null);
    setGalleryIndex(0);
    setLoadError('');
    void getLocation(id, controller.signal)
      .then(setLocation)
      .catch((cause: unknown) => {
        if (!(cause instanceof Error && cause.name === 'AbortError')) {
          setLoadError(cause instanceof Error ? cause.message : 'Не вдалося відкрити локацію.');
        }
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id]);

  useEffect(() => {
    const urls = images.map((image) => URL.createObjectURL(image));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [images]);

  useEffect(() => {
    if (!lightboxOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setLightboxOpen(false);
      if (event.key === 'ArrowRight') setGalleryIndex((index) => (index + 1) % photos.length);
      if (event.key === 'ArrowLeft') setGalleryIndex((index) => (index - 1 + photos.length) % photos.length);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, photos.length]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setSaveError('');
    try {
      const latitude = form.latitude.trim();
      const longitude = form.longitude.trim();
      if (Boolean(latitude) !== Boolean(longitude)) {
        throw new Error('Вкажіть обидві координати або залиште обидва поля порожніми.');
      }
      if (images.length > 8) throw new Error('Можна додати до 8 фото.');
      if (images.some((image) => image.size > 8 * 1024 * 1024)) throw new Error('Кожне фото має бути не більше 8 МБ.');
      const created = await createLocation({
        name: form.name.trim(),
        country: form.country.trim(),
        city: form.city.trim(),
        category: form.category.trim(),
        address: form.address.trim(),
        description: form.description.trim(),
        ...(latitude && longitude ? { latitude: Number(latitude), longitude: Number(longitude) } : {}),
      }, images);
      window.location.hash = `#location?id=${created.id}`;
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : 'Не вдалося додати локацію.');
    } finally {
      setSaving(false);
    }
  }

  const backHref = collectionHref || (place?.city
    ? `#collection?city=${encodeURIComponent(place.city)}`
    : '#locations');

  if (!id && !curatedSlug) {
    return <main className="location-page">
      <nav className="location-breadcrumb" aria-label="Шлях сторінки"><a href="#home">Головна</a><span>›</span><a href="#locations">Локації</a><span>›</span><span>Додати локацію</span></nav>
      <div className="location-create-heading"><span className="eyebrow">ПОДІЛІТЬСЯ ЗНАХІДКОЮ</span><h1>Додати локацію</h1><p>Розкажіть іншим мандрівникам про місце, яке варто відвідати.</p></div>
      {!username ? <section className="location-auth-prompt"><Icon name="location" /><h2>Увійдіть, щоб додати місце</h2><p>Після реєстрації ви зможете додавати свої локації та ділитися порадами.</p><a className="location-primary-button" href="#register">Зареєструватися</a><a className="location-text-link" href="#login">У мене вже є профіль</a></section> :
        <form className="location-create-form" onSubmit={handleCreate}>
          <div className="location-form-grid">
            <label>Назва місця <span aria-hidden="true">*</span><input autoComplete="off" maxLength={100} required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Наприклад, Софійський собор" /></label>
            <label>Країна <span aria-hidden="true">*</span><input autoComplete="country-name" maxLength={100} required value={form.country} onChange={(event) => setForm({ ...form, country: event.target.value })} placeholder="Україна" /></label>
            <label>Місто <span aria-hidden="true">*</span><input autoComplete="address-level2" maxLength={100} required value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} placeholder="Київ" /></label>
            <label>Категорія<input maxLength={100} value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} placeholder="Пам’ятка, парк, музей…" /></label>
            <label className="location-form-wide">Адреса<input autoComplete="street-address" maxLength={200} value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} placeholder="Вулиця й номер будинку (необов’язково)" /></label>
            <label className="location-form-wide">Чим цікаве це місце?<textarea rows={5} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Поділіться враженням або порадою для відвідувачів" /></label>
          </div>
          <details className="location-coordinate-fields"><summary>Додати координати <span>необов’язково</span></summary><p>Якщо знаєте точне розташування, вкажіть широту й довготу разом.</p><div className="location-form-grid"><label>Широта<input type="number" inputMode="decimal" min={-90} max={90} step="any" value={form.latitude} onChange={(event) => setForm({ ...form, latitude: event.target.value })} placeholder="50.4501" /></label><label>Довгота<input type="number" inputMode="decimal" min={-180} max={180} step="any" value={form.longitude} onChange={(event) => setForm({ ...form, longitude: event.target.value })} placeholder="30.5234" /></label></div></details>
          <div className="location-photo-field"><span>Фото місця (до 8, за бажанням)</span><label className="location-photo-picker"><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple onChange={(event) => { setImages(Array.from(event.target.files ?? [])); event.target.value = ''; }} /><span>＋ Обрати фото</span></label><small>JPG, PNG, WebP або GIF · до 8 МБ кожне</small></div>
          {previews.length > 0 && <div className="location-upload-previews" aria-label="Обрані фото">{previews.map((url, index) => <div key={url}><img src={url} alt={`Фото ${index + 1}: ${images[index].name}`} /><button type="button" aria-label={`Прибрати фото ${images[index].name}`} onClick={() => setImages((current) => current.filter((_, itemIndex) => itemIndex !== index))}>×</button></div>)}</div>}
          {saveError && <p className="location-form-error" role="alert">{saveError}</p>}
          <div className="location-form-actions"><button className="location-primary-button" type="submit" disabled={saving}>{saving ? 'Додаємо…' : 'Додати локацію'}</button><a className="location-text-link" href="#locations">Скасувати</a></div>
        </form>}
    </main>;
  }

  return <main className="location-page location-page-detail">
    <nav className="location-breadcrumb" aria-label="Шлях сторінки"><a href="#home">Головна</a><span>›</span><a href={backHref}>Підбірка</a><span>›</span><span>{place?.name || 'Локація'}</span></nav>
    {loading && <div className="location-page-state" role="status">Відкриваємо локацію…</div>}
    {!loading && (loadError || !place) && <div className="location-page-state" role="alert"><p>{loadError || 'Цю локацію не знайдено.'}</p><a href="#locations">Переглянути всі локації</a></div>}
    {!loading && place && <article className="location-detail">
      <header className="location-detail-header"><div><span className="eyebrow">{place.category || 'ЛОКАЦІЯ МАНДРІВНИКІВ'}</span><h1>{place.name}</h1><p>{'rating' in place && place.rating && <><span className="location-rating">{place.rating} <span>★★★★★</span> {place.reviews && `(${place.reviews})`}</span><span aria-hidden="true"> · </span></>}{[place.city, place.country].filter(Boolean).join(', ')}</p></div><a className="location-detail-back" href={backHref}>← До підбірки</a></header>
      {photos.length > 0 ? <div className={`location-gallery${photos.length === 1 ? ' is-single' : ''}`}>
        <button className="location-gallery-main" type="button" onClick={() => setLightboxOpen(true)} aria-label="Переглянути фото у повному розмірі"><img src={photos[galleryIndex]} alt={`${place.name}, фото ${galleryIndex + 1}`} /></button>
        {photos.length > 1 && <div className="location-gallery-thumbs">{photos.map((photo, index) => index === galleryIndex ? null : <button type="button" key={`${photo}-${index}`} onClick={() => setGalleryIndex(index)} aria-label={`Показати фото ${index + 1}`}><img src={photo} alt="" /></button>)}</div>}
      </div> : <div className="location-gallery-placeholder"><Icon name="map" /><span>Фото місця поки не додано</span></div>}
      <div className="location-detail-tabs" role="tablist" aria-label="Розділи локації">
        <button id="location-tab-description" type="button" role="tab" aria-selected={activeTab === 'description'} aria-controls="location-description" onClick={() => setActiveTab('description')}>Опис</button>
        <button id="location-tab-information" type="button" role="tab" aria-selected={activeTab === 'information'} aria-controls="location-information" onClick={() => setActiveTab('information')}>Інформація</button>
        <button id="location-tab-location" type="button" role="tab" aria-selected={activeTab === 'location'} aria-controls="location-map" onClick={() => setActiveTab('location')}>Розташування</button>
      </div>
      {activeTab === 'description' && <section className="location-detail-intro location-tab-panel" id="location-description" role="tabpanel" aria-labelledby="location-tab-description"><span className="eyebrow">ПРО МІСЦЕ</span>{place.address && <p className="location-detail-address"><Icon name="location" />{place.address}</p>}{place.description ? place.description.split(/\n\n+/).map((paragraph, index) => <p key={index}>{paragraph}</p>) : <p>Автор поки не додав опис. Можливо, це місце надихне вас на власну історію.</p>}</section>}
      {activeTab === 'information' && <section className="location-detail-info location-tab-panel" id="location-information" role="tabpanel" aria-labelledby="location-tab-information"><div><h2>Особливості</h2><p>{place.category || 'Цікаве місце'}</p><p>{[place.city, place.country].filter(Boolean).join(', ')}</p></div><div><h2>Інформація</h2>{place.address && <p>Адреса: {place.address}</p>}{'submitted_by' in place && place.submitted_by && <p>Додав(-ла): {place.submitted_by}</p>}{curated && <p>Години роботи й умови відвідування перевіряйте перед поїздкою.</p>}</div></section>}
      {activeTab === 'location' && <section className="location-map-preview location-tab-panel" id="location-map" role="tabpanel" aria-labelledby="location-tab-location"><h2>На мапі</h2>{place.latitude != null && place.longitude != null ? <RouteMap points={[{ lat: place.latitude, lng: place.longitude }]} /> : <p className="location-map-empty">{place.address || 'Точне розташування цієї локації ще не додано.'}</p>}</section>}
      {curated?.slug === 'tokyo-disneyland' && <details className="location-photo-credits"><summary>Джерела фото</summary><a href="https://commons.wikimedia.org/wiki/File:Cinderella_Castle_at_the_Tokyo_Disneyland_Resort.jpg" target="_blank" rel="noreferrer">PublicDomainFan08 · CC0</a><a href="https://commons.wikimedia.org/wiki/File:Tokyo_Disneylands_cinderella_castle.jpg" target="_blank" rel="noreferrer">ELLusKa 86 · Public domain</a><a href="https://commons.wikimedia.org/wiki/File:Cinderella_Castle,_Tokyo_Disney_Resort_in_Japan.jpg" target="_blank" rel="noreferrer">Speedway · Public domain</a><a href="https://commons.wikimedia.org/wiki/File:A14_Tokyo_Disneyland.jpg" target="_blank" rel="noreferrer">Øyvind Holmstad · CC BY-SA 4.0</a><a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">Умови ліцензії CC BY-SA 4.0</a></details>}
    </article>}
    {lightboxOpen && photos.length > 0 && <div className="location-lightbox" role="dialog" aria-modal="true" aria-label={`Фото локації ${place?.name}`} onClick={() => setLightboxOpen(false)}><button className="location-lightbox-close" type="button" onClick={() => setLightboxOpen(false)} aria-label="Закрити галерею">×</button><button className="location-lightbox-arrow" type="button" onClick={(event) => { event.stopPropagation(); setGalleryIndex((index) => (index - 1 + photos.length) % photos.length); }} aria-label="Попереднє фото">←</button><img src={photos[galleryIndex]} alt={`${place?.name}, фото ${galleryIndex + 1} із ${photos.length}`} onClick={(event) => event.stopPropagation()} /><button className="location-lightbox-arrow" type="button" onClick={(event) => { event.stopPropagation(); setGalleryIndex((index) => (index + 1) % photos.length); }} aria-label="Наступне фото">→</button><span>{galleryIndex + 1} / {photos.length}</span></div>}
  </main>;
}
